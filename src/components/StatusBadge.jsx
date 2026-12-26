import React from 'react';

const STYLES = {
  UNDER_REVIEW: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  ASSIGNED_IN_PROGRESS: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CLOSED: 'bg-slate-100 text-slate-700 ring-slate-600/20',
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  REWORK_REQUESTED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  ADMIN: 'bg-purple-50 text-purple-700 ring-purple-600/20',
  TECHNICIAN: 'bg-cyan-50 text-cyan-700 ring-cyan-600/20',
  REPORTER: 'bg-slate-100 text-slate-700 ring-slate-600/20',
};

const LABELS = {
  UNDER_REVIEW: 'Under Review',
  ASSIGNED_IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  CLOSED: 'Closed',
  PENDING: 'Pending Review',
  APPROVED: 'Approved',
  REWORK_REQUESTED: 'Rework Requested',
};

export default function StatusBadge({ value }) {
  if (!value) return null;
  const cls = STYLES[value] || 'bg-slate-100 text-slate-700 ring-slate-500/20';
  const label = LABELS[value] || value;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}>
      {label}
    </span>
  );
}
