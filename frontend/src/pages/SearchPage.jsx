import { useState } from 'react';
import { Search, Sparkles, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { useTaskStore } from '../store/taskStore';
import { useProjectStore } from '../store/projectStore';
import { useEffect } from 'react';
import { STATUSES, PRIORITIES, getErrorMessage } from '../utils/constants';

export default function SearchPage() {
  const { searchResults, searchTasks, generateSummary, isSearching } = useTaskStore();
  const { projects, fetchProjects } = useProjectStore();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ project_id: '', status: '', priority: '' });
  const [summarizing, setSummarizing] = useState(null);

  useEffect(() => {
    fetchProjects().catch(() => {});
  }, [fetchProjects]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (query.trim().length < 2) {
      toast.error('Enter at least 2 characters');
      return;
    }
    try {
      await searchTasks(query, filters);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleSummary = async (taskId) => {
    setSummarizing(taskId);
    try {
      const task = await generateSummary(taskId);
      toast.success('Summary generated!');
      return task;
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSummarizing(null);
    }
  };

  return (
    <Layout>
      <div className="animate-fade-in max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">Intelligent Search</h1>
          <p className="text-slate-500 mt-1">
            Full-text search across all your tasks with relevance ranking.
          </p>
        </div>

        <form onSubmit={handleSearch} className="card p-4 mb-6">
          <div className="relative mb-4">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              className="input pl-11 text-base"
              placeholder="Search tasks by title, description..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              className="input w-auto text-sm"
              value={filters.project_id}
              onChange={(e) => setFilters({ ...filters, project_id: e.target.value })}
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <select
              className="input w-auto text-sm"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
            <select
              className="input w-auto text-sm"
              value={filters.priority}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
            >
              <option value="">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <button type="submit" className="btn-primary ml-auto" disabled={isSearching}>
              {isSearching ? 'Searching...' : 'Search'}
            </button>
          </div>
        </form>

        {isSearching ? (
          <LoadingSpinner />
        ) : searchResults.length > 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-500 mb-2">{searchResults.length} result(s) found</p>
            {searchResults.map((task) => (
              <div key={task.id} className="card p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-900">{task.title}</h3>
                    {task.description && (
                      <p className="text-sm text-slate-500 mt-1 line-clamp-2">{task.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 mt-3">
                      <StatusBadge status={task.status} />
                      <PriorityBadge priority={task.priority} />
                      {task.project_name && (
                        <span className="text-xs text-slate-400">{task.project_name}</span>
                      )}
                    </div>
                    {task.ai_summary && (
                      <div className="mt-3 p-3 bg-brand-50 rounded-lg">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-brand-700 mb-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          AI Summary
                        </div>
                        <p className="text-sm text-brand-900">{task.ai_summary}</p>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleSummary(task.id)}
                    disabled={summarizing === task.id}
                    className="btn-secondary text-xs shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {summarizing === task.id ? 'Generating...' : 'AI Summary'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : query ? (
          <div className="card p-12 text-center">
            <Search className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">No tasks found matching your search.</p>
          </div>
        ) : null}
      </div>
    </Layout>
  );
}
