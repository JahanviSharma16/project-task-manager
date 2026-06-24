import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, ArrowLeft, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import TaskCard from '../components/TaskCard';
import TaskBoard from '../components/TaskBoard';
import { useProjectStore } from '../store/projectStore';
import { useTaskStore } from '../store/taskStore';
import { getSocket, joinProject, leaveProject } from '../services/socket';
import { PRIORITIES, getErrorMessage } from '../utils/constants';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { currentProject, fetchProject, isLoading: projectLoading } = useProjectStore();
  const { tasks, fetchTasks, createTask, handleRealtimeEvent, isLoading: tasksLoading } = useTaskStore();
  const [view, setView] = useState('board');
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', due_date: '' });

  useEffect(() => {
    fetchProject(id).catch(() => {});
    fetchTasks(id).catch(() => {});
    joinProject(id);

    const socket = getSocket();
    const handler = (payload) => handleRealtimeEvent(payload);
    socket?.on('task:event', handler);

    return () => {
      leaveProject(id);
      socket?.off('task:event', handler);
    };
  }, [id, fetchProject, fetchTasks, handleRealtimeEvent]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await createTask(id, { ...form, due_date: form.due_date || null });
      toast.success('Task created!');
      setShowModal(false);
      setForm({ title: '', description: '', priority: 'medium', due_date: '' });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  if (projectLoading) return <Layout><LoadingSpinner /></Layout>;

  return (
    <Layout>
      <div className="animate-fade-in">
        <Link to="/projects" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-600 mb-4 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Projects
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">{currentProject?.name}</h1>
            {currentProject?.description && (
              <p className="text-slate-500 mt-1">{currentProject.description}</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex bg-slate-100 rounded-lg p-1">
              {['board', 'list'].map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize ${
                    view === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            <button onClick={() => setShowModal(true)} className="btn-primary">
              <Plus className="w-4 h-4" />
              Add Task
            </button>
          </div>
        </div>

        {tasksLoading ? (
          <LoadingSpinner />
        ) : tasks.length === 0 ? (
          <div className="card p-16 text-center">
            <Sparkles className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No tasks yet</h3>
            <p className="text-slate-500 mb-6">Add your first task to get started.</p>
            <button onClick={() => setShowModal(true)} className="btn-primary">
              <Plus className="w-4 h-4" />
              Create Task
            </button>
          </div>
        ) : view === 'board' ? (
          <TaskBoard projectId={id} />
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} projectId={id} />
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Create Task">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Title</label>
            <input
              className="input"
              placeholder="What needs to be done?"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              className="input resize-none"
              rows={3}
              placeholder="Add more details..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Priority</label>
              <select
                className="input"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Due Date</label>
              <input
                type="date"
                className="input"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={creating}>
              {creating ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
