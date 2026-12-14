import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  MapPin, Calendar, Briefcase, DollarSign, Users, Clock,
  CheckCircle, XCircle, AlertCircle, Info, ArrowLeft, Lightbulb,
  MessageSquare, Send, CheckSquare, Sparkles, AlertTriangle
} from 'lucide-react';
import { getRequest, addComment, approveRequest, rejectRequest } from '../api/requestsApi';
import { completeTask } from '../api/tasksApi';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import Badge from '../components/common/Badge';
import WeatherCard from '../components/weather/WeatherCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Modal from '../components/common/Modal';
import Card from '../components/common/Card';

function formatSlaDuration(ms) {
  if (!ms || ms < 0) return '0s';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

function InfoRow({ label, value, children }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-gray-100 last:border-0">
      <span className="text-sm font-medium text-gray-500">{label}</span>
      <span className="text-sm font-semibold text-gray-900 text-right">{children || value || '—'}</span>
    </div>
  );
}

export default function RequestDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useApp();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [approvalModal, setApprovalModal] = useState(null); // 'approve' | 'reject' | null
  const [approvalComment, setApprovalComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // New comment input
  const [newCommentText, setNewCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  // Live SLA ticking
  const [liveElapsed, setLiveElapsed] = useState(0);

  const loadData = useCallback(() => {
    setLoading(true);
    getRequest(id)
      .then((res) => {
        if (res.data.success) {
          setRequest(res.data.data);
          setLiveElapsed(res.data.data.slaStatus?.elapsedTime || 0);
        }
      })
      .catch(() => addToast('Failed to load request.', 'error'))
      .finally(() => setLoading(false));
  }, [id, addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Live SLA interval
  useEffect(() => {
    if (!request || !request.slaStatus?.isActive || request.slaStatus?.isPaused || request.slaStatus?.isCompleted) {
      return;
    }
    const interval = setInterval(() => {
      setLiveElapsed((prev) => prev + 1000);
    }, 1000);
    return () => clearInterval(interval);
  }, [request]);

  const handleApprove = async () => {
    setActionLoading(true);
    try {
      await approveRequest(id, { approverId: user?.id, comment: approvalComment });
      addToast('Travel Request approved! Tasks assigned to Travel Desk Support Group.', 'success');
      setApprovalModal(null);
      setApprovalComment('');
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Approval failed.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!approvalComment.trim()) {
      addToast('A rejection comment is required.', 'warning');
      return;
    }
    setActionLoading(true);
    try {
      await rejectRequest(id, { approverId: user?.id, comment: approvalComment });
      addToast('Travel Request rejected. Requester notified via email.', 'info');
      setApprovalModal(null);
      setApprovalComment('');
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Rejection failed.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteTask = async (taskId) => {
    try {
      const res = await completeTask(taskId, { completedBy: user?.id });
      addToast('Fulfillment task marked as completed!', 'success');
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to complete task.', 'error');
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    setCommentSubmitting(true);
    try {
      await addComment(id, {
        text: newCommentText.trim(),
        author: user?.name || 'Staff Member',
        role: user?.role || 'Staff'
      });
      addToast('Comment posted successfully.', 'success');
      setNewCommentText('');
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to post comment.', 'error');
    } finally {
      setCommentSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Retrieving comprehensive travel request details..." />;
  if (!request) {
    return (
      <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
        <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-gray-800">Travel Request Not Found</h3>
        <p className="text-sm text-gray-500 mt-1">The request ID may be invalid or removed.</p>
        <button onClick={() => navigate('/requests')} className="mt-4 text-indigo-600 hover:underline font-semibold text-sm">
          ← Back to All Requests
        </button>
      </div>
    );
  }

  const tasks = request.tasks || [];
  const notifications = request.notifications || [];
  const comments = request.comments || [];
  const sla = request.slaStatus || {};
  const canApprove = user?.role === 'manager' && request.approvalStatus === 'PendingApproval';
  const canCompleteTasks = user?.role === 'support' || user?.role === 'manager';

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* ── Top Action & Identification Bar ── */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-2xs">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl border border-gray-200 hover:bg-gray-100 text-gray-500 transition-colors"
            title="Go Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-2xl font-black text-gray-900 font-mono tracking-tight">
                {request.requestNumber}
              </span>
              <Badge status={request.approvalStatus} />
              <Badge status={request.status} />
              <Badge status={request.completionStatus} />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Created on {new Date(request.createdDate).toLocaleString()} · Requester:{' '}
              <span className="font-semibold text-gray-700">{request.requester?.name}</span> ({request.requester?.email})
            </p>
          </div>
        </div>

        {/* Manager Approval Actions */}
        {canApprove && (
          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <button
              onClick={() => setApprovalModal('approve')}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all"
            >
              <CheckCircle className="w-4 h-4" /> Approve Request
            </button>
            <button
              onClick={() => setApprovalModal('reject')}
              className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all"
            >
              <XCircle className="w-4 h-4" /> Reject Request
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Travel Details Card */}
          <Card title="Submitted Travel Information" icon={MapPin}>
            <div className="space-y-1">
              <InfoRow label="Destination City">
                <span className="text-base font-bold text-indigo-700">📍 {request.destinationCity}</span>
              </InfoRow>
              <InfoRow label="Travel Date">
                📅 {new Date(request.travelDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </InfoRow>
              <InfoRow label="Trip Type">
                <Badge status={request.tripType} />
              </InfoRow>
              <InfoRow label="Budget Range">
                <Badge status={request.budgetRange} />
              </InfoRow>
              <InfoRow label="Assigned Group">
                {request.assignedGroup ? (
                  <span className="bg-indigo-100 text-indigo-800 font-bold px-3 py-1 rounded-full text-xs border border-indigo-200">
                    🏢 {request.assignedGroup}
                  </span>
                ) : (
                  <span className="text-gray-400 italic">Pending approval routing</span>
                )}
              </InfoRow>
              <InfoRow label="Special Needs Requirement">
                <span className={request.specialNeeds === 'Yes' ? 'text-amber-700 font-bold' : 'text-gray-600'}>
                  {request.specialNeeds === 'Yes' ? '⚠️ Yes (Details below)' : 'None'}
                </span>
              </InfoRow>
              {request.notes && (
                <div className="pt-2">
                  <p className="text-xs font-semibold text-gray-500 mb-1">Special Needs Notes:</p>
                  <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 font-medium leading-relaxed">
                    "{request.notes}"
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* 2. Weather Recommendation Engine Card */}
          {request.recommendation && (
            <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-amber-100/60 border border-amber-200 rounded-2xl p-5 shadow-2xs">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 bg-amber-500 text-white rounded-xl shadow-xs">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      Weather Recommendation Engine Output
                    </span>
                    <span className="text-[10px] bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-full font-semibold">
                      Generated Recommendation
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-amber-950 mt-1 leading-snug">
                    "{request.recommendation}"
                  </p>
                  <p className="text-[11px] text-amber-800/80 mt-1">
                    Recorded in request activity comments below for auditing.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 3. Automatic Fulfillment Tasks (Travel Desk Support Group) */}
          <Card
            title="Automatic Fulfillment Tasks"
            subtitle="Assigned to Travel Desk Support Group"
            icon={CheckSquare}
          >
            {tasks.length === 0 ? (
              <div className="text-center py-6 text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                <CheckSquare className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-medium">No fulfillment tasks created yet.</p>
                <p className="text-xs mt-0.5">Tasks are automatically instantiated upon manager or workflow approval.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-gray-500 px-1 font-semibold">
                  <span>3 Standard Pre-Departure Tasks</span>
                  <span>{tasks.filter(t => t.status === 'Completed').length} / {tasks.length} Completed</span>
                </div>
                {tasks.map((task, idx) => (
                  <div
                    key={task.id}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                      task.status === 'Completed'
                        ? 'bg-emerald-50/60 border-emerald-200'
                        : 'bg-white border-gray-200 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 ${
                          task.status === 'Completed'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-indigo-100 text-indigo-700 font-mono'
                        }`}
                      >
                        {task.status === 'Completed' ? '✓' : idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm font-bold ${task.status === 'Completed' ? 'text-emerald-950 line-through opacity-80' : 'text-gray-900'}`}>
                          {task.title}
                        </p>
                        <p className="text-xs text-gray-500 font-medium">
                          Assigned: <span className="font-semibold text-gray-700">{task.assignedGroup}</span>
                        </p>
                        {task.completedAt && (
                          <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                            ✓ Completed by {task.completedBy?.name || 'Support'} on {new Date(task.completedAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                      <Badge status={task.status} />
                      {canCompleteTasks && task.status === 'Pending' && (
                        <button
                          onClick={() => handleCompleteTask(task.id)}
                          className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg shadow-2xs transition-colors"
                        >
                          Mark Done
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* 4. Comments & Activity Stream (Requirement 5 & 6) */}
          <Card title="Comments & Activity Audit" icon={MessageSquare}>
            <div className="space-y-4">
              {comments.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">No comments recorded yet.</p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {comments.map((c) => {
                    const isSystemRec = c.type === 'recommendation';
                    const isApproval = c.type === 'approval' || c.type === 'rejection';
                    return (
                      <div
                        key={c.id}
                        className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                          isSystemRec
                            ? 'bg-amber-50/70 border-amber-200'
                            : isApproval
                            ? 'bg-indigo-50/60 border-indigo-200'
                            : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-gray-900 flex items-center gap-1.5">
                            {isSystemRec && <Lightbulb className="w-3.5 h-3.5 text-amber-600" />}
                            {c.author}
                            <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-500">
                              {c.role || 'User'}
                            </span>
                          </span>
                          <span className="text-[10px] text-gray-400">
                            {c.createdAt && new Date(c.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className={`text-sm leading-relaxed ${isSystemRec ? 'font-semibold text-amber-950' : 'text-gray-800'}`}>
                          {c.text}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Add Comment Input */}
              <form onSubmit={handlePostComment} className="pt-2 border-t border-gray-100 flex gap-2">
                <input
                  type="text"
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  placeholder="Post an update or audit comment on this request..."
                  className="flex-1 px-4 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={commentSubmitting || !newCommentText.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-2xs transition-all"
                >
                  <Send className="w-3 h-3" /> Post Comment
                </button>
              </form>
            </div>
          </Card>

          {/* 5. Approval History Audit Card */}
          {request.approvalHistory?.length > 0 && (
            <Card title="Approval Log History" icon={Info}>
              <div className="space-y-2.5">
                {request.approvalHistory.map((entry, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border-l-4 text-xs ${
                      entry.action === 'Approved'
                        ? 'border-emerald-500 bg-emerald-50/50'
                        : 'border-rose-500 bg-rose-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`font-bold ${entry.action === 'Approved' ? 'text-emerald-800' : 'text-rose-800'}`}>
                        {entry.action} by {entry.actor?.name || 'Approver'}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>
                    {entry.comment && (
                      <p className="text-gray-700 italic">"{entry.comment}"</p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right 1 Column */}
        <div className="space-y-6">
          {/* ─── Requirement 8: SLA Handling Card ─── */}
          <Card title="SLA Timer Tracking" icon={Clock}>
            <div className="space-y-4">
              <div
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                  sla.isCompleted
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : sla.isPaused
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : sla.isActive
                    ? 'bg-blue-50 border-blue-200 text-blue-800'
                    : 'bg-gray-50 border-gray-200 text-gray-500'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      sla.isCompleted
                        ? 'bg-emerald-500'
                        : sla.isPaused
                        ? 'bg-amber-500 animate-pulse'
                        : sla.isActive
                        ? 'bg-blue-500 animate-ping'
                        : 'bg-gray-400'
                    }`}
                  />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    {sla.isCompleted
                      ? 'SLA Stopped (Completed)'
                      : sla.isPaused
                      ? 'SLA Paused (Awaiting Approval)'
                      : sla.isActive
                      ? 'SLA Active & Running'
                      : 'SLA Inactive'}
                  </span>
                </div>
              </div>

              {/* Elapsed Time Counter */}
              <div className="text-center py-3 bg-gray-50 rounded-xl border border-gray-200">
                <p className="text-3xl font-black text-gray-900 font-mono tracking-tight">
                  {formatSlaDuration(liveElapsed)}
                </p>
                <p className="text-xs text-gray-500 mt-1 font-medium">
                  Active fulfillment time (paused time excluded)
                </p>
              </div>

              <div className="text-[11px] text-gray-500 space-y-1 bg-white p-3 rounded-xl border border-gray-100">
                <p>
                  <strong>SLA Rule:</strong> Timer starts on submission. Paused during manager approval waiting period and resumes immediately upon approval.
                </p>
                {sla.startTime && (
                  <p>
                    <strong>Started:</strong> {new Date(sla.startTime).toLocaleString()}
                  </p>
                )}
                {sla.completedAt && (
                  <p>
                    <strong>Finalized:</strong> {new Date(sla.completedAt).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          </Card>

          {/* ─── Requirement 4: Weather Data Card ─── */}
          <Card title="Weather Service Response" subtitle={`Target: ${request.destinationCity}`} icon={Info}>
            <WeatherCard weatherData={request.weatherData} />
          </Card>

          {/* ─── Requirement 12: Notification Audit ─── */}
          <Card title="Dispatched Email Notifications" icon={AlertCircle}>
            {notifications.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-4">No emails generated for this request yet.</p>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div key={n.id} className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900 truncate">{n.subject}</span>
                      <span className="text-[10px] text-gray-400 whitespace-nowrap">
                        {new Date(n.sentAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500">To: {n.to}</p>
                    <div className="bg-white p-2 rounded border border-gray-100 text-gray-700 italic">
                      "{n.body}"
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* ─── Manager Approval / Rejection Modal ─── */}
      <Modal
        isOpen={!!approvalModal}
        onClose={() => { setApprovalModal(null); setApprovalComment(''); }}
        title={approvalModal === 'approve' ? '✅ Confirm Approval' : '❌ Confirm Rejection'}
        footer={
          <>
            <button
              onClick={() => { setApprovalModal(null); setApprovalComment(''); }}
              className="px-4 py-2 text-sm border border-gray-300 rounded-xl text-gray-700 font-semibold hover:bg-gray-50"
            >
              Cancel
            </button>
            {approvalModal === 'approve' ? (
              <button
                onClick={handleApprove}
                disabled={actionLoading}
                className="px-5 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold disabled:opacity-60 shadow-sm"
              >
                {actionLoading ? 'Processing...' : 'Approve & Route'}
              </button>
            ) : (
              <button
                onClick={handleReject}
                disabled={actionLoading}
                className="px-5 py-2 text-sm bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold disabled:opacity-60 shadow-sm"
              >
                {actionLoading ? 'Processing...' : 'Reject & Close'}
              </button>
            )}
          </>
        }
      >
        <div className="space-y-4">
          <div className="bg-gray-50 p-3.5 rounded-xl text-xs space-y-1.5 border border-gray-200">
            <p><strong>Request:</strong> {request.requestNumber}</p>
            <p><strong>Destination:</strong> {request.destinationCity} ({request.tripType})</p>
            <p><strong>Budget:</strong> {request.budgetRange}</p>
            <p><strong>Requester:</strong> {request.requester?.name} ({request.requester?.email})</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Approval / Rejection Comment {approvalModal === 'reject' && <span className="text-rose-500">*</span>}
            </label>
            <textarea
              rows={3}
              value={approvalComment}
              onChange={(e) => setApprovalComment(e.target.value)}
              placeholder={approvalModal === 'approve' ? 'Optional remarks for travel desk support...' : 'Required justification for request rejection...'}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          {approvalModal === 'reject' && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Rejection Workflow Trigger</p>
                <p className="mt-0.5">
                  This will immediately set request status to Closed, approval status to Rejected, cancel remaining activities, and dispatch email notification: <em>"Your travel recommendation request has been rejected."</em>
                </p>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
