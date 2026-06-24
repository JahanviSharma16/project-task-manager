import { useState } from 'react';
import { Sparkles, Trash2, Calendar, User } from 'lucide-react';
import toast from 'react-hot-toast';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import { useTaskStore } from '../store/taskStore';
import { STATUSES, formatDate, getErrorMessage } from '../utils/constants';

export default function TaskCard({ task, projectId }) {
  const { updateTask, deleteTask, generateSummary } = useTaskStore();
  const [summarizing, setSummarizing] = useState(false);

  const handleStatusChange = async (status) => {
    try {
      await updateTask(task.id, { status });
      toast.success('Status updated');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await deleteTask(task.id);
      toast.success('Task deleted');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleSummary = async () => {
    setSummarizing(true);
    try {
      await generateSummary(task.id);
      toast.success('AI summary generated!');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSummarizing(false);
    }
  };

  return (
    <div className="card p-5 hover:shadow-md transition-all group">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900">{task.title}</h3>
          {task.description && (
            <p className="text-sm text-slate-500 mt-1 line-clamp-2">{task.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-3 mt-3">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
            {task.assignee_name && (
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <User className="w-3.5 h-3.5" />
                {task.assignee_name}
              </span>
            )}
            {task.due_date && (
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Calendar className="w-3.5 h-3.5" />
                {formatDate(task.due_date)}
              </span>
            )}
          </div>

          {task.ai_summary && (
            <div className="mt-3 p-3 bg-brand-50 rounded-lg border border-brand-100">
              <div className="flex items-center gap-1.5 text-xs font-medium text-brand-700 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                AI Summary
              </div>
              <p className="text-sm text-brand-900">{task.ai_summary}</p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={handleSummary}
            disabled={summarizing}
            className="p-2 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50"
            title="Generate AI Summary"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            onClick={handleDelete}
            className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex gap-1.5 mt-4 pt-3 border-t border-slate-100">
        {STATUSES.map((status) => (
          <button
            key={status}
            onClick={() => handleStatusChange(status)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              task.status === status
                ? 'bg-brand-100 text-brand-700'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
            }`}
          >
            {status.replace('_', ' ')}
          </button>
        ))}
      </div>
    </div>
  );
}
