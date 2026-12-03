import { useMemo, useState } from 'react';
import { Search, Plus, ListFilter, Loader2, Wifi, WifiOff, ClipboardList, LogOut, Inbox } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTasks } from '@/context/TaskContext';
import TaskCard from '@/components/TaskCard';
import TaskFormModal from '@/components/TaskFormModal';
import type { Task, Task as TaskType } from '@/lib/types';
import type { StatusFilter, PriorityFilter } from '@/lib/types';

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

const PRIORITY_TABS: { value: PriorityFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

function StatChip({ label, count, tone }: { label: string; count: number; tone: string }) {
  return (
    <div className={`rounded-xl border px-4 py-3 ${tone}`}>
      <p className="text-2xl font-bold leading-none">{count}</p>
      <p className="text-xs font-medium mt-1 opacity-80">{label}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { session, signOut } = useAuth();
  const {
    tasks,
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
  } = useTasks();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskType | null>(null);

  const hasActiveFilters = statusFilter !== 'all' || priorityFilter !== 'all' || searchQuery.trim() !== '';

  const isEmptyLibrary = stats.total === 0;
  const email = session?.user?.email ?? '';

  const listNode = useMemo(() => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      );
    }
    if (tasks.length === 0) {
      return (
        <div className="bg-white rounded-xl border border-slate-200 py-16 flex flex-col items-center text-center px-6">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            {isEmptyLibrary ? <ClipboardList className="w-6 h-6 text-slate-400" /> : <Inbox className="w-6 h-6 text-slate-400" />}
          </div>
          <p className="font-medium text-slate-700">{isEmptyLibrary ? 'No tasks yet' : 'No tasks match your filters'}</p>
          <p className="text-sm text-slate-500 mt-1">
            {isEmptyLibrary ? 'Create your first task to get started.' : 'Try clearing the search or filters.'}
          </p>
        </div>
      );
    }
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {tasks.map((task: Task) => (
          <TaskCard key={task.id} task={task} onEdit={(t) => { setEditingTask(t); setModalOpen(true); }} />
        ))}
      </div>
    );
  }, [loading, tasks, isEmptyLibrary]);

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-slate-900 leading-tight">TaskFlow</h1>
              <p className="text-xs text-slate-500 truncate">{email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <span
              title={realtimeStatus === 'live' ? 'Real-time sync connected (WebSocket)' : 'Connecting to real-time sync...'}
              className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
                realtimeStatus === 'live' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              }`}
            >
              {realtimeStatus === 'live' ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {realtimeStatus === 'live' ? 'Live' : 'Connecting'}
            </span>
            <button
              type="button"
              onClick={() => { setEditingTask(null); setModalOpen(true); }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
            >
              <Plus className="w-4 h-4" /> New task
            </button>
            <button
              type="button"
              onClick={signOut}
              title="Sign out"
              aria-label="Sign out"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* Stats */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <StatChip label="Total" count={stats.total} tone="bg-white border-slate-200 text-slate-900" />
          <StatChip label="Pending" count={stats.pending} tone="bg-white border-amber-200 text-amber-800" />
          <StatChip label="In Progress" count={stats.inProgress} tone="bg-white border-sky-200 text-sky-800" />
          <StatChip label="Overdue" count={stats.overdue} tone="bg-white border-red-200 text-red-700" />
        </section>

        {/* Filters */}
        <section className="bg-white rounded-xl border border-slate-200 p-4 mb-6 flex flex-col gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks by title or description..."
              aria-label="Search tasks"
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder-slate-400 text-sm
                focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2">
              <ListFilter className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Status</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                    statusFilter === tab.value
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2 sm:pl-6">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Priority</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRIORITY_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setPriorityFilter(tab.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                    priorityFilter === tab.value
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {error && (
          <p role="alert" className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            {error}
          </p>
        )}

        {hasActiveFilters && tasks.length > 0 && (
          <p className="text-xs text-slate-500 mb-3">
            Showing {tasks.length} of {stats.total} tasks
          </p>
        )}

        {listNode}
      </main>

      {modalOpen && (
        <TaskFormModal
          task={editingTask}
          onClose={() => {
            setModalOpen(false);
            setEditingTask(null);
          }}
        />
      )}
    </div>
  );
}
