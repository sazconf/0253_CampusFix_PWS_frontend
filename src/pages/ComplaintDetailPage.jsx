import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, Edit3, Loader2, RotateCcw, Trash2, Upload, UserCheck, XCircle } from 'lucide-react';
import { apiRequest, formatErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import AuthImage from '../components/AuthImage';

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Forms
  const [techId, setTechId] = useState('');
  const [statusRemark, setStatusRemark] = useState('');
  const [reworkRemark, setReworkRemark] = useState('');
  const [reportRemark, setReportRemark] = useState('');
  const [reportPhoto, setReportPhoto] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', description: '', location: '', category_id: '' });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, hRes] = await Promise.all([
        apiRequest(`/complaints/${id}`),
        apiRequest(`/complaints/${id}/history`),
      ]);
      const c = cRes.data.complaint;
      setComplaint(c);
      setHistory(hRes.data.history || []);
      setEditForm({
        title: c.title,
        description: c.description,
        location: c.location,
        category_id: String(c.category_id),
      });
      if (c.assignment?.technician_id) setTechId(String(c.assignment.technician_id));
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      apiRequest('/users?role=TECHNICIAN&per_page=100')
        .then((res) => setTechnicians((res.data || []).filter((u) => u.is_active)))
        .catch(() => {});
      apiRequest('/categories')
        .then((res) => setCategories(res.data.categories || []))
        .catch(() => {});
    }
  }, [user?.role]);

  const runAction = async (fn, successText) => {
    setBusy(true);
    setError('');
    setActionMsg('');
    try {
      await fn();
      setActionMsg(successText);
      await loadAll();
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = (e) => {
    e.preventDefault();
    if (!techId) return;
    runAction(
      () =>
        apiRequest(`/complaints/${id}/assign`, {
          method: 'POST',
          body: { technician_id: Number(techId) },
        }),
      'Technician assigned successfully.'
    );
  };

  const handleUpdateEdit = (e) => {
    e.preventDefault();
    runAction(async () => {
      await apiRequest(`/complaints/${id}`, {
        method: 'PATCH',
        body: {
          title: editForm.title.trim(),
          description: editForm.description.trim(),
          location: editForm.location.trim(),
          category_id: Number(editForm.category_id),
        },
      });
      setEditing(false);
    }, 'Complaint updated.');
  };

  const handleStatusChange = (status) => {
    runAction(async () => {
      await apiRequest(`/complaints/${id}/status`, {
        method: 'PATCH',
        body: { status, ...(statusRemark.trim() ? { remark: statusRemark.trim() } : {}) },
      });
      setStatusRemark('');
    }, `Complaint marked as ${status}.`);
  };

  const handleRework = (e) => {
    e.preventDefault();
    runAction(async () => {
      await apiRequest(`/complaints/${id}/rework`, {
        method: 'POST',
        body: { remark: reworkRemark.trim() },
      });
      setReworkRemark('');
    }, 'Rework requested.');
  };

  const handleSubmitReport = (e) => {
    e.preventDefault();
    if (!reportPhoto) {
      setError('Please select a completion photo.');
      return;
    }
    runAction(async () => {
      const fd = new FormData();
      fd.append('remark', reportRemark.trim());
      fd.append('photo', reportPhoto);
      await apiRequest(`/complaints/${id}/completion-report`, {
        method: 'POST',
        body: fd,
        isForm: true,
      });
      setReportRemark('');
      setReportPhoto(null);
    }, 'Completion report submitted for Admin review.');
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete complaint #${id}?`)) return;
    try {
      await apiRequest(`/complaints/${id}`, { method: 'DELETE' });
      navigate('/complaints');
    } catch (err) {
      setError(formatErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-slate-400">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error || 'Complaint not found.'}
        </div>
        <Link to={user?.role === 'TECHNICIAN' ? '/tasks' : '/complaints'} className="btn-secondary">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
      </div>
    );
  }

  const isTerminal = complaint.status === 'COMPLETED' || complaint.status === 'CLOSED';
  const hasPendingReport = (complaint.completion_reports || []).some((r) => r.review_status === 'PENDING');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={user?.role === 'TECHNICIAN' ? '/tasks' : '/complaints'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to {user?.role === 'TECHNICIAN' ? 'Tasks' : 'Complaints'}
        </Link>
        {user?.role === 'ADMIN' && (
          <div className="flex gap-2">
            <button onClick={() => setEditing((v) => !v)} className="btn-secondary text-xs">
              <Edit3 className="h-3.5 w-3.5" /> {editing ? 'Cancel Edit' : 'Edit'}
            </button>
            <button onClick={handleDelete} className="btn-danger text-xs">
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {actionMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {actionMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6">
            {editing ? (
              <form onSubmit={handleUpdateEdit} className="space-y-3">
                <h2 className="text-lg font-bold text-slate-900">Edit Complaint #{complaint.id}</h2>
                <select
                  className="input"
                  value={editForm.category_id}
                  onChange={(e) => setEditForm({ ...editForm, category_id: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  className="input"
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  required
                />
                <input
                  className="input"
                  value={editForm.location}
                  onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                  required
                />
                <textarea
                  className="input"
                  rows={4}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  required
                />
                <button type="submit" disabled={busy} className="btn-primary">
                  Save Changes
                </button>
              </form>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-brand-700">{complaint.category?.name}</p>
                    <h1 className="mt-1 text-2xl font-bold text-slate-900">
                      #{complaint.id} · {complaint.title}
                    </h1>
                  </div>
                  <StatusBadge value={complaint.status} />
                </div>

                <div className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                  <p><span className="font-medium text-slate-900">Location:</span> {complaint.location}</p>
                  <p><span className="font-medium text-slate-900">Reporter:</span> {complaint.reporter ? complaint.reporter.name : 'Admin-created'}</p>
                  <p><span className="font-medium text-slate-900">Assigned Technician:</span> {complaint.assignment?.technician ? complaint.assignment.technician.name : 'Unassigned'}</p>
                  <p><span className="font-medium text-slate-900">Created:</span> {new Date(complaint.created_at).toLocaleString()}</p>
                </div>

                <div className="mt-5">
                  <h2 className="text-sm font-semibold text-slate-900">Description</h2>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{complaint.description}</p>
                </div>

                {complaint.admin_closure_remark && (
                  <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <p className="font-semibold text-slate-800">Admin Closure Remark</p>
                    <p className="mt-1 text-slate-600">{complaint.admin_closure_remark}</p>
                  </div>
                )}

                {complaint.has_photo && complaint.photo_url && (
                  <div className="mt-5">
                    <h2 className="mb-2 text-sm font-semibold text-slate-900">Attached Complaint Photo</h2>
                    <AuthImage src={complaint.photo_url} alt="Complaint photo" />
                  </div>
                )}
              </>
            )}
          </div>

          {/* Completion Reports */}
          <div className="card p-6">
            <h2 className="mb-4 text-lg font-bold text-slate-900">
              Completion Reports ({(complaint.completion_reports || []).length})
            </h2>
            {(complaint.completion_reports || []).length === 0 ? (
              <p className="text-sm text-slate-500">No completion reports submitted yet.</p>
            ) : (
              <div className="space-y-4">
                {complaint.completion_reports.map((r) => (
                  <div key={r.id} className="rounded-lg border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Report #{r.id} by {r.technician?.name || `Tech #${r.technician_id}`}
                        </p>
                        <p className="text-xs text-slate-500">{new Date(r.submitted_at).toLocaleString()}</p>
                      </div>
                      <StatusBadge value={r.review_status} />
                    </div>
                    <p className="mt-2 text-sm text-slate-700">{r.remark}</p>
                    {r.review_remark && (
                      <p className="mt-2 rounded bg-rose-50 px-3 py-2 text-xs text-rose-700">
                        <span className="font-semibold">Review Remark:</span> {r.review_remark}
                      </p>
                    )}
                    {r.has_photo && r.photo_url && (
                      <div className="mt-3">
                        <AuthImage src={r.photo_url} alt={`Completion report ${r.id}`} className="max-h-72 w-full rounded-lg object-cover" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Technician Submit Completion Report */}
          {user?.role === 'TECHNICIAN' && complaint.status === 'ASSIGNED_IN_PROGRESS' && (
            <div className="card p-6">
              <h2 className="mb-3 text-lg font-bold text-slate-900">Submit Completion Report</h2>
              <form onSubmit={handleSubmitReport} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Completion Photo *</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-brand-700"
                    onChange={(e) => setReportPhoto(e.target.files?.[0] || null)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Maintenance Remark *</label>
                  <textarea
                    className="input"
                    rows={3}
                    placeholder="Describe the repair completed..."
                    value={reportRemark}
                    onChange={(e) => setReportRemark(e.target.value)}
                    minLength={3}
                    required
                  />
                </div>
                <button type="submit" disabled={busy} className="btn-primary">
                  <Upload className="h-4 w-4" /> Submit Report
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Right Column: Admin Controls & History */}
        <div className="space-y-6">
          {user?.role === 'ADMIN' && !isTerminal && (
            <>
              <div className="card p-5">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <UserCheck className="h-4 w-4 text-brand-600" /> Assign / Reassign Technician
                </h2>
                <form onSubmit={handleAssign} className="space-y-3">
                  <select className="input" value={techId} onChange={(e) => setTechId(e.target.value)} required>
                    <option value="">Select active technician...</option>
                    {technicians.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.email})
                      </option>
                    ))}
                  </select>
                  <button type="submit" disabled={busy} className="btn-primary w-full">
                    Confirm Assignment
                  </button>
                </form>
              </div>

              {hasPendingReport && complaint.status === 'ASSIGNED_IN_PROGRESS' && (
                <div className="card p-5">
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                    <RotateCcw className="h-4 w-4 text-rose-600" /> Request Rework
                  </h2>
                  <form onSubmit={handleRework} className="space-y-3">
                    <textarea
                      className="input"
                      rows={2}
                      placeholder="Mandatory rework remark..."
                      value={reworkRemark}
                      onChange={(e) => setReworkRemark(e.target.value)}
                      minLength={3}
                      required
                    />
                    <button type="submit" disabled={busy} className="btn-secondary w-full text-rose-600">
                      Request Rework
                    </button>
                  </form>
                </div>
              )}

              <div className="card p-5">
                <h2 className="mb-3 text-sm font-bold text-slate-900">Final Status Decision</h2>
                <textarea
                  className="input mb-3"
                  rows={2}
                  placeholder="Remark (mandatory for Close)"
                  value={statusRemark}
                  onChange={(e) => setStatusRemark(e.target.value)}
                />
                <div className="space-y-2">
                  {hasPendingReport && complaint.status === 'ASSIGNED_IN_PROGRESS' && (
                    <button
                      onClick={() => handleStatusChange('COMPLETED')}
                      disabled={busy}
                      className="btn-primary w-full bg-emerald-600 hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Mark Completed
                    </button>
                  )}
                  <button
                    onClick={() => handleStatusChange('CLOSED')}
                    disabled={busy}
                    className="btn-danger w-full"
                  >
                    <XCircle className="h-4 w-4" /> Close Complaint
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Status History */}
          <div className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
              <Clock className="h-4 w-4 text-slate-500" /> Status History
            </h2>
            <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
              {history.map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-600" />
                  <p className="text-xs font-semibold text-slate-900">
                    {h.old_status ? `${h.old_status} → ` : ''}
                    {h.new_status}
                  </p>
                  {h.remark && <p className="text-xs text-slate-600">{h.remark}</p>}
                  <p className="text-[11px] text-slate-400">
                    {h.changed_by_user?.name || 'System'} · {new Date(h.created_at).toLocaleString()}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
