import { useEffect, useReducer, type FormEvent } from 'react';
import { X, Loader2 } from 'lucide-react';
import { STATUS_OPTIONS, PRIORITY_OPTIONS, type Task, type TaskStatus, type TaskPriority } from '@/lib/types';
import { createTask, updateTask } from '@/lib/tasks';

interface TaskFormModalProps {
  task: Task | null; // null = create mode, otherwise edit this task
  onClose: () => void;
}

interface FormState {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
}

type FormAction =
  | { type: 'field'; field: keyof Omit<FormState, 'title' | 'description'> | 'title' | 'description'; value: string }
  | { type: 'reset'; task: Task | null };

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case 'field':
      return { ...state, [action.field]: action.value } as FormState;
    case 'reset':
      return action.task
        ? {
            title: action.task.title,
            description: action.task.description ?? '',
            status: action.task.status,
            priority: action.task.priority,
            dueDate: action.task.due_date ?? '',
          }
        : { title: '', description: '', status: 'pending', priority: 'medium', dueDate: '' };
  }
}

const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder-slate-400 text-sm ' +
  'focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition';

const labelClass = 'block text-sm font-medium text-slate-700 mb-1.5';

export default function TaskFormModal({ task, onClose }: TaskFormModalProps) {
  const isEdit = task !== null;
  const [state, dispatch] = useReducer(formReducer, { title: '', description: '', status: 'pending', priority: 'medium', dueDate: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Prefill when editing (or clear when creating)
  useEffect(() => {
    dispatch({ type: 'reset', task });
  }, [task]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!state.title.trim()) {
      setError('Please give the task a title.');
      return;
    }
    setSaving(true);
    setError(null);

    const payload = {
      title: state.title.trim(),
      description: state.description.trim() || null,
      status: state.status,
      priority: state.priority,
      due_date: state.dueDate || null,
    };

    const result = isEdit ? await updateTask(task.id, payload) : await createTask(payload);

    if (result.error) {
      setError(result.error);
      setSaving(false);
      return;
    }
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Edit task' : 'New task'}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl p-6 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-slate-900">{isEdit ? 'Edit task' : 'New task'}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="task-title" className={labelClass}>
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              required
              value={state.title}
              onChange={(e) => dispatch({ type: 'field', field: 'title', value: e.target.value })}
              placeholder="What needs to be done?"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="task-description" className={labelClass}>
              Description
            </label>
            <textarea
              id="task-description"
              rows={3}
              value={state.description}
              onChange={(e) => dispatch({ type: 'field', field: 'description', value: e.target.value })}
              placeholder="Add more detail (optional)"
              className={`${inputClass} resize-y`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-status" className={labelClass}>
                Status
              </label>
              <select
                id="task-status"
                value={state.status}
                onChange={(e) => dispatch({ type: 'field', field: 'status', value: e.target.value })}
                className={inputClass}
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-priority" className={labelClass}>
                Priority
              </label>
              <select
                id="task-priority"
                value={state.priority}
                onChange={(e) => dispatch({ type: 'field', field: 'priority', value: e.target.value })}
                className={inputClass}
              >
                {PRIORITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="task-due" className={labelClass}>
              Due date
            </label>
            <input
              id="task-due"
              type="date"
              value={state.dueDate}
              onChange={(e) => dispatch({ type: 'field', field: 'dueDate', value: e.target.value })}
              className={inputClass}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700
                disabled:opacity-60 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
