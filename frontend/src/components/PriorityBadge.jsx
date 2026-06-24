export default function PriorityBadge({ priority }) {
  const config = {
    low: 'text-slate-500',
    medium: 'text-blue-600',
    high: 'text-orange-600',
    urgent: 'text-red-600 font-semibold',
  };

  return (
    <span className={`text-xs font-medium capitalize ${config[priority] || 'text-slate-500'}`}>
      {priority}
    </span>
  );
}
