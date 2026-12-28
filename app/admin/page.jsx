'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

function fmtDate(d) {
  if (!d) return '-';
  try {
    return new Date(d).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (_) {
    return String(d).slice(0, 16);
  }
}

function cleanWaPhone(p) {
  const digits = String(p || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `91${digits}` : digits;
}

export default function AdminDashboardPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('abandoned'); // 'abandoned' | 'trials' | 'sellers' | 'calls'
  const [data, setData] = useState({
    clients: [],
    signup_leads: [],
    voice_sellers: [],
    voice_call_logs: [],
  });

  async function loadOverview() {
    setLoading(true);
    setErrorMsg('');
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) {
      setUser(null);
      setLoading(false);
      return;
    }
    setUser(authUser);

    const { data: res, error } = await supabase.rpc('admin_dashboard_overview');
    if (error) {
      setErrorMsg(error.message || 'Admin access denied or RPC not installed.');
      setLoading(false);
      return;
    }
    setData({
      clients: Array.isArray(res?.clients) ? res.clients : [],
      signup_leads: Array.isArray(res?.signup_leads) ? res.signup_leads : [],
      voice_sellers: Array.isArray(res?.voice_sellers) ? res.voice_sellers : [],
      voice_call_logs: Array.isArray(res?.voice_call_logs) ? res.voice_call_logs : [],
    });
    setLoading(false);
  }

  useEffect(() => {
    loadOverview();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-sm text-slate-500">
        Loading Admin Panel...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border rounded-2xl p-6 max-w-sm w-full text-center space-y-3 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">Admin Sign In Required</h1>
          <p className="text-xs text-slate-500">Please log in with your authorized admin account.</p>
          <Link href="/login" className="inline-block w-full py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-red-200 rounded-2xl p-6 max-w-md w-full space-y-3 shadow-sm">
          <h1 className="text-lg font-bold text-red-700">Admin Access Restricted</h1>
          <p className="text-xs text-slate-600">Signed in as: <strong>{user.email}</strong></p>
          <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-100">{errorMsg}</p>
          <div className="flex gap-2">
            <button type="button" onClick={loadOverview} className="flex-1 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold">
              Retry
            </button>
            <Link href="/dashboard" className="flex-1 py-2 text-center bg-slate-100 text-slate-800 rounded-xl text-xs font-semibold">
              Back to CRM
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const nowMs = Date.now();
  const voiceByClient = Object.fromEntries(
    data.voice_sellers.filter((v) => v.client_id).map((v) => [v.client_id, v])
  );

  const enrichedClients = data.clients.map((c) => {
    const daysLeft = c.created_at
      ? Math.max(0, 7 - Math.floor((nowMs - new Date(c.created_at).getTime()) / 86400000))
      : 7;
    return {
      ...c,
      daysLeft,
      voice: voiceByClient[c.id] || null,
    };
  });

  const expiringTrials = enrichedClients.filter(
    (c) => (c.plan_tier === 'trial' || !c.plan_tier) && c.daysLeft <= 2
  );
  const abandonedLeads = data.signup_leads;

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-5">
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Header */}
        <div className="bg-white border rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900">BS Sangnex AI CRM — Admin Control</h1>
            <p className="text-xs text-slate-500">Logged in as {user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadOverview}
              className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold"
            >
              Refresh
            </button>
            <Link href="/dashboard" className="px-3 py-1.5 bg-slate-100 text-slate-800 rounded-lg text-xs font-semibold">
              Dashboard
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('abandoned')}
            className={`text-left p-4 rounded-2xl border bg-white shadow-sm ${activeTab === 'abandoned' ? 'border-amber-500 ring-1 ring-amber-300' : 'border-slate-200'}`}
          >
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Abandoned Signups</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{abandonedLeads.length}</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('trials')}
            className={`text-left p-4 rounded-2xl border bg-white shadow-sm ${activeTab === 'trials' ? 'border-red-500 ring-1 ring-red-300' : 'border-slate-200'}`}
          >
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Trials Expiring</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{expiringTrials.length}</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sellers')}
            className={`text-left p-4 rounded-2xl border bg-white shadow-sm ${activeTab === 'sellers' ? 'border-blue-500 ring-1 ring-blue-300' : 'border-slate-200'}`}
          >
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Sellers</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{enrichedClients.length}</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('calls')}
            className={`text-left p-4 rounded-2xl border bg-white shadow-sm ${activeTab === 'calls' ? 'border-emerald-500 ring-1 ring-emerald-300' : 'border-slate-200'}`}
          >
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Voice AI Calls</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{data.voice_call_logs.length}</p>
          </button>
        </div>

        {/* Tabs Content */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm overflow-x-auto">
          {activeTab === 'abandoned' && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Abandoned / Partial Registrations ({abandonedLeads.length})</h2>
              {abandonedLeads.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No partial signups captured yet.</p>
              ) : (
                <div className="space-y-2">
                  {abandonedLeads.map((row) => {
                    const wa = cleanWaPhone(row.phone);
                    const waMsg = encodeURIComponent(
                      `Namaste${row.full_name ? ` ${row.full_name}` : ''}! You started registering ${row.company_name || 'your business'} on BS Sangnex AI CRM. Do you need any help finishing setup?`
                    );
                    return (
                      <div key={row.id} className="p-3 border rounded-xl flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
                        <div className="space-y-0.5 text-xs">
                          <p className="font-bold text-slate-900">
                            {row.company_name || 'Unnamed Company'}{' '}
                            <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 uppercase">
                              {row.status}
                            </span>
                          </p>
                          <p className="text-slate-600">
                            {row.full_name || '-'} · {row.phone || 'No phone'} · {row.email || 'No email'}
                          </p>
                          <p className="text-[11px] text-slate-400">Updated: {fmtDate(row.updated_at)}</p>
                        </div>
                        <div className="flex gap-2">
                          {wa && (
                            <>
                              <a href={`https://wa.me/${wa}?text=${waMsg}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg">
                                WhatsApp
                              </a>
                              <a href={`tel:${row.phone}`} className="px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg">
                                Call
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'trials' && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Trials Expiring Soon (≤ 2 Days Left)</h2>
              {expiringTrials.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No trials expiring in the next 2 days.</p>
              ) : (
                <div className="space-y-2">
                  {expiringTrials.map((c) => {
                    const phone = c.supplier_details?.phone || c.voice?.mobile || '';
                    const wa = cleanWaPhone(phone);
                    const waMsg = encodeURIComponent(
                      `Namaste! Your BS Sangnex AI CRM free trial for ${c.company_name || 'your company'} has ${c.daysLeft} day(s) left. Upgrade now under our New Year Offer to keep your Voice AI & Auto-Reply active!`
                    );
                    return (
                      <div key={c.id} className="p-3 border border-red-200 rounded-xl flex flex-wrap items-center justify-between gap-3 bg-red-50/40">
                        <div className="space-y-0.5 text-xs">
                          <p className="font-bold text-slate-900">
                            {c.company_name || 'Unnamed'}{' '}
                            <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
                              {c.daysLeft === 0 ? 'EXPIRED' : `${c.daysLeft}d left`}
                            </span>
                          </p>
                          <p className="text-slate-600">{phone || 'No phone'} · {c.supplier_details?.email || '-'}</p>
                        </div>
                        {wa && (
                          <div className="flex gap-2">
                            <a href={`https://wa.me/${wa}?text=${waMsg}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg">
                              WhatsApp
                            </a>
                            <a href={`tel:${phone}`} className="px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg">
                              Call
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'sellers' && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900">All Sellers ({enrichedClients.length})</h2>
              <div className="space-y-2">
                {enrichedClients.map((c) => (
                  <div key={c.id} className="p-3 border rounded-xl flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5 text-xs">
                      <p className="font-bold text-slate-900">
                        {c.company_name || 'Unnamed'}{' '}
                        <span className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${c.plan_tier === 'pro' ? 'bg-emerald-100 text-emerald-800' : c.plan_tier === 'basic' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}`}>
                          {c.plan_tier || 'trial'}
                        </span>
                      </p>
                      <p className="text-slate-600">
                        Joined: {fmtDate(c.created_at)}
                        {c.plan_tier === 'trial' || !c.plan_tier ? ` · ${c.daysLeft}d left` : ''}
                        {c.voice?.plivo_number ? ` · Plivo: ${c.voice.plivo_number}` : ''}
                      </p>
                    </div>
                    {c.voice?.id && (
                      <a
                        href={`https://bssangnex.info/voice/?seller=${encodeURIComponent(c.voice.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-purple-700 text-white text-xs font-semibold rounded-lg"
                      >
                        Open Voice AI ↗
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'calls' && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Recent Voice AI Calls ({data.voice_call_logs.length})</h2>
              {data.voice_call_logs.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No Voice AI calls logged yet.</p>
              ) : (
                <div className="space-y-2">
                  {data.voice_call_logs.map((call) => (
                    <div key={call.id} className="p-3 border rounded-xl space-y-1 text-xs bg-slate-50/50">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-slate-900">
                          {call.caller_name || 'Caller'} ({call.caller_phone || '-'})
                          <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-800 uppercase">
                            {call.channel || 'web_ai'} · {call.duration_sec || 0}s
                          </span>
                        </p>
                        <span className="text-[11px] text-slate-400">{fmtDate(call.created_at)}</span>
                      </div>
                      <p className="text-slate-700">Seller: <strong>{call.seller_id}</strong></p>
                      <p className="text-slate-800">{call.summary || '-'}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
