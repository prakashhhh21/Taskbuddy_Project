import { supabase } from '@/lib/supabase';
import type { Task, TaskPriority, TaskStatus } from '@/lib/types';

// Shape of the fields the app is allowed to write. The row's owner (user_id)
// is filled in automatically by the database default, so clients never send it.
export interface TaskWritePayload {
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
}

function friendlyError(message: string): string {
  if (message.includes('row-level security')) return 'You are not allowed to change this task.';
  if (message.includes('Failed to fetch') || message.includes('NetworkError')) return 'Network error. Check your connection and try again.';
  return message;
}

export async function createTask(payload: TaskWritePayload): Promise<{ error: string | null }> {
  const { error } = await supabase.from('tasks').insert(payload);
  return { error: error ? friendlyError(error.message) : null };
}

export async function updateTask(id: string, payload: Partial<TaskWritePayload>): Promise<{ error: string | null }> {
  const { error } = await supabase.from('tasks').update(payload).eq('id', id);
  return { error: error ? friendlyError(error.message) : null };
}

export async function deleteTask(id: string): Promise<{ error: string | null }> {
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  return { error: error ? friendlyError(error.message) : null };
}

export async function fetchTasks(): Promise<{ data: Task[] | null; error: string | null }> {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .order('created_at', { ascending: false });
  return { data: (data as Task[]) ?? null, error: error ? friendlyError(error.message) : null };
}
