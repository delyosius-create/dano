import React, { useState, useEffect, useCallback } from 'react';
import { Users, MessageCircle, Phone, TrendingUp, Flag, CheckCircle, XCircle, Eye, ArrowLeft, RefreshCw, Globe, Clock, AlertTriangle } from 'lucide-react';

const API_BASE_URL = 'https://nu-unsquashable-joette.ngrok-free.dev/api';

const HEADERS = (token) => ({
  'Authorization': `Bearer ${token}`,
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true'
});

const fmt = (n) => (n ?? 0).toLocaleString();
const fmtDur = (s) => {
  if (!s) return '—';
  const m = Math.floor(s / 60), sec = s % 60;
  return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
};
const fmtDate = (d) => d ? new Date(d).toLocaleString() : '—';

// Simple horizontal bar chart using CSS
function BarChart({ data, color = 'bg-teal-500' }) {
  if (!data || data.length === 0) return <p className="text-xs text-gray-400">No data</p>;
  const max = Math.max(...data.map(d => d.count), 1);
  return (
    <div className="space-y-1">
      {data.map((item) => (
        <div key={item.date || item.country} className="flex items-center gap-2">
          <span className="text-[10px] text-gray-500 w-20 flex-shrink-0 text-right truncate">
            {item.date ? item.date.slice(5) : item.country}
          </span>
          <div className="flex-1 h-4 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${color} rounded-full transition-all duration-500`}
              style={{ width: `${Math.max(2, (item.count / max) * 100)}%` }}
            />
          </div>
          <span className="text-[10px] font-semibold text-gray-600 w-6">{item.count}</span>
        </div>
      ))}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color = 'text-teal-600', bg = 'bg-teal-50' }) {
  return (
    <div className={`${bg} rounded-2xl p-4`}>
      <div className="flex items-center gap-2 mb-1">
        <Icon className={`w-4 h-4 ${color}`} />
        <span className="text-xs text-gray-500 font-medium">{label}</span>
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  );
}

