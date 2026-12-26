import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Search } from 'lucide-react';
import { apiRequest, formatErrorMessage } from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function TechnicianTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiRequest(`/technician/tasks${qs}`);
      setTasks(res.data || []);
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Assigned Tasks</h1>
        <p className="text-sm text-slate-500">Active complaints currently assigned to you</p>
      </div>

      <div className="card p-4">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            className="input pl-9"
            placeholder="Search assigned tasks by keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          You have no active assigned tasks.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {tasks.map((t) => (
            <Link
              key={t.id}
              to={`/complaints/${t.id}`}
              className="card block p-5 transition hover:border-brand-300"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold text-slate-900">
                  #{t.id} · {t.title}
                </h2>
                <StatusBadge value={t.status} />
              </div>
              <p className="mt-1 text-xs font-medium text-brand-700">{t.category?.name}</p>
              <p className="mt-2 line-clamp-2 text-sm text-slate-600">{t.description}</p>
              <p className="mt-2 text-xs text-slate-500">Location: {t.location}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
