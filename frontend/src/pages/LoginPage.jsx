import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Zap, Mail, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuthStore } from '../store/authStore';
import { getErrorMessage } from '../utils/constants';

export default function LoginPage() {
  const { login, isLoading, isAuthenticated, authReady } = useAuthStore();
  const [form, setForm] = useState({ email: '', password: '' });

  if (!authReady) return <LoadingSpinner />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(form);
      toast.success('Welcome back!');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-900 p-12 flex-col justify-between">
        <div className="flex items-center gap-3 text-white">
          <Zap className="w-8 h-8" />
          <span className="text-2xl font-bold">TaskFlow</span>
        </div>
        <div>
          <h2 className="text-4xl font-bold text-white mb-4">
            Manage projects with clarity
          </h2>
          <p className="text-brand-200 text-lg leading-relaxed">
            Real-time collaboration, intelligent search, and AI-powered summaries
            to keep your team aligned and productive.
          </p>
        </div>
        <p className="text-brand-300 text-sm">&copy; 2026 TaskFlow. All rights reserved.</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md animate-fade-in">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <Zap className="w-7 h-7 text-brand-600" />
            <span className="text-xl font-bold">TaskFlow</span>
          </div>

          <h1 className="text-2xl font-bold text-slate-900 mb-2">Sign in</h1>
          <p className="text-slate-500 mb-8">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-brand-600 hover:text-brand-700 font-medium">
              Create one
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="email"
                  className="input pl-11"
                  placeholder="you@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  className="input pl-11"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary w-full" disabled={isLoading}>
              {isLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
