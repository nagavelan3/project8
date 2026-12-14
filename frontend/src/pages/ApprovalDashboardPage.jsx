import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, Eye, Clock } from 'lucide-react';
import { getPendingApprovals } from '../api/approvalsApi';
import { approveRequest, rejectRequest } from '../api/requestsApi';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';

export default function ApprovalDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useApp();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // { type, request }
  const [comment, setComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    getPendingApprovals()
      .then((res) => setRequests(res.data.data || []))
      .catch(() => addToast('Failed to load pending approvals.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAction = async () => {
    if (!modal) return;
    if (modal.type === 'reject' && !comment.trim()) {
      addToast('Rejection comment is required.', 'warning');
      return;
    }
    setActionLoading(true);
    try {
      if (modal.type === 'approve') {
        await approveRequest(modal.request.id, { approverId: user?.id, comment });
        addToast(`${modal.request.requestNumber} approved!`, 'success');
      } else {
        await rejectRequest(modal.request.id, { approverId: user?.id, comment });
        addToast(`${modal.request.requestNumber} rejected.`, 'info');
      }
      setModal(null); setComment('');
      load();
    } catch (err) {
      addToast(err.response?.data?.message || 'Action failed.', 'error');
    } finally { setActionLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Approval Dashboard</h2>
          <p className="text-gray-500 text-sm mt-1">Review and act on high-budget travel requests requiring approval.</p>
        </div>
        <span className="bg-yellow-100 text-yellow-800 text-sm font-medium px-3 py-1.5 rounded-full">
          {requests.length} Pending
        </span>
      </div>

      {/* Info Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 flex items-start gap-3">
        <Clock className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">SLA timers are paused while requests await your approval.</p>
          <p className="text-amber-700 mt-0.5">Approve or reject promptly to maintain service level agreements.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? <LoadingSpinner /> : requests.length === 0 ? (
          <EmptyState title="No pending approvals" description="All requests have been processed. Great work!" icon={CheckCircle} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider border-b border-gray-200">
                <tr>
                  {['Request ID','Requester','Destination','Travel Date','Trip Type','Budget','Submitted','SLA','Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4 font-mono text-indigo-600 font-semibold text-xs">{r.requestNumber}</td>
                    <td className="px-4 py-4 text-gray-800 font-medium">{r.requester?.name}</td>
                    <td className="px-4 py-4 font-medium text-gray-900">{r.destinationCity}</td>
                    <td className="px-4 py-4 text-gray-600">{r.travelDate && new Date(r.travelDate).toLocaleDateString()}</td>
                    <td className="px-4 py-4"><Badge status={r.tripType} /></td>
                    <td className="px-4 py-4"><Badge status={r.budgetRange} /></td>
                    <td className="px-4 py-4 text-gray-500 text-xs">{r.createdDate && new Date(r.createdDate).toLocaleDateString()}</td>
                    <td className="px-4 py-4">
                      <span className={`text-xs px-2 py-1 rounded-full ${r.slaStatus?.isPaused ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                        {r.slaStatus?.isPaused ? '⏸ Paused' : '▶ Running'}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => navigate(`/requests/${r.id}`)} className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg" title="View Details">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button onClick={() => { setModal({ type:'approve', request:r }); setComment(''); }} className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg" title="Approve">
                          <CheckCircle className="w-4 h-4" />
                        </button>
                        <button onClick={() => { setModal({ type:'reject', request:r }); setComment(''); }} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg" title="Reject">
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Action Modal */}
      <Modal
        isOpen={!!modal}
        onClose={() => { setModal(null); setComment(''); }}
        title={modal?.type === 'approve' ? '✅ Approve Request' : '❌ Reject Request'}
        footer={
          <>
            <button onClick={() => { setModal(null); setComment(''); }} className="px-4 py-2 text-sm border border-gray-300 rounded-lg text-gray-600">Cancel</button>
            <button
              onClick={handleAction}
              disabled={actionLoading}
              className={`px-4 py-2 text-sm text-white rounded-lg font-medium disabled:opacity-60 ${modal?.type === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
            >
              {actionLoading ? 'Processing...' : modal?.type === 'approve' ? 'Approve' : 'Reject'}
            </button>
          </>
        }
      >
        {modal && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1">
              <p><strong>Request:</strong> {modal.request.requestNumber}</p>
              <p><strong>Destination:</strong> {modal.request.destinationCity}</p>
              <p><strong>Requester:</strong> {modal.request.requester?.name}</p>
              <p><strong>Budget:</strong> {modal.request.budgetRange}</p>
              {modal.request.recommendation && (
                <p className="mt-2 text-indigo-700 bg-indigo-50 p-2 rounded text-xs">💡 {mo/dal.request.recommendation}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Comment {modal.type === 'reject' && <span className="text-red-500">*</span>}
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={modal.type === 'approve' ? 'Optional approval notes...' : 'Reason for rejection (required)...'}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
              />
            </div>
            {modal.type === 'reject' && (
              <div className="bg-red-50 text-red-700 text-xs p-3 rounded-lg border border-red-200">
                ⚠️ Rejecting will close the request and send a rejection email to {modal.request.requester?.email}.
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
