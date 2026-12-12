'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function SuperAdminPage() {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const [adminEmail, setAdminEmail] = useState('akdbusinesssaas@gmail.com');
  const [password, setPassword] = useState('');
  const [loginMsg, setLoginMsg] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';

  useEffect(() => {
    fetchAdminData();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.access_token) {
        fetchAdminData();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function getAuthHeader() {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
  }

  async function fetchAdminData() {
    setLoading(true);
    setErrorMsg('');
    try {
      const headers = await getAuthHeader();
      if (!headers.Authorization) {
        throw new Error('Token missing');
      }
      const res = await fetch(`${backendUrl}/api/admin/overview`, { headers });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Access denied');
      setData(json);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordLogin(e) {
    e.preventDefault();
    setSigningIn(true);
    setLoginMsg('');
    const { error } = await supabase.auth.signInWithPassword({
      email: adminEmail.trim(),
      password,
    });
    if (error) {
      setLoginMsg(`Error: ${error.message}`);
    } else {
      setPassword('');
      await fetchAdminData();
    }
    setSigningIn(false);
  }

  async function handleMagicLink() {
    setSigningIn(true);
    setLoginMsg('');
    const { error } = await supabase.auth.signInWithOtp({
      email: adminEmail.trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}/admin`,
      },
    });
    if (error) {
      setLoginMsg(`Error: ${error.message}`);
    } else {
      setLoginMsg('Admin Login Link आपके ईमेल पर भेज दिया गया है!');
    }
    setSigningIn(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setData(null);
    setErrorMsg('Token missing');
  }

  async function updateClient(clientId, payload) {
    const headers = await getAuthHeader();
    await fetch(`${backendUrl}/api/admin/clients/${clientId}`, {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    fetchAdminData();
  }

  if (loading) return <div className="p-10 text-center text-gray-500">Loading AKD Admin Panel...</div>;

  if (errorMsg) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <div className="w-full max-w-md bg-white p-6 rounded-2xl border shadow-sm space-y-4">
          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold text-gray-900">AKD Super Admin Login</h1>
            <p className="text-xs text-red-600 font-semibold">{errorMsg}</p>
            <p className="text-xs text-gray-500">
              अपने Admin ईमेल और पासवर्ड से तुरंत लॉगिन करें:
            </p>
          </div>

          <form onSubmit={handlePasswordLogin} className="space-y-3">
            <input
              type="email"
              required
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              placeholder="akdbusinesssaas@gmail.com"
              className="w-full p-3 border rounded-xl text-sm"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin Password डालें"
              className="w-full p-3 border rounded-xl text-sm"
            />
            <button
              type="submit"
              disabled={signingIn}
              className="w-full py-3 bg-gray-900 text-white rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-50"
            >
              {signingIn ? 'Logging in...' : 'Password से Login करें'}
            </button>
          </form>

          <button
            type="button"
            disabled={signingIn}
            onClick={handleMagicLink}
            className="w-full py-2 text-xs text-blue-600 font-medium hover:underline disabled:opacity-50"
          >
            या Email Login Link भेजें
          </button>

          {loginMsg && (
            <p className="text-xs text-center text-blue-700 font-medium bg-blue-50 p-3 rounded-lg">
              {loginMsg}
            </p>
          )}
        </div>
      </div>
    );
  }

  const filteredClients = (data?.clients || []).filter((c) => {
    const matchesSearch = c.company_name.toLowerCase().includes(search.toLowerCase());
    const matchesPlan = planFilter === 'all' || c.plan_tier === planFilter;
    return matchesSearch && matchesPlan;
  });

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AKD Super Admin Console</h1>
          <p className="text-sm text-gray-500">सभी SaaS क्लाइंट्स, प्लान्स और ऑटो-रिप्लाई मॉनिटरिंग</p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            onClick={fetchAdminData}
            className="px-4 py-2 bg-gray-900 text-white text-sm rounded-lg hover:bg-gray-800"
          >
            Refresh Data
          </button>
          <button
            onClick={handleLogout}
            className="px-4 py-2 border text-gray-700 text-sm rounded-lg hover:bg-gray-100"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white border rounded-xl">
          <div className="text-xs text-gray-500">Monthly Revenue (MRR)</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            ₹{data.stats.mrr.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="p-4 bg-white border rounded-xl">
          <div className="text-xs text-gray-500">Total / Paid Clients</div>
          <div className="text-2xl font-bold mt-1">
            {data.stats.totalClients} <span className="text-sm font-normal text-gray-500">({data.stats.activePaid} Paid)</span>
          </div>
        </div>
        <div className="p-4 bg-white border rounded-xl">
          <div className="text-xs text-gray-500">Total Leads Captured</div>
          <div className="text-2xl font-bold mt-1">{data.stats.totalLeads.toLocaleString('en-IN')}</div>
        </div>
        <div className="p-4 bg-white border rounded-xl">
          <div className="text-xs text-gray-500">WhatsApp Replies Sent</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">
            {data.stats.totalRepliesSent.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="कंपनी के नाम से खोजें..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 p-2.5 border rounded-lg text-sm bg-white"
        />
        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className="p-2.5 border rounded-lg text-sm bg-white"
        >
          <option value="all">All Plans</option>
          <option value="pro">Pro (₹1,499)</option>
          <option value="basic">Basic (₹799)</option>
          <option value="trial">Trial</option>
        </select>
      </div>

      <div className="overflow-x-auto bg-white border rounded-xl">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 text-gray-600 border-b">
            <tr>
              <th className="p-3">Company</th>
              <th className="p-3">Connected APIs</th>
              <th className="p-3">Leads / Sent</th>
              <th className="p-3">Plan (Seats)</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filteredClients.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="p-3">
                  <div className="font-semibold text-gray-900">{c.company_name}</div>
                  <div className="text-xs text-gray-400">
                    Joined {new Date(c.created_at).toLocaleDateString('en-IN')}
                  </div>
                </td>
                <td className="p-3">
                  <div className="flex gap-1 flex-wrap">
                    {c.providers.length === 0 ? (
                      <span className="text-xs text-gray-400">None</span>
                    ) : (
                      c.providers.map((p) => (
                        <span key={p} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs uppercase">
                          {p}
                        </span>
                      ))
                    )}
                  </div>
                </td>
                <td className="p-3 font-medium">
                  {c.total_leads} / <span className="text-emerald-600">{c.sent_replies}</span>
                </td>
                <td className="p-3">
                  <select
                    value={c.plan_tier}
                    onChange={(e) => updateClient(c.id, { plan_tier: e.target.value })}
                    className="p-1.5 border rounded text-xs bg-white font-medium"
                  >
                    <option value="trial">Trial (1)</option>
                    <option value="basic">Basic (1)</option>
                    <option value="pro">Pro (5)</option>
                  </select>
                </td>
                <td className="p-3">
                  <button
                    onClick={() => updateClient(c.id, { is_active: !c.is_active })}
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      c.is_active
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        : 'bg-red-100 text-red-800 hover:bg-red-200'
                    }`}
                  >
                    {c.is_active ? 'Active' : 'Paused'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
