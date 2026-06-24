export default function StatusBadge({ status }) {
  const config = {
    todo: { label: 'To Do', className: 'bg-slate-100 text-slate-700' },
    in_progress: { label: 'In Progress', className: 'bg-blue-100 text-blue-700' },
    review: { label: 'Review', className: 'bg-amber-100 text-amber-700' },
    done: { label: 'Done', className: 'bg-emerald-100 text-emerald-700' },
    active: { label: 'Active', className: 'bg-emerald-100 text-emerald-700' },
    archived: { label: 'Archived', className: 'bg-slate-100 text-slate-600' },
    completed: { label: 'Completed', className: 'bg-brand-100 text-brand-700' },
  };

  const { label, className } = config[status] || { label: status, className: 'bg-slate-100 text-slate-700' };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}
