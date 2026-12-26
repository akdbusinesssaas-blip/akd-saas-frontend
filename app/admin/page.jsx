'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function SuperAdminPage() {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const [adminEmail, setAdminEmail] = useState('akdbusinesssaas@gmail.com');
  const [password, setPassword] = useState('');
  const [loginMsg, setLoginMsg] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [selectedClient, setSelectedClient] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [showToken, setShowToken] = useState(false);
  const [savingClient, setSavingClient] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');

  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';

  useEffect(() => {
    fetchAdminData();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.access_token) fetchAdminData();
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
      if (!headers.Authorization) throw new Error('Token missing');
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
    const { error } = await supabase.auth.signInWithPassword({ email: adminEmail.trim(), password });
    if (error) setLoginMsg(`Error: ${error.message}`);
    else { setPassword(''); await fetchAdminData(); }
    setSigningIn(false);
  }

  async function handleMagicLink() {
    setSigningIn(true);
    setLoginMsg('');
    const { error } = await supabase.auth.signInWithOtp({
      email: adminEmail.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/admin` },
    });
    setLoginMsg(error ? `Error: ${error.message}` : 'Admin Login Link आपके ईमेल पर भेज दिया गया है!');
    setSigningIn(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setData(null);
    setErrorMsg('Token missing');
  }

  async function updateClient(clientId, payload) {
    const headers = await getAuthHeader();
    const res = await fetch(`${backendUrl}/api/admin/clients/${clientId}`, {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const j = await res.json();
      throw new Error(j.error || 'Update failed');
    }
    await fetchAdminData();
  }

  function openClientModal(client) {
    setSelectedClient(client);
    setShowToken(false);
    setEditForm({
      company_name: client.company_name || '',
      owner_name: client.owner_name || '',
      phone: client.phone || '',
      website: client.website || '',
      ai_business_context: client.ai_business_context || '',
      plan_tier: client.plan_tier || 'trial',
      is_active: Boolean(client.is_active),
      wa_enabled: Boolean(client.whatsapp?.is_enabled),
      wa_phone_id: client.whatsapp?.phone_number_id || '',
      wa_token: client.whatsapp?.access_token || '',
      wa_template: client.whatsapp?.template_name || 'enquiry_welcome_utility',
    });
  }

  async function handleSaveClientEdit(e) {
    e.preventDefault();
    if (!selectedClient || !editForm) return;
    setSavingClient(true);
    try {
      await updateClient(selectedClient.id, {
        company_name: editForm.company_name,
        owner_name: editForm.owner_name,
        phone: editForm.phone,
        website: editForm.website,
        ai_business_context: editForm.ai_business_context,
        plan_tier: editForm.plan_tier,
        is_active: editForm.is_active,
        whatsapp: {
          is_enabled: editForm.wa_enabled,
          phone_number_id: editForm.wa_phone_id,
          access_token: editForm.wa_token,
          template_name: editForm.wa_template,
        },
      });
      setSelectedClient(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingClient(false);
    }
  }

  function buildWhatsappUrl(client) {
    const digits = String(client.phone || '').replace(/\D/g, '');
    if (!digits) return null;
    const phone = digits.length === 10 ? `91${digits}` : digits;
    const isTrial = (client.plan_tier || 'trial') === 'trial';
    const msg = isTrial
      ? `Namaste ${client.owner_name || client.company_name} ji! Aapka BS Sangnex AI CRM (${client.company_name}) trial active hai. New Year Offer (valid till 15 Jan 2027): Basic ₹799+GST/mo | Pro ₹1,499+GST/mo (11-Language Voice AI ke saath). Demo: https://bssangnex.info/voice/`
      : `Namaste ${client.owner_name || client.company_name} ji! BS Sangnex AI CRM support update — koi webhook ya Voice AI setup help chahiye to reply karein: https://bssangnex.info/voice/`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }

  function downloadCsv(filename, rows) {
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportCompaniesCsv() {
    const header = ['Company Name', 'Owner Name', 'Email', 'Mobile / Phone', 'Website', 'Plan', 'Seats', 'Status', 'Connected APIs', 'AI Context Set', 'WA Enabled', 'Total Leads', 'Replies Sent', 'Joined Date'];
    const rows = (data?.clients || []).map((c) => [
      c.company_name, c.owner_name, c.email, c.phone, c.website,
      (c.plan_tier || 'trial').toUpperCase(), c.max_seats || 1,
      c.is_active ? 'Active' : 'Paused', (c.providers || []).join(' | '),
      c.ai_business_context?.trim() ? 'Yes' : 'No',
      c.whatsapp?.is_enabled ? 'Yes' : 'No',
      c.total_leads, c.sent_replies, new Date(c.created_at).toLocaleDateString('en-IN'),
    ]);
    downloadCsv('bs-sangnex-registered-companies.csv', [header, ...rows]);
  }

  function export12MonthsCsv() {
    const header = ['Month', 'Total Enquiries', 'WhatsApp Replied', 'Failed'];
    const rows = (data?.monthly_stats_12m || []).map((m) => [m.label, m.total_enquiries, m.replied_count, m.failed_count]);
    downloadCsv('bs-sangnex-12-month-enquiry-replied.csv', [header, ...rows]);
  }

  async function handleSyncDrive() {
    setSyncMsg('Syncing to Google Drive...');
    try {
      const headers = await getAuthHeader();
      const res = await fetch(`${backendUrl}/api/admin/sync-drive`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Sync failed');
      setSyncMsg(`Google Drive में ${json.synced} कंपनियाँ सेव हो गईं!`);
    } catch (err) {
      setSyncMsg(`Error: ${err.message}`);
    }
  }

  if (loading) return <div className="p-10 text-center text-gray-500">Loading BS Sangnex Admin Panel...</div>;

  if (errorMsg) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <div className="w-full max-w-md bg-white p-6 rounded-2xl border shadow-sm space-y-4">
          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold text-gray-900">BS Sangnex Super Admin Login</h1>
            <p className="text-xs text-red-600 font-semibold">{errorMsg}</p>
            <p className="text-xs text-gray-500">अपने Admin ईमेल और पासवर्ड से तुरंत लॉगिन करें:</p>
          </div>
          <form onSubmit={handlePasswordLogin} className="space-y-3">
            <input type="email" required value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="akdbusinesssaas@gmail.com" className="w-full p-3 border rounded-xl text-sm" />
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin Password डालें" className="w-full p-3 border rounded-xl text-sm" />
            <button type="submit" disabled={signingIn} className="w-full py-3 bg-gray-900 text-white rounded-xl text-sm font-semibold hover:bg-gray-800 disabled:opacity-50">
              {signingIn ? 'Logging in...' : 'Password से Login करें'}
            </button>
          </form>
          <button type="button" disabled={signingIn} onClick={handleMagicLink} className="w-full py-2 text-xs text-blue-600 font-medium hover:underline disabled:opacity-50">
            या Email Login Link भेजें
          </button>
          {loginMsg && <p className="text-xs text-center text-blue-700 font-medium bg-blue-50 p-3 rounded-lg">{loginMsg}</p>}
        </div>
      </div>
    );
  }

  const allClients = data?.clients || [];
  const last3Months = (data?.monthly_stats_12m || []).slice(-3);
  const needsSetupCount = allClients.filter((c) => !(c.providers || []).length || !c.ai_business_context?.trim()).length;
  const trialCount = allClients.filter((c) => (c.plan_tier || 'trial') === 'trial').length;

  const filteredClients = allClients.filter((c) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q ||
      (c.company_name || '').toLowerCase().includes(q) ||
      (c.owner_name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q);
    const matchesPlan = planFilter === 'all' || c.plan_tier === planFilter;
    const isSetupMissing = !(c.providers || []).length || !c.ai_business_context?.trim();
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && c.is_active) ||
      (statusFilter === 'paused' && !c.is_active) ||
      (statusFilter === 'needs_setup' && isSetupMissing);
    return matchesSearch && matchesPlan && matchesStatus;
  });

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">BS Sangnex Super Admin Console</h1>
          <p className="text-sm text-gray-500">सभी SaaS क्लाइंट्स, प्लान्स, Onboarding और ऑटो-रिप्लाई मॉनिटरिंग</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <a href="/voice/" className="px-3.5 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700">🎤 Voice AI</a>
          <button onClick={fetchAdminData} className="px-4 py-2 bg-gray-900 text-white text-sm rounded-lg hover:bg-gray-800">Refresh Data</button>
          <button onClick={handleLogout} className="px-4 py-2 border text-gray-700 text-sm rounded-lg hover:bg-gray-100">Logout</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 bg-white border rounded-xl">
          <div className="text-xs text-gray-500">Monthly Revenue (MRR)</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">₹{data.stats.mrr.toLocaleString('en-IN')}</div>
        </div>
        <div className="p-4 bg-white border rounded-xl">
          <div className="text-xs text-gray-500">Total / Paid Clients</div>
          <div className="text-2xl font-bold mt-1">{data.stats.totalClients} <span className="text-xs font-normal text-gray-500">({data.stats.activePaid} Paid)</span></div>
        </div>
        <div className="p-4 bg-white border rounded-xl">
          <div className="text-xs text-gray-500">Total Leads Captured</div>
          <div className="text-2xl font-bold mt-1">{data.stats.totalLeads.toLocaleString('en-IN')}</div>
        </div>
        <div className="p-4 bg-white border rounded-xl">
          <div className="text-xs text-gray-500">WhatsApp Replies Sent</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{data.stats.totalRepliesSent.toLocaleString('en-IN')}</div>
        </div>
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl col-span-2 lg:col-span-1">
          <div className="text-xs text-amber-800 font-medium">Needs Setup / Trial</div>
          <div className="text-2xl font-bold text-amber-900 mt-1">{needsSetupCount} <span className="text-xs font-normal">({trialCount} Trial)</span></div>
        </div>
      </div>

      <div className="bg-white border rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-gray-800">पिछले 3 महीनों की Enquiry व Replied रिपोर्ट</h2>
          <div className="flex flex-wrap gap-2">
            <button onClick={exportCompaniesCsv} className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700">Export Companies CSV</button>
            <button onClick={export12MonthsCsv} className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700">Export 12-Month Enquiry CSV</button>
            <button onClick={handleSyncDrive} className="px-3 py-1.5 bg-amber-600 text-white text-xs font-semibold rounded-lg hover:bg-amber-700">Sync to Google Drive</button>
          </div>
        </div>
        {syncMsg && <p className="text-xs font-medium text-blue-700">{syncMsg}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {last3Months.map((m) => (
            <div key={m.key} className="p-3 bg-gray-50 border rounded-lg">
              <div className="text-xs font-semibold text-gray-500">{m.label}</div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-lg font-bold text-gray-900">{m.total_enquiries} Enquiries</span>
                <span className="text-sm font-semibold text-emerald-600">{m.replied_count} Replied</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input type="text" placeholder="कंपनी, नाम, ईमेल या मोबाइल से खोजें..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 p-2.5 border rounded-lg text-sm bg-white" />
        <select value={planFilter} onChange={(e) => setPlanFilter(e.target.value)} className="p-2.5 border rounded-lg text-sm bg-white">
          <option value="all">All Plans</option>
          <option value="pro">Pro (₹1,499+GST)</option>
          <option value="basic">Basic (₹799+GST)</option>
          <option value="trial">Trial (₹0)</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="p-2.5 border rounded-lg text-sm bg-white">
          <option value="all">All Status</option>
          <option value="active">Active Only</option>
          <option value="paused">Paused Only</option>
          <option value="needs_setup">Needs Setup</option>
        </select>
      </div>

      <div className="overflow-x-auto bg-white border rounded-xl">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 text-gray-600 border-b">
            <tr>
              <th className="p-3">Company (Click to Edit)</th>
              <th className="p-3">Setup &amp; APIs</th>
              <th className="p-3">Leads / Sent</th>
              <th className="p-3">Plan (Seats)</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filteredClients.map((c) => {
              const waUrl = buildWhatsappUrl(c);
              const hasApi = (c.providers || []).length > 0;
              const hasAi = Boolean(c.ai_business_context?.trim());
              const hasWa = Boolean(c.whatsapp?.is_enabled);
              return (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="p-3">
                    <button type="button" onClick={() => openClientModal(c)} className="text-left group">
                      <div className="font-semibold text-blue-600 group-hover:underline">{c.company_name}</div>
                      <div className="text-xs text-gray-400">{c.email || 'No email'} • {c.phone || 'No phone'}</div>
                      <div className="text-[11px] text-gray-400">Joined {new Date(c.created_at).toLocaleDateString('en-IN')}</div>
                    </button>
                  </td>
                  <td className="p-3 space-y-1.5">
                    <div className="flex gap-1 flex-wrap">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${hasApi ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>API</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${hasAi ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>AI</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${hasWa ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>WA</span>
                    </div>
                    <div className="flex gap-1 flex-wrap">
                      {(c.providers || []).map((p) => (
                        <span key={p} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[11px] uppercase">{p}</span>
                      ))}
                    </div>
                  </td>
                  <td className="p-3 font-medium">
                    {c.total_leads} / <span className="text-emerald-600">{c.sent_replies}</span>
                  </td>
                  <td className="p-3">
                    <select value={c.plan_tier} onChange={(e) => updateClient(c.id, { plan_tier: e.target.value })} className="p-1.5 border rounded text-xs bg-white font-medium">
                      <option value="trial">Trial (1)</option>
                      <option value="basic">Basic (1)</option>
                      <option value="pro">Pro (5)</option>
                    </select>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button onClick={() => updateClient(c.id, { is_active: !c.is_active })} className={`px-2.5 py-1 rounded-full text-xs font-semibold ${c.is_active ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-red-100 text-red-800 hover:bg-red-200'}`}>
                        {c.is_active ? 'Active' : 'Paused'}
                      </button>
                      {waUrl && (
                        <a href={waUrl} target="_blank" rel="noopener noreferrer" className="px-2.5 py-1 rounded-full bg-green-600 text-white text-xs font-semibold hover:bg-green-700">
                          WA
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedClient && editForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b pb-3 gap-2">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{selectedClient.company_name}</h2>
                <p className="text-xs text-gray-500">{selectedClient.email}</p>
              </div>
              <div className="flex items-center gap-2">
                {buildWhatsappUrl(selectedClient) && (
                  <a href={buildWhatsappUrl(selectedClient)} target="_blank" rel="noopener noreferrer" className="px-3 py-1 text-xs font-semibold bg-green-600 text-white rounded-lg">
                    WhatsApp Offer
                  </a>
                )}
                <button type="button" onClick={() => setSelectedClient(null)} className="px-3 py-1 text-sm bg-gray-100 rounded-lg">Close</button>
              </div>
            </div>

            <form onSubmit={handleSaveClientEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Company Name</label>
                  <input type="text" required value={editForm.company_name} onChange={(e) => setEditForm({ ...editForm, company_name: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Owner Name</label>
                  <input type="text" value={editForm.owner_name} onChange={(e) => setEditForm({ ...editForm, owner_name: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Mobile / Phone</label>
                  <input type="text" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Website</label>
                  <input type="text" value={editForm.website} onChange={(e) => setEditForm({ ...editForm, website: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">AI Product Info</label>
                <textarea rows={3} value={editForm.ai_business_context} onChange={(e) => setEditForm({ ...editForm, ai_business_context: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm" />
              </div>

              <div className="p-3 bg-blue-50/60 border rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-800">WhatsApp Permanent Token &amp; API</span>
                  <label className="flex items-center gap-1.5 text-xs font-medium">
                    <input type="checkbox" checked={editForm.wa_enabled} onChange={(e) => setEditForm({ ...editForm, wa_enabled: e.target.checked })} />
                    Auto-Reply Enabled
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input type="text" placeholder="Phone Number ID" value={editForm.wa_phone_id} onChange={(e) => setEditForm({ ...editForm, wa_phone_id: e.target.value })} className="p-2 border rounded-lg text-xs bg-white" />
                  <input type="text" placeholder="Template Name" value={editForm.wa_template} onChange={(e) => setEditForm({ ...editForm, wa_template: e.target.value })} className="p-2 border rounded-lg text-xs bg-white" />
                </div>
                <div className="flex gap-2">
                  <input type={showToken ? 'text' : 'password'} placeholder="Permanent Access Token" value={editForm.wa_token} onChange={(e) => setEditForm({ ...editForm, wa_token: e.target.value })} className="flex-1 p-2 border rounded-lg text-xs bg-white" />
                  <button type="button" onClick={() => setShowToken(!showToken)} className="px-3 py-1.5 border bg-white rounded-lg text-xs">{showToken ? 'Hide' : 'Show'}</button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-3">
                  <select value={editForm.plan_tier} onChange={(e) => setEditForm({ ...editForm, plan_tier: e.target.value })} className="p-2 border rounded-lg text-xs font-medium">
                    <option value="trial">Trial (1)</option>
                    <option value="basic">Basic (1)</option>
                    <option value="pro">Pro (5)</option>
                  </select>
                  <label className="flex items-center gap-1.5 text-xs font-medium">
                    <input type="checkbox" checked={editForm.is_active} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} />
                    Active
                  </label>
                </div>
                <button type="submit" disabled={savingClient} className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50">
                  {savingClient ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>

            <div className="border-t pt-3 space-y-2">
              <h3 className="text-xs font-bold text-gray-700">हाल की Enquiries ({selectedClient.recent_leads?.length || 0})</h3>
              <div className="max-h-40 overflow-y-auto space-y-1.5">
                {(selectedClient.recent_leads || []).length === 0 ? (
                  <p className="text-xs text-gray-400">कोई Enquiry नहीं मिली।</p>
                ) : (
                  selectedClient.recent_leads.map((l) => (
                    <div key={l.id} className="p-2 bg-gray-50 rounded-lg text-xs flex justify-between gap-2">
                      <div><span className="font-semibold">{l.buyer_name || 'Buyer'}</span> ({l.buyer_phone}) — {l.product_name}</div>
                      <span className={l.reply_status === 'sent' ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}>{l.reply_status}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
