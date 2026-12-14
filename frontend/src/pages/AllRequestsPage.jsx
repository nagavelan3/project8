import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, Globe } from 'lucide-react';
import { getRequests } from '../api/requestsApi';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

export default function AllRequestsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterBudget, setFilterBudget] = useState('');
  const [filterTrip, setFilterTrip] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (filterStatus) params.status = filterStatus;
    if (filterBudget) params.budget = filterBudget;
    if (filterTrip) params.tripType = filterTrip;
    getRequests(params)
      .then((res) => setRequests(res.data.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [search, filterStatus, filterBudget, filterTrip]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">All Requests</h2>
        <span className="text-sm text-gray-500">{requests.length} total</span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search city, request ID, requester..."
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="">All Statuses</option>
          <option value="Open">Open</option>
          <option value="Closed">Closed</option>
        </select>
        <select value={filterBudget} onChange={(e) => setFilterBudget(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="">All Budgets</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>
        <select value={filterTrip} onChange={(e) => setFilterTrip(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="">All Trip Types</option>
          <option value="Vacation">Vacation</option>
          <option value="Business">Business</option>
          <option value="Adventure">Adventure</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? <LoadingSpinner /> : requests.length === 0 ? (
          <EmptyState title="No requests found" description="Try adjusting your filters." icon={Globe} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider border-b border-gray-200">
                <tr>
                  {['Request ID','Requester','Destination','Travel Date','Trip Type','Budget','Approval Status','Assigned Group','Status','Created'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                  ))}
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {requests.map((r) => (
                  <tr key={r.id} onClick={() => navigate(`/requests/${r.id}`)} className="hover:bg-indigo-50 cursor-pointer transition-colors">
                    <td className="px-4 py-3 font-mono text-indigo-600 font-semibold text-xs">{r.requestNumber}</td>
                    <td className="px-4 py-3 text-gray-700">{r.requester?.name}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{r.destinationCity}</td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{r.travelDate && new Date(r.travelDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3"><Badge status={r.tripType} /></td>
                    <td className="px-4 py-3"><Badge status={r.budgetRange} /></td>
                    <td className="px-4 py-3"><Badge status={r.approvalStatus} /></td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{r.assignedGroup || '—'}</td>
                    <td className="px-4 py-3"><Badge status={r.status} /></td>
                    <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">{r.createdDate && new Date(r.createdDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3"><ChevronRight className="w-4 h-4 text-gray-400" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
