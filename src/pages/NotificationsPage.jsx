import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Check, Loader2, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest, formatErrorMessage } from '../api/client';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/notifications?per_page=50');
      setItems(res.data || []);
      setUnreadCount(res.meta?.unread_count || 0);
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id) => {
    try {
      await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
      loadNotifications();
    } catch (err) {
      setError(formatErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500">{unreadCount} unread</p>
        </div>
        <button onClick={loadNotifications} className="btn-secondary">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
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
      ) : items.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          <Bell className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`card flex flex-wrap items-start justify-between gap-3 p-4 ${
                !n.is_read ? 'border-brand-200 bg-brand-50/40' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{n.title}</p>
                <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                  <span>{new Date(n.created_at).toLocaleString()}</span>
                  {n.complaint_id && (
                    <Link to={`/complaints/${n.complaint_id}`} className="font-medium text-brand-600 hover:underline">
                      View Complaint #{n.complaint_id}
                    </Link>
                  )}
                </div>
              </div>
              {!n.is_read ? (
                <button onClick={() => markRead(n.id)} className="btn-secondary text-xs">
                  <Check className="h-3.5 w-3.5" /> Mark Read
                </button>
              ) : (
                <span className="text-xs text-slate-400">Read</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
