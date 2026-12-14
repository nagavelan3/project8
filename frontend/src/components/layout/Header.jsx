import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const pageTitle = {
  '/dashboard':     'Dashboard',
  '/requests/new':  'New Travel Request',
  '/requests':      'All Requests',
  '/approvals':     'Approval Dashboard',
  '/tasks':         'Task Management',
  '/notifications': 'Notification Center',
};

export default function Header() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const title = pathname.startsWith('/requests/') && pathname !== '/requests/new'
    ? 'Request Details'
    : pageTitle[pathname] || 'Weather Travel Advisor';

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
      <h2 className="text-xl font-bold text-gray-900">{title}</h2>
      {user && (
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-semibold text-gray-800">{user.name}</p>
            <p className="text-xs text-gray-500 capitalize">{user.role}</p>
          </div>
          <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
            {user.name?.charAt(0).toUpperCase()}
          </div>
        </div>
      )}
    </header>
  );
}
