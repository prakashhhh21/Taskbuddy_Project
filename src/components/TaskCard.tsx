import { useState } from 'react';
import { Calendar, Clock, MoreVertical, Pencil, Trash2, Loader2, Circle, PlayCircle, CheckCircle2 } from 'lucide-react';
import { deleteTask, updateTask } from '@/lib/tasks';
import {
  STATUS_LABELS,
  PRIORITY_LABELS,
  type Task,
  type TaskStatus,
  type TaskPriority,
} from '@/lib/types';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
}

const STATUS_CYCLE: TaskStatus[] = ['pending', 'in_progress', 'completed'];

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-amber-100 text-amber-800',
  high: 'bg-red-100 text-red-700',
};

const STATUS_ICON: Record<TaskStatus, typeof Circle> = {
  pending: Circle,
  in_progress: PlayCircle,
  completed: CheckCircle2,
};

const STATUS_ICON_COLOR: Record<TaskStatus, string> = {
  pending: 'text-slate-400 hover:text-emerald-600',
  in_progress: 'text-sky-600',
  completed: 'text-emerald-600',
};

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDueDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function TaskCard({ task, onEdit }: TaskCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [advancing, setAdvancing] = useState(false);

  const isOverdue = task.status !== 'completed' && task.due_date !== null && task.due_date < todayISO();
  const StatusIcon = STATUS_ICON[task.status];
  const nextStatus = STATUS_CYCLE[(STATUS_CYCLE.indexOf(task.status) + 1) % STATUS_CYCLE.length];

  async function handleAdvanceStatus() {
    setAdvancing(true);
    await updateTask(task.id, { status: nextStatus });
    setAdvancing(false);
    setMenuOpen(false);
  }

  async function handleDelete() {
    setDeleting(true);
    const result = await deleteTask(task.id);
    if (result.error) {
      setDeleting(false);
      setMenuOpen(false);
    }
    // On success the realtime channel removes the card from the list
  }

  return (
    <div
      className={`bg-white rounded-xl border shadow-sm p-4 flex flex-col gap-3 transition hover:shadow-md ${
        isOverdue ? 'border-red-300' : 'border-slate-200'
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={handleAdvanceStatus}
          disabled={advancing}
          title={`Mark as ${STATUS_LABELS[nextStatus]}`}
          aria-label={`Mark task as ${STATUS_LABELS[nextStatus]}`}
          className={`mt-0.5 transition disabled:opacity-50 ${STATUS_ICON_COLOR[task.status]}`}
        >
          {advancing ? <Loader2 className="w-5 h-5 animate-spin" /> : <StatusIcon className="w-5 h-5" />}
        </button>

        <div className="flex-1 min-w-0">
          <h3
            className={`font-medium text-slate-900 leading-snug break-words ${
              task.status === 'completed' ? 'line-through text-slate-400' : ''
            }`}
          >
            {task.title}
          </h3>
          {task.description && (
            <p className="text-sm text-slate-500 mt-1 leading-relaxed line-clamp-3 break-words">{task.description}</p>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Task actions"
            aria-expanded={menuOpen}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 z-20 mt-1 w-36 bg-white rounded-lg shadow-lg border border-slate-200 py-1">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(task);
                  }}
                  className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition"
                >
                  <Pencil className="w-4 h-4 text-slate-400" /> Edit
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 disabled:opacity-50 transition"
                >
                  {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pl-8">
        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
          {STATUS_LABELS[task.status]}
        </span>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${PRIORITY_STYLES[task.priority]}`}>
          {PRIORITY_LABELS[task.priority]} priority
        </span>
        {task.due_date && (
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
              isOverdue ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {isOverdue ? <Clock className="w-3 h-3" /> : <Calendar className="w-3 h-3" />}
            {formatDueDate(task.due_date)}
            {isOverdue ? ' · overdue' : ''}
          </span>
        )}
      </div>
    </div>
  );
}
