import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckSquare, Filter, Eye, CheckCircle2, Clock, Search, Plane } from 'lucide-react';
import { getTasks, completeTask } from '../api/tasksApi';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

export default function TaskManagementPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useApp();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [completingId, setCompletingId] = useState(null);

  const loadTasks = useCallback(() => {
    setLoading(true);
    getTasks()
      .then((res) => setTasks(res.data.data || []))
      .catch(() => addToast('Failed to load fulfillment tasks.', 'error'))
      .finally(() => setLoading(false));
  }, [addToast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleComplete = async (taskId) => {
    setCompletingId(taskId);
    try {
      await completeTask(taskId, { completedBy: user?.id });
      addToast('Task marked as completed! Automatic request closure check triggered.', 'success');
      loadTasks();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to complete task.', 'error');
    } finally {
      setCompletingId(null);
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchStatus = !filterStatus || t.status === filterStatus;
      const matchSearch =
        !searchTerm ||
        t.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.assignedGroup?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.requestId?.toLowerCase().includes(searchTerm.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [tasks, filterStatus, searchTerm]);

  const pendingCount = tasks.filter((t) => t.status === 'Pending').length;
  const completedCount = tasks.filter((t) => t.status === 'Completed').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Fulfillment Task Management</h2>
          <p className="text-gray-500 text-sm mt-0.5">
            Travel Desk Support Group · 3 Automated Post-Approval Fulfillment Tasks
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1.5 rounded-full border border-amber-200">
            ⏳ {pendingCount} Pending
          </span>
          <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1.5 rounded-full border border-emerald-200">
            ✓ {completedCount} Completed
          </span>
        </div>
      </div>

      {/* Info notice about automatic request closure */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 text-xs text-indigo-900 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Automatic Request Closure Rule</p>
          <p className="text-indigo-800 mt-0.5">
            When all 3 fulfillment tasks for a request are marked as completed, the system automatically transitions the Travel Request to <strong>Closed</strong>, sets completion status to <strong>Completed</strong>, and dispatches the closure email to the requester.
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search task title, group, request ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div className="flex gap-2">
          {[
            { label: 'All Tasks', value: '' },
            { label: 'Pending', value: 'Pending' },
            { label: 'Completed', value: 'Completed' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilterStatus(opt.value)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                filterStatus === opt.value
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Requirement 10: Task Management Table ─── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Loading fulfillment tasks..." />
        ) : filteredTasks.length === 0 ? (
          <EmptyState
            title="No tasks match your query"
            description="Tasks are created immediately after requests are approved."
            icon={CheckSquare}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50/80 text-gray-500 text-xs font-semibold uppercase tracking-wider border-b border-gray-100">
                <tr>
                  <th className="px-5 py-3.5">Task Name</th>
                  <th className="px-5 py-3.5">Assigned Group</th>
                  <th className="px-5 py-3.5">Task Status</th>
                  <th className="px-5 py-3.5">Created Date</th>
                  <th className="px-5 py-3.5">Completion Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTasks.map((task) => (
                  <tr
                    key={task.id}
                    className={`transition-colors ${
                      task.status === 'Completed' ? 'bg-emerald-50/20' : 'hover:bg-gray-50/70'
                    }`}
                  >
                    {/* Task Name */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                            task.status === 'Completed' ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'
                          }`}
                        />
                        <div>
                          <p className={`font-bold text-gray-900 ${task.status === 'Completed' ? 'line-through text-gray-500' : ''}`}>
                            {task.title}
                          </p>
                          <button
                            onClick={() => navigate(`/requests/${task.requestId}`)}
                            className="text-[11px] text-indigo-600 hover:underline font-mono mt-0.5 inline-flex items-center gap-1"
                          >
                            🔗 View Request Details
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* Assigned Group (Requirement 10: Travel Desk Support Group) */}
                    <td className="px-5 py-4">
                      <span className="bg-indigo-50 text-indigo-700 font-bold px-2.5 py-1 rounded-full text-xs border border-indigo-100">
                        {task.assignedGroup}
                      </span>
                    </td>

                    {/* Task Status */}
                    <td className="px-5 py-4">
                      <Badge status={task.status} />
                    </td>

                    {/* Created Date */}
                    <td className="px-5 py-4 text-xs text-gray-500 whitespace-nowrap">
                      {task.createdDate && new Date(task.createdDate).toLocaleDateString()}
                    </td>

                    {/* Completion Status */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      {task.status === 'Completed' ? (
                        <div className="text-xs">
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                            ✓ Completed
                          </span>
                          {task.completedBy && (
                            <p className="text-[10px] text-gray-400 mt-0.5">by {task.completedBy.name}</p>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full text-xs">
                          ⏳ Pending
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 text-right">
                      {task.status === 'Pending' ? (
                        <button
                          onClick={() => handleComplete(task.id)}
                          disabled={completingId === task.id}
                          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-2xs transition-all inline-flex items-center gap-1"
                        >
                          {completingId === task.id ? (
                            <>
                              <span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Mark Complete
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                          ✓ Fulfilled
                        </span>
                      )}
                    </td>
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
