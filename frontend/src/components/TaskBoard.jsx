import toast from 'react-hot-toast';
import { useTaskStore } from '../store/taskStore';
import { STATUS_CONFIG, getErrorMessage } from '../utils/constants';
import PriorityBadge from './PriorityBadge';

export default function TaskBoard({ projectId }) {
  const { tasks, updateTask } = useTaskStore();

  const columns = Object.entries(STATUS_CONFIG);

  const handleDrop = async (taskId, newStatus) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === newStatus) return;

    try {
      await updateTask(taskId, { status: newStatus });
      toast.success('Task moved');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const getColumnTasks = (status) => tasks.filter((t) => t.status === status);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {columns.map(([status, config]) => (
        <div
          key={status}
          className="bg-slate-100/80 rounded-xl p-3 min-h-[300px]"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const taskId = e.dataTransfer.getData('taskId');
            if (taskId) handleDrop(taskId, status);
          }}
        >
          <div className="flex items-center gap-2 mb-3 px-1">
            <div className={`w-2.5 h-2.5 rounded-full ${config.dot}`} />
            <h3 className="text-sm font-semibold text-slate-700">{config.label}</h3>
            <span className="text-xs text-slate-400 ml-auto">{getColumnTasks(status).length}</span>
          </div>

          <div className="space-y-2">
            {getColumnTasks(status).map((task) => (
              <div
                key={task.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('taskId', task.id)}
                className="card p-3.5 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow"
              >
                <p className="text-sm font-medium text-slate-900 mb-2">{task.title}</p>
                <div className="flex items-center justify-between">
                  <PriorityBadge priority={task.priority} />
                  {task.assignee_name && (
                    <div className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xs font-semibold">
                      {task.assignee_name.charAt(0)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
