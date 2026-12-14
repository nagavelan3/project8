import React from 'react';

const statusConfig = {
  PendingApproval: { label: 'Pending Approval', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  Approved:        { label: 'Approved',          className: 'bg-green-100 text-green-800 border-green-200' },
  Rejected:        { label: 'Rejected',           className: 'bg-red-100 text-red-800 border-red-200' },
  None:            { label: 'No Approval Needed', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  Open:            { label: 'Open',               className: 'bg-blue-100 text-blue-800 border-blue-200' },
  Closed:          { label: 'Closed',             className: 'bg-gray-100 text-gray-700 border-gray-200' },
  Completed:       { label: 'Completed',          className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  InProgress:      { label: 'In Progress',        className: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  Pending:         { label: 'Pending',            className: 'bg-orange-100 text-orange-800 border-orange-200' },
  High:            { label: 'High',               className: 'bg-red-100 text-red-700 border-red-200' },
  Medium:          { label: 'Medium',             className: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  Low:             { label: 'Low',                className: 'bg-green-100 text-green-700 border-green-200' },
  Vacation:        { label: 'Vacation',           className: 'bg-purple-100 text-purple-700 border-purple-200' },
  Business:        { label: 'Business',           className: 'bg-blue-100 text-blue-700 border-blue-200' },
  Adventure:       { label: 'Adventure',          className: 'bg-orange-100 text-orange-700 border-orange-200' },
};

export default function Badge({ status, label: customLabel, className: extra = '' }) {
  const config = statusConfig[status] || { label: status || '—', className: 'bg-gray-100 text-gray-600 border-gray-200' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.className} ${extra}`}>
      {customLabel || config.label}
    </span>
  );
}
