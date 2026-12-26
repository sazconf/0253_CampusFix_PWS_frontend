import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bot, Loader2, PlusCircle } from 'lucide-react';
import { apiRequest, formatErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

function StatCard({ label, value, accent = 'text-slate-900' }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${accent}`}>{value ?? 0}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/dashboard')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) setError(formatErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const recentItems = data?.recent_complaints || data?.recent_tasks || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-500">Overview for your {user?.role} workspace</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user?.role !== 'TECHNICIAN' && (
            <Link to="/complaints?new=1" className="btn-primary">
              <PlusCircle className="h-4 w-4" /> Submit Complaint
            </Link>
          )}
          <Link to="/chat" className="btn-secondary">
            <Bot className="h-4 w-4" /> Ask AI Assistant
          </Link>
        </div>
      </div>

      {/* Role-specific metric cards */}
      {user?.role === 'REPORTER' && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="Total" value={data?.counts?.total} />
          <StatCard label="Under Review" value={data?.counts?.under_review} accent="text-amber-600" />
          <StatCard label="In Progress" value={data?.counts?.assigned_in_progress} accent="text-blue-600" />
          <StatCard label="Completed" value={data?.counts?.completed} accent="text-emerald-600" />
          <StatCard label="Closed" value={data?.counts?.closed} accent="text-slate-600" />
        </div>
      )}

      {user?.role === 'ADMIN' && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="Total Complaints" value={data?.complaints?.total} />
          <StatCard label="Under Review" value={data?.complaints?.under_review} accent="text-amber-600" />
          <StatCard label="In Progress" value={data?.complaints?.assigned_in_progress} accent="text-blue-600" />
          <StatCard label="Completed" value={data?.complaints?.completed} accent="text-emerald-600" />
          <StatCard label="Closed" value={data?.complaints?.closed} accent="text-slate-600" />
          <StatCard label="Eligible Users" value={data?.users?.total_eligible_users} accent="text-purple-600" />
        </div>
      )}

      {user?.role === 'TECHNICIAN' && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="Active Tasks" value={data?.tasks?.active_assigned_tasks} accent="text-blue-600" />
          <StatCard label="Completed Tasks" value={data?.tasks?.completed_tasks} accent="text-emerald-600" />
          <StatCard label="Reports Sent" value={data?.reports?.total_reports_submitted} />
          <StatCard label="Pending Review" value={data?.reports?.pending_reports} accent="text-amber-600" />
          <StatCard label="Rework Needed" value={data?.reports?.rework_requested} accent="text-rose-600" />
        </div>
      )}

      {/* Recent items */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            {user?.role === 'TECHNICIAN' ? 'Recent Active Tasks' : 'Recent Complaints'}
          </h2>
          <Link
            to={user?.role === 'TECHNICIAN' ? '/tasks' : '/complaints'}
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No items yet.</div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {recentItems.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/complaints/${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 transition hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      #{item.id} · {item.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.category?.name ? `${item.category.name} · ` : ''}
                      {item.location}
                    </p>
                  </div>
                  <StatusBadge value={item.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
