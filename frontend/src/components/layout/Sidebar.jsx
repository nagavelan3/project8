import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, PlusCircle, CheckSquare, Bell, 
  ClipboardList, LogOut, ChevronLeft, ChevronRight,
  Plane
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

function NavItem({ to, icon: Icon, label, collapsed }) {
  const { pathname } = useLocation();
  const active = pathname === to || (to !== '/dashboard' && pathname.startsWith(to));
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
        active 
          ? 'bg-indigo-600 text-white shadow-sm' 
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      }`}
    >
      <Icon className="w-5 h-5 flex-shrink-0" />
      {!collapsed && <span>{label}</span>}
    </Link>
  );
}

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  const roleBadgeColor = {
    requester: 'bg-blue-100 text-blue-700',
    manager:   'bg-purple-100 text-purple-700',
    support:   'bg-emerald-100 text-emerald-700',
  };

  return (
    <aside className={`flex flex-col bg-white border-r border-gray-200 shadow-sm transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'} min-h-screen`}>
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-gray-100 ${collapsed ? 'justify-center' : ''}`}>
        <div className="p-2 bg-indigo-600 rounded-xl">
          <Plane className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div>
            <h1 className="text-sm font-bold text-gray-900 leading-tight">Weather Travel</h1>
            <p className="text-xs text-gray-500">Advisor</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <NavItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" collapsed={collapsed} />
        {user?.role === 'requester' && (
          <NavItem to="/requests/new" icon={PlusCircle} label="New Request" collapsed={collapsed} />
        )}
        <NavItem to="/requests" icon={ClipboardList} label="All Requests" collapsed={collapsed} />
        {user?.role === 'manager' && (
          <NavItem to="/approvals" icon={CheckSquare} label="Approvals" collapsed={collapsed} />
        )}
        {(user?.role === 'support' || user?.role === 'manager') && (
          <NavItem to="/tasks" icon={CheckSquare} label="Task Management" collapsed={collapsed} />
        )}
        <NavItem to="/notifications" icon={Bell} label="Notifications" collapsed={collapsed} />
      </nav>

      {/* User + Collapse */}
      <div className="p-3 border-t border-gray-100">
        {!collapsed && user && (
          <div className="mb-3 p-3 bg-gray-50 rounded-lg">
            <p className="text-sm font-semibold text-gray-800 truncate">{user.name}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleBadgeColor[user.role] || 'bg-gray-100 text-gray-600'}`}>
              {user.role}
            </span>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={`flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors ${collapsed ? 'justify-center' : ''}`}
        >
          <LogOut className="w-4 h-4" />
          {!collapsed && 'Sign Out'}
        </button>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center justify-center w-full mt-2 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
}
