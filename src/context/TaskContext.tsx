import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { StatusFilter, PriorityFilter, Task } from '@/lib/types';

type RealtimeStatus = 'connecting' | 'live';

interface TaskContextValue {
  tasks: Task[]; // filtered list (what the dashboard renders)
  allTasks: Task[]; // unfiltered list (kept in sync with the database)
  stats: { total: number; pending: number; inProgress: number; completed: number; overdue: number };
  statusFilter: StatusFilter;
  priorityFilter: PriorityFilter;
  searchQuery: string;
  realtimeStatus: RealtimeStatus;
  loading: boolean;
  error: string | null;
  setStatusFilter: (f: StatusFilter) => void;
  setPriorityFilter: (f: PriorityFilter) => void;
  setSearchQuery: (q: string) => void;
  refresh: () => Promise<void>;
}

const TaskContext = createContext<TaskContextValue | null>(null);

// The .env values are also exposed through Vite's import.meta.env, but reading
// from import.meta.env directly (via supabase client) covers the config; this
// type mirrors the realtime payload shape for one row.
interface RealtimeChange {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: Task | null;
  old: Partial<Task> | null;
}

export function TaskProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user?.id ?? null;

  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>('connecting');

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  async function refresh() {
    if (!userId) {
      setAllTasks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) {
      setError('Could not load your tasks. ' + err.message);
      setAllTasks([]);
    } else {
      setAllTasks((data as Task[]) ?? []);
    }
    setLoading(false);
  }

  // Initial load whenever the signed-in user changes
  useEffect(() => {
    (async () => {
      await refresh();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Realtime channel over WebSockets: apply INSERT / UPDATE / DELETE events
  // straight onto the local list so every open tab stays in sync instantly.
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('tasks-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const change = payload as unknown as RealtimeChange;
          setAllTasks((current) => {
            switch (change.eventType) {
              case 'INSERT':
                return change.new ? [change.new, ...current.filter((t) => t.id !== change.new!.id)] : current;
              case 'UPDATE':
                return change.new
                  ? current.map((t) => (t.id === change.new!.id ? change.new! : t))
                  : current;
              case 'DELETE': {
                const deletedId = (change.old as { id?: string } | null)?.id;
                return deletedId ? current.filter((t) => t.id !== deletedId) : current;
              }
              default:
                return current;
            }
          });
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRealtimeStatus('live');
        else setRealtimeStatus('connecting');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const tasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allTasks.filter((task) => {
      if (statusFilter !== 'all' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
      if (query && !task.title.toLowerCase().includes(query) && !(task.description ?? '').toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [allTasks, statusFilter, priorityFilter, searchQuery]);

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const completed = allTasks.filter((t) => t.status === 'completed').length;
    const pending = allTasks.filter((t) => t.status === 'pending').length;
    const inProgress = allTasks.filter((t) => t.status === 'in_progress').length;
    const overdue = allTasks.filter(
      (t) => t.status !== 'completed' && t.due_date && t.due_date < today
    ).length;
    return { total: allTasks.length, pending, inProgress, completed, overdue };
  }, [allTasks]);

  const value: TaskContextValue = {
    tasks,
    allTasks,
    stats,
    statusFilter,
    priorityFilter,
    searchQuery,
    realtimeStatus,
    loading,
    error,
    setStatusFilter,
    setPriorityFilter,
    setSearchQuery,
    refresh,
  };

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTasks(): TaskContextValue {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error('useTasks must be used inside <TaskProvider>');
  return ctx;
}