// ---- Tab 1: Conversations ----
function ConversationsTab({ token }) {
  const [calls, setCalls] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState(null);
  const [transcript, setTranscript] = useState(null);
  const limit = 20;

  const fetchCalls = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (filter) params.set('callType', filter);
      const r = await fetch(`${API_BASE_URL}/admin/calls?${params}`, { headers: HEADERS(token) });
      if (r.ok) {
        const d = await r.json();
        setCalls(d.calls);
        setTotal(d.total);
      }
    } finally {
      setLoading(false);
    }
  }, [token, page, filter]);

  useEffect(() => { fetchCalls(); }, [fetchCalls]);

  const fetchDetail = async (roomId) => {
    const r = await fetch(`${API_BASE_URL}/admin/calls/${roomId}`, { headers: HEADERS(token) });
    if (r.ok) {
      const d = await r.json();
      setDetail(d.call);
      setTranscript(null);
    }
  };

  const fetchTranscript = async (roomId) => {
    const r = await fetch(`${API_BASE_URL}/admin/flags/${roomId}/transcript`, { headers: HEADERS(token) });
    if (r.ok) {
      const d = await r.json();
      setTranscript(d.messages);
    }
  };

  if (detail) {
    return (
      <div>
        <button onClick={() => { setDetail(null); setTranscript(null); }}
          className="flex items-center gap-1 text-sm text-teal-600 hover:text-teal-800 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to list
        </button>
        <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-4">
          <h3 className="font-bold text-gray-800 mb-3">Room: <span className="font-mono text-xs text-gray-500">{detail.room_id}</span></h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div className="text-center bg-teal-50 rounded-xl p-3">
              <p className="text-lg font-bold text-teal-600">{detail.caller_username}</p>
              <p className="text-xs text-gray-500">{detail.caller_country || 'Unknown'}</p>
            </div>
            <div className="text-center bg-blue-50 rounded-xl p-3">
              <p className="text-lg font-bold text-blue-600">{detail.receiver_username}</p>
              <p className="text-xs text-gray-500">{detail.receiver_country || 'Unknown'}</p>
            </div>
            <div className="text-center bg-gray-50 rounded-xl p-3">
              <p className="text-lg font-bold text-gray-800">{fmtDur(detail.duration_seconds)}</p>
              <p className="text-xs text-gray-500">Duration</p>
            </div>
            <div className={`text-center rounded-xl p-3 ${detail.call_type === 'voice' ? 'bg-emerald-50' : 'bg-purple-50'}`}>
              <p className={`text-lg font-bold ${detail.call_type === 'voice' ? 'text-emerald-600' : 'text-purple-600'}`}>
                {detail.call_type}
              </p>
              <p className="text-xs text-gray-500">Type</p>
            </div>
          </div>
          <div className="flex gap-4 text-sm text-gray-600 mb-4">
            <span>Messages: <strong>{detail.message_count}</strong></span>
            <span>Ratings: <strong>{detail.rating_count}</strong></span>
            <span>Flags: <strong className={detail.flag_count > 0 ? 'text-red-600' : ''}>{detail.flag_count}</strong></span>
            <span>Started: <strong>{fmtDate(detail.started_at)}</strong></span>
          </div>
          {detail.call_type === 'text' && (
            <button
              onClick={() => fetchTranscript(detail.room_id)}
              className="text-sm bg-teal-50 text-teal-700 hover:bg-teal-100 px-3 py-2 rounded-xl font-medium transition"
            >
              <Eye className="w-4 h-4 inline mr-1" />View Transcript
            </button>
          )}
        </div>
        {transcript !== null && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <h4 className="font-bold text-gray-700 mb-3">Transcript ({transcript.length} messages)</h4>
            {transcript.length === 0
              ? <p className="text-xs text-gray-400">No messages saved.</p>
              : <div className="space-y-2 max-h-96 overflow-y-auto">
                {transcript.map((msg, i) => (
                  <div key={i} className="flex gap-2 text-sm">
                    <span className="font-semibold text-teal-700 flex-shrink-0 w-24 truncate">{msg.sender_username}:</span>
                    <span className="text-gray-700 flex-1">{msg.message_text}</span>
                    <span className="text-[10px] text-gray-400 flex-shrink-0">{fmtDate(msg.sent_at)}</span>
                  </div>
                ))}
              </div>
            }
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <select
          value={filter}
          onChange={e => { setFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-300"
        >
          <option value="">All Types</option>
          <option value="text">Text</option>
          <option value="voice">Voice</option>
        </select>
        <button onClick={fetchCalls} className="p-2 hover:bg-gray-100 rounded-xl transition" title="Refresh">
          <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? 'animate-spin' : ''}`} />
        </button>
        <span className="text-sm text-gray-500 ml-auto">{fmt(total)} total</span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-gray-200">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              {['Caller', 'Receiver', 'Type', 'Duration', 'Msgs', 'Flags', 'Started', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading
              ? <tr><td colSpan={8} className="text-center py-8 text-gray-400">Loading...</td></tr>
              : calls.length === 0
              ? <tr><td colSpan={8} className="text-center py-8 text-gray-400">No calls found</td></tr>
              : calls.map(call => (
                <tr key={call.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{call.caller_username}</td>
                  <td className="px-4 py-3 text-gray-700">{call.receiver_username}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${call.call_type === 'voice' ? 'bg-emerald-100 text-emerald-700' : 'bg-purple-100 text-purple-700'}`}>
                      {call.call_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{fmtDur(call.duration_seconds)}</td>
                  <td className="px-4 py-3 text-gray-600">{call.message_count}</td>
                  <td className="px-4 py-3">
                    {call.flag_count > 0
                      ? <span className="text-red-600 font-semibold">{call.flag_count}</span>
                      : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{fmtDate(call.started_at)}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => fetchDetail(call.room_id)} className="text-teal-600 hover:text-teal-800 text-xs font-medium">View</button>
                  </td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>

      {total > limit && (
        <div className="flex items-center justify-between mt-4">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-sm disabled:opacity-40 hover:bg-gray-50">Previous</button>
          <span className="text-sm text-gray-500">Page {page} of {Math.ceil(total / limit)}</span>
          <button disabled={page >= Math.ceil(total / limit)} onClick={() => setPage(p => p + 1)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-sm disabled:opacity-40 hover:bg-gray-50">Next</button>
        </div>
      )}
    </div>
  );
}

// ---- Tab 2: Analytics ----
function AnalyticsTab({ token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch(`${API_BASE_URL}/admin/analytics`, { headers: HEADERS(token) });
      if (r.ok) setData(await r.json());
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadData(); }, [loadData]);

  if (loading) return <div className="text-center py-12 text-gray-400">Loading analytics...</div>;
  if (!data) return <div className="text-center py-12 text-red-400">Failed to load analytics.</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={Users} label="Total Users" value={fmt(data.totalUsers)} />
        <StatCard icon={Phone} label="Total Calls" value={fmt(data.totalCalls)} color="text-purple-600" bg="bg-purple-50" />
        <StatCard icon={MessageCircle} label="Messages" value={fmt(data.totalMessages)} color="text-blue-600" bg="bg-blue-50" />
        <StatCard icon={AlertTriangle} label="Pending Flags" value={fmt(data.pendingFlags)} color="text-red-600" bg="bg-red-50" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard icon={Phone} label="Voice Calls" value={fmt(data.voiceCalls)} color="text-emerald-600" bg="bg-emerald-50" />
        <StatCard icon={MessageCircle} label="Text Chats" value={fmt(data.textCalls)} color="text-cyan-600" bg="bg-cyan-50" />
        <StatCard icon={Clock} label="Avg Duration" value={fmtDur(data.avgDuration)} color="text-amber-600" bg="bg-amber-50" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h4 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-teal-500" /> Calls per Day (last 14 days)
          </h4>
          <BarChart data={data.callsPerDay} color="bg-teal-500" />
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <h4 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-500" /> New Users per Day (last 14 days)
          </h4>
          <BarChart data={data.usersPerDay} color="bg-blue-500" />
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5 md:col-span-2">
          <h4 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-500" /> Top 10 Countries
          </h4>
          <BarChart data={data.topCountries} color="bg-emerald-500" />
        </div>
      </div>
    </div>
  );
}

// ---- Tab 3: Moderation Queue ----
function ModerationTab({ token }) {
  const [flags, setFlags] = useState([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [flagDetail, setFlagDetail] = useState(null);
  const [flagDetailId, setFlagDetailId] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [resolving, setResolving] = useState(null);
  const [notes, setNotes] = useState('');
  const [resolutionType, setResolutionType] = useState('');
  const limit = 20;

  const fetchFlags = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (statusFilter) params.set('status', statusFilter);
      const r = await fetch(`${API_BASE_URL}/admin/flags?${params}`, { headers: HEADERS(token) });
      if (r.ok) {
        const d = await r.json();
        setFlags(d.flags);
        setTotal(d.total);
      }
    } finally {
      setLoading(false);
    }
  }, [token, page, statusFilter]);

  useEffect(() => { fetchFlags(); }, [fetchFlags]);

  const toggleFlagDetail = async (flagId) => {
    if (flagDetailId === flagId) { setFlagDetail(null); setFlagDetailId(null); return; }
    setLoadingDetail(true);
    try {
      const r = await fetch(`${API_BASE_URL}/admin/flags/${flagId}/detail`, { headers: HEADERS(token) });
      if (r.ok) {
        setFlagDetail(await r.json());
        setFlagDetailId(flagId);
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  const resolveFlag = async (flagId) => {
    if (!resolutionType) return;
    const r = await fetch(`${API_BASE_URL}/admin/flags/${flagId}/resolve`, {
      method: 'POST',
      headers: HEADERS(token),
      body: JSON.stringify({ resolution_type: resolutionType, notes })
    });
    if (r.ok) {
      setResolving(null);
      setNotes('');
      setResolutionType('');
      // Refresh detail if open for this flag
      if (flagDetailId === flagId) { setFlagDetail(null); setFlagDetailId(null); }
      fetchFlags();
    }
  };

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-700',
    reviewed: 'bg-blue-100 text-blue-700',
    resolved: 'bg-green-100 text-green-700',
    dismissed: 'bg-gray-100 text-gray-500'
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-300"
        >
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="reviewed">Reviewed</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>
        <button onClick={fetchFlags} className="p-2 hover:bg-gray-100 rounded-xl transition" title="Refresh">
          <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? 'animate-spin' : ''}`} />
        </button>
        <span className="text-sm text-gray-500 ml-auto">{fmt(total)} flags</span>
      </div>

      {loading
        ? <div className="text-center py-8 text-gray-400">Loading...</div>
        : flags.length === 0
        ? <div className="text-center py-8 text-gray-400">No flags found.</div>
        : (
          <div className="space-y-3">
            {flags.map(flag => (
              <div key={flag.id} className="bg-white rounded-2xl border border-gray-200 p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[flag.status] || 'bg-gray-100 text-gray-500'}`}>
                        {flag.status}
                      </span>
                      <span className="text-xs text-gray-400">{fmtDate(flag.created_at)}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 flex-wrap text-sm">
                      <span className="font-semibold text-red-600">{flag.reporter_username}</span>
                      <span className="text-gray-400">reported</span>
                      <span className="font-semibold text-gray-800">{flag.reported_username}</span>
                      <span className="text-gray-400">·</span>
                      <span className="font-medium text-gray-700">{flag.reason}</span>
                    </div>
                    {flag.details && <p className="text-xs text-gray-500 mt-1 italic">"{flag.details}"</p>}
                    <p className="text-[10px] text-gray-400 mt-1 font-mono">Room: {flag.room_id}</p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => toggleFlagDetail(flag.id)}
                      className={`p-1.5 hover:bg-gray-100 rounded-lg transition ${flagDetailId === flag.id ? 'text-teal-600 bg-teal-50' : 'text-gray-400 hover:text-teal-600'}`}
                      title="View detail"
                    >
                      {loadingDetail && flagDetailId !== flag.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
                    </button>
                    {flag.status === 'pending' && (
                      <button
                        onClick={() => setResolving(resolving === flag.id ? null : flag.id)}
                        className="p-1.5 hover:bg-gray-100 rounded-lg transition text-gray-400 hover:text-blue-600"
                        title="Resolve"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {resolving === flag.id && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <select value={resolutionType} onChange={e => setResolutionType(e.target.value)}
                      className="w-full text-sm px-3 py-2 border border-gray-200 rounded-xl mb-2 focus:outline-none focus:ring-2 focus:ring-teal-200">
                      <option value="">-- Select outcome --</option>
                      <option value="against_tos">Against TOS (counts as strike)</option>
                      <option value="warning">Warning Issued</option>
                      <option value="no_issue">No Issues Found</option>
                    </select>
                    <textarea value={notes} onChange={e => setNotes(e.target.value)}
                      placeholder="Admin notes (optional)" rows={2}
                      className="w-full text-sm px-3 py-2 border border-gray-200 rounded-xl mb-2 resize-none focus:outline-none focus:ring-2 focus:ring-teal-200" />
                    <button onClick={() => resolveFlag(flag.id)} disabled={!resolutionType}
                      className="px-4 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-40 rounded-xl text-sm font-medium transition">
                      Submit Decision
                    </button>
                  </div>
                )}

                {flagDetailId === flag.id && flagDetail && (
                  <div className="mt-3 pt-3 border-t border-gray-100 space-y-3">
                    {/* Reporter's freeform description */}
                    {flagDetail.flag.description && (
                      <div className="bg-orange-50 border border-orange-200 rounded-xl p-3">
                        <p className="text-xs font-semibold text-orange-700 mb-1">Reporter's Description</p>
                        <p className="text-sm text-gray-800 italic">"{flagDetail.flag.description}"</p>
                      </div>
                    )}

                    {/* Reported user profile card */}
                    <div>
                      <p className="text-xs font-semibold text-gray-600 mb-1.5">
                        {flagDetail.flag.reported_username}'s History
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-gray-50 rounded-xl p-2 text-center">
                          <p className="text-base font-bold text-gray-800">{flagDetail.reported_user_stats.total_calls}</p>
                          <p className="text-[10px] text-gray-500">Total Convos</p>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-2 text-center">
                          <p className="text-base font-bold text-gray-800">
                            {flagDetail.reported_user_stats.avg_rating != null
                              ? flagDetail.reported_user_stats.avg_rating.toFixed(1)
                              : '—'}
                          </p>
                          <p className="text-[10px] text-gray-500">Avg Rating</p>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-2 text-center">
                          <p className={`text-base font-bold ${flagDetail.reported_user_stats.prior_flags > 2 ? 'text-red-600' : 'text-gray-800'}`}>
                            {flagDetail.reported_user_stats.prior_flags}
                          </p>
                          <p className="text-[10px] text-gray-500">Prior Flags</p>
                        </div>
                      </div>
                    </div>

                    {/* Transcript (text chats) or voice note */}
                    {flagDetail.call_type === 'text' ? (
                      <div>
                        <p className="text-xs font-semibold text-gray-600 mb-1.5">
                          Transcript ({flagDetail.transcript.length} messages)
                        </p>
                        {flagDetail.transcript.length === 0
                          ? <p className="text-xs text-gray-400">No messages saved.</p>
                          : (
                            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                              {flagDetail.transcript.map((msg, i) => (
                                <div key={i} className="flex gap-2 text-xs items-start">
                                  <span className="font-semibold text-teal-700 flex-shrink-0 w-20 truncate">{msg.sender_username}:</span>
                                  {msg.image_url
                                    ? <img src={msg.image_url} alt="shared" className="max-h-32 rounded-lg border border-gray-200" />
                                    : <span className="text-gray-700 flex-1">{msg.message_text}</span>
                                  }
                                </div>
                              ))}
                            </div>
                          )
                        }
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400 italic">
                        {flagDetail.call_type === 'voice' ? 'Voice chat — no text transcript available.' : 'Chat type unknown.'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      }

      {total > limit && (
        <div className="flex items-center justify-between mt-4">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-sm disabled:opacity-40 hover:bg-gray-50">Previous</button>
          <span className="text-sm text-gray-500">Page {page} of {Math.ceil(total / limit)}</span>
          <button disabled={page >= Math.ceil(total / limit)} onClick={() => setPage(p => p + 1)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-sm disabled:opacity-40 hover:bg-gray-50">Next</button>
        </div>
      )}
    </div>
  );
}

// ---- Main AdminDashboard component ----
export default function AdminDashboard({ token, onBack }) {
  const [tab, setTab] = useState('conversations');

  const tabs = [
    { id: 'conversations', label: 'Conversations', icon: MessageCircle },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'moderation', label: 'Moderation', icon: Flag }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-xl transition text-gray-500">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-xs text-gray-500">Moderation & Platform Analytics</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id)}
                className={`flex items-center gap-2 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors ${
                  tab === id ? 'border-teal-500 text-teal-700' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}>
                <Icon className="w-4 h-4" />{label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {tab === 'conversations' && <ConversationsTab token={token} />}
        {tab === 'analytics' && <AnalyticsTab token={token} />}
        {tab === 'moderation' && <ModerationTab token={token} />}
      </div>
    </div>
  );
}
