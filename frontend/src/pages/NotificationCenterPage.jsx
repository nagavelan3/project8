import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Mail, CheckCircle, XCircle, Info, ExternalLink } from 'lucide-react';
import { getNotifications } from '../api/notificationsApi';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';

function NotifIcon({ subject = '' }) {
  const s = subject.toLowerCase();
  if (s.includes('reject')) return <XCircle className="w-5 h-5 text-rose-500" />;
  if (s.includes('ready') || s.includes('complet')) return <CheckCircle className="w-5 h-5 text-emerald-500" />;
  if (s.includes('approval') || s.includes('required')) return <Info className="w-5 h-5 text-indigo-500" />;
  return <Mail className="w-5 h-5 text-gray-400" />;
}

function notifBg(subject = '') {
  const s = subject.toLowerCase();
  if (s.includes('reject')) return 'border-rose-200 bg-rose-50/40';
  if (s.includes('ready') || s.includes('complet')) return 'border-emerald-200 bg-emerald-50/40';
  if (s.includes('approval') || s.includes('required')) return 'border-indigo-200 bg-indigo-50/40';
  return 'border-gray-200 bg-gray-50';
}

export default function NotificationCenterPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getNotifications()
      .then((res) => setNotifications(res.data.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Notification Center</h2>
          <p className="text-gray-500 text-sm mt-0.5">
            Audit history of transactional email notifications dispatched by the workflow engine
          </p>
        </div>
        <span className="bg-indigo-100 text-indigo-800 text-xs font-bold px-3 py-1.5 rounded-full border border-indigo-200">
          {notifications.length} Total Emails
        </span>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs font-medium text-gray-600 bg-white p-3.5 rounded-xl border border-gray-200 shadow-2xs">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
          Manager Approval Request
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
          Request Rejection Notice
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          Successful Request Closure Notice
        </span>
      </div>

      {loading ? (
        <LoadingSpinner text="Retrieving email notifications..." />
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs">
          <EmptyState
            title="No email notifications dispatched"
            description="Notifications will appear here as travel requests transition through approvals, rejections, and fulfillment completion."
            icon={Bell}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {[...notifications].reverse().map((n) => (
            <div
              key={n.id}
              className={`flex items-start gap-4 p-5 rounded-2xl border transition-all ${notifBg(n.subject)} ${
                !n.read ? 'ring-1 ring-indigo-200 shadow-2xs' : ''
              }`}
            >
              <div className="mt-0.5 p-2 bg-white rounded-xl shadow-2xs border border-gray-100">
                <NotifIcon subject={n.subject} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                  <p className="text-sm font-bold text-gray-900">{n.subject}</p>
                  <span className="text-[11px] text-gray-400 whitespace-nowrap">
                    {n.sentAt && new Date(n.sentAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mb-2">
                  📬 Recipient: <span className="font-semibold text-gray-700">{n.to}</span>
                </p>
                <div className="bg-white/90 rounded-xl px-4 py-3 text-xs text-gray-800 font-medium italic border border-gray-200/60 leading-relaxed shadow-2xs">
                  "{n.body}"
                </div>
                {n.requestId && (
                  <div className="mt-2.5">
                    <button
                      onClick={() => navigate(`/requests/${n.requestId}`)}
                      className="text-[11px] text-indigo-600 hover:text-indigo-800 font-bold inline-flex items-center gap-1 hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" /> View Associated Request
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
