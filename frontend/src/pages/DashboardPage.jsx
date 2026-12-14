import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Globe, Clock, CheckCircle, XCircle, Archive, PlusCircle, 
  ChevronRight, Sparkles, Plane, Search, Filter 
} from 'lucide-react';
import { getStats } from '../api/statsApi';
import { getRequests } from '../api/requestsApi';
import { useAuth } from '../context/AuthContext';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';

function StatCard({ label, value, icon: Icon, color, sublabel }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-xs p-5 flex items-center gap-4 hover:shadow-sm transition-shadow">
      <div className={`p-3 rounded-xl ${color} flex-shrink-0`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-gray-900 leading-tight">{value ?? 0}</p>
        <p className="text-xs font-semibold text-gray-600 truncate">{label}</p>
        {sublabel && <p className="text-[11px] text-gray-400 mt-0.5">{sublabel}</p>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [budgetFilter, setBudgetFilter] = useState('');

  const loadData = () => {
    setLoading(true);
    Promise.all([getStats(), getRequests()])
      .then(([sRes, rRes]) => {
        setStats(sRes.data.data);
        setRequests(rRes.data.data || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredRequests = useMemo(() => {
    return requests.filter(r => {
      const matchSearch = !searchTerm || 
        r.destinationCity?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.requestNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.requester?.name?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = !statusFilter || r.status === statusFilter || r.approvalStatus === statusFilter;
      const matchBudget = !budgetFilter || r.budgetRange === budgetFilter;
      return matchSearch && matchStatus && matchBudget;
    });
  }, [requests, searchTerm, statusFilter, budgetFilter]);

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            Welcome back, {user?.name || 'Traveler'}
          </h2>
          <p className="text-gray-500 text-sm mt-0.5">
            Role: <span className="font-semibold capitalize text-indigo-600">{user?.role}</span> · Weather-Based Travel Recommendation Service
          </p>
        </div>
        {user?.role === 'requester' && (
          <button
            onClick={() => navigate('/requests/new')}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-all"
          >
            <PlusCircle className="w-4 h-4" /> Create Travel Request
          </button>
        )}
      </div>

      {/* ─── Requirement 2: Service Selection Card ─── */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-600 rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="p-3.5 bg-white/15 backdrop-blur-md rounded-2xl border border-white/20">
              <Plane className="w-8 h-8 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full text-indigo-100">
                  Featured Service Item
                </span>
                <span className="flex items-center gap-1 text-[11px] text-amber-200 font-medium">
                  <Sparkles className="w-3 h-3" /> Real-time Weather Intelligence
                </span>
              </div>
              <h3 className="text-xl font-bold mt-1 text-white">Weather-Based Travel Recommendation</h3>
              <p className="text-indigo-100 text-sm mt-0.5 max-w-xl">
                Get weather-driven travel advisories, custom recommendations by trip type, and end-to-end itinerary support.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/requests/new')}
            className="bg-white text-indigo-700 hover:bg-indigo-50 font-bold px-6 py-3 rounded-xl shadow-md text-sm transition-all whitespace-nowrap flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plane className="w-4 h-4 text-indigo-600" />
            Select Service &amp; Request
          </button>
        </div>
      </div>

      {/* ─── Requirement 6: Dashboard Statistics ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Total Requests"    value={stats?.total}           icon={Globe}        color="bg-indigo-600" sublabel="All time submissions" />
        <StatCard label="Pending Approval"  value={stats?.pendingApproval} icon={Clock}        color="bg-amber-500"  sublabel="Manager review needed" />
        <StatCard label="Approved Requests" value={stats?.approved}        icon={CheckCircle}  color="bg-emerald-600" sublabel="Processing in teams" />
        <StatCard label="Rejected Requests" value={stats?.rejected}        icon={XCircle}      color="bg-rose-500"   sublabel="Closed without tasks" />
        <StatCard label="Completed Requests" value={stats?.completed}      icon={Archive}      color="bg-teal-600"   sublabel="Fulfilled &amp; notified" />
      </div>

      {/* ─── Requirement 6: Request Management Table ─── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-gray-900">Request Management Directory</h3>
            <p className="text-xs text-gray-500 mt-0.5">Track, filter, and review travel recommendation service requests</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search city, ID, requester..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            {/* Filter by Status */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 outline-none"
            >
              <option value="">All Statuses</option>
              <option value="PendingApproval">Pending Approval</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Open">Open</option>
              <option value="Closed">Closed</option>
            </select>
            {/* Filter by Budget */}
            <select
              value={budgetFilter}
              onChange={(e) => setBudgetFilter(e.target.value)}
              className="text-xs border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 outline-none"
            >
              <option value="">All Budgets</option>
              <option value="High">High Budget</option>
              <option value="Medium">Medium Budget</option>
              <option value="Low">Low Budget</option>
            </select>
            <Link
              to="/requests"
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold px-2 py-1 flex items-center gap-1"
            >
              View Full List <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <Globe className="w-10 h-10 mx-auto mb-2 text-gray-300" />
            <p className="text-sm font-medium text-gray-600">No matching travel requests found</p>
            <p className="text-xs text-gray-400 mt-1">Try clearing your search or filter filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50/80 text-gray-500 text-xs font-semibold uppercase tracking-wider border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3">Request ID</th>
                  <th className="px-4 py-3">Requester</th>
                  <th className="px-4 py-3">Destination City</th>
                  <th className="px-4 py-3">Travel Date</th>
                  <th className="px-4 py-3">Trip Type</th>
                  <th className="px-4 py-3">Budget Range</th>
                  <th className="px-4 py-3">Approval Status</th>
                  <th className="px-4 py-3">Assigned Group</th>
                  <th className="px-4 py-3">Request Status</th>
                  <th className="px-4 py-3">Created Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRequests.slice(0, 10).map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => navigate(`/requests/${r.id}`)}
                    className="hover:bg-indigo-50/40 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono text-indigo-600 font-bold text-xs">{r.requestNumber}</td>
                    <td className="px-4 py-3.5 font-medium text-gray-900">{r.requester?.name}</td>
                    <td className="px-4 py-3.5 font-semibold text-gray-900">
                      📍 {r.destinationCity}
                    </td>
                    <td className="px-4 py-3.5 text-gray-600 text-xs whitespace-nowrap">
                      {r.travelDate && new Date(r.travelDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5"><Badge status={r.tripType} /></td>
                    <td className="px-4 py-3.5"><Badge status={r.budgetRange} /></td>
                    <td className="px-4 py-3.5"><Badge status={r.approvalStatus} /></td>
                    <td className="px-4 py-3.5 text-xs text-gray-600 font-medium whitespace-nowrap">
                      {r.assignedGroup ? (
                        <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-100 font-medium">
                          {r.assignedGroup}
                        </span>
                      ) : (
                        <span className="text-gray-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5"><Badge status={r.status} /></td>
                    <td className="px-4 py-3.5 text-gray-400 text-xs whitespace-nowrap">
                      {r.createdDate && new Date(r.createdDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <span className="text-xs text-indigo-600 hover:text-indigo-900 font-semibold inline-flex items-center gap-1">
                        View <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Role Navigation Quick Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {user?.role === 'manager' && (
          <Link to="/approvals" className="bg-purple-50/70 border border-purple-200/80 rounded-2xl p-5 hover:bg-purple-100/70 transition-all group shadow-2xs">
            <div className="flex items-center justify-between">
              <CheckCircle className="w-6 h-6 text-purple-600 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold bg-purple-200 text-purple-800 px-2 py-0.5 rounded-full">
                {stats?.pendingApproval ?? 0} Pending
              </span>
            </div>
            <h4 className="font-bold text-purple-900 mt-3">Manager Approval Hub</h4>
            <p className="text-xs text-purple-700 mt-1">Review, approve, or reject high-budget travel requests.</p>
          </Link>
        )}
        {(user?.role === 'support' || user?.role === 'manager') && (
          <Link to="/tasks" className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-5 hover:bg-emerald-100/70 transition-all group shadow-2xs">
            <div className="flex items-center justify-between">
              <Archive className="w-6 h-6 text-emerald-600 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full">
                {stats?.pendingTasks ?? 0} Incomplete
              </span>
            </div>
            <h4 className="font-bold text-emerald-900 mt-3">Fulfillment Task Management</h4>
            <p className="text-xs text-emerald-700 mt-1">Execute Travel Desk Support Group fulfillment tasks.</p>
          </Link>
        )}
        <Link to="/notifications" className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-5 hover:bg-blue-100/70 transition-all group shadow-2xs">
          <div className="flex items-center justify-between">
            <Clock className="w-6 h-6 text-blue-600 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-bold bg-blue-200 text-blue-800 px-2 py-0.5 rounded-full">
              {stats?.unreadNotifications ?? 0} Unread
            </span>
          </div>
          <h4 className="font-bold text-blue-900 mt-3">Email Notification Center</h4>
          <p className="text-xs text-blue-700 mt-1">Audit dispatched approvals, rejections, and closures.</p>
        </Link>
      </div>
    </div>
  );
}
