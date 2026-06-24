import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FolderKanban, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/LoadingSpinner';
import { useProjectStore } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { projects, fetchProjects, isLoading } = useProjectStore();

  useEffect(() => {
    fetchProjects().catch(() => {});
  }, [fetchProjects]);

  const totalTasks = projects.reduce((sum, p) => sum + parseInt(p.task_count || 0, 10), 0);
  const completedTasks = projects.reduce((sum, p) => sum + parseInt(p.completed_tasks || 0, 10), 0);
  const activeProjects = projects.filter((p) => p.status === 'active').length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const stats = [
    { label: 'Active Projects', value: activeProjects, icon: FolderKanban, color: 'bg-brand-50 text-brand-600' },
    { label: 'Total Tasks', value: totalTasks, icon: Clock, color: 'bg-blue-50 text-blue-600' },
    { label: 'Completed', value: completedTasks, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Completion Rate', value: `${completionRate}%`, icon: TrendingUp, color: 'bg-amber-50 text-amber-600' },
  ];

  if (isLoading) return <Layout><LoadingSpinner /></Layout>;

  return (
    <Layout>
      <div className="animate-fade-in">
        <div className="mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-slate-500 mt-1">Here&apos;s what&apos;s happening across your projects.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">{label}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
                </div>
                <div className={`p-3 rounded-xl ${color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900">Recent Projects</h2>
            <Link to="/projects" className="text-sm text-brand-600 hover:text-brand-700 font-medium">
              View all
            </Link>
          </div>

          {projects.length === 0 ? (
            <div className="p-12 text-center">
              <FolderKanban className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 mb-4">No projects yet. Create your first one!</p>
              <Link to="/projects" className="btn-primary">Create Project</Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {projects.slice(0, 5).map((project) => (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors"
                >
                  <div>
                    <p className="font-medium text-slate-900">{project.name}</p>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {project.task_count || 0} tasks &middot; {project.completed_tasks || 0} completed
                    </p>
                  </div>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                    project.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {project.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
