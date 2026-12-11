'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import UpgradeButton from '@/components/UpgradeButton';

export default function ClientDashboard() {
  const [user, setUser] = useState(null);
  const [client, setClient] = useState(null);
  const [activeTab, setActiveTab] = useState('leads');
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const [companyName, setCompanyName] = useState('');
  const [aiContext, setAiContext] = useState('');
  const [imWebhookUrl, setImWebhookUrl] = useState('');

  const [tiCreds, setTiCreds] = useState({
    api_url: '',
    user_id: '',
    profile_id: '',
    api_key: '',
    is_enabled: false
  });

  const [waCreds, setWaCreds] = useState({
    phone_number_id: '',
    access_token: '',
    template_name: 'enquiry_welcome_utility',
    is_enabled: false
  });

  useEffect(() => {
    initDashboard();
  }, []);

  async function initDashboard() {
    setLoading(true);
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) {
      setLoading(false);
      return;
    }
    setUser(authUser);

    if (authUser.email) {
      await supabase
        .from('team_members')
        .update({ user_id: authUser.id })
        .eq('member_email', authUser.email)
        .is('user_id', null);
    }

    let { data: clientRow } = await supabase
      .from('clients')
      .select('*')
      .eq('owner_id', authUser.id)
      .single();

    if (!clientRow) {
      const { data: newClient } = await supabase
        .from('clients')
        .insert({ owner_id: authUser.id, company_name: 'My B2B Company' })
        .select()
        .single();
      clientRow = newClient;

      if (clientRow) {
        await supabase.from('integrations').insert({
          client_id: clientRow.id,
          provider: 'indiamart',
          is_enabled: true
        });
      }
    }

    if (clientRow) {
      if (clientRow.plan_tier === 'basic' || clientRow.plan_tier === 'trial') {
        await supabase.auth.signOut({ scope: 'others' });
      }
      setClient(clientRow);
      setCompanyName(clientRow.company_name || '');
      setAiContext(clientRow.ai_business_context || '');
      await Promise.all([loadIntegrations(clientRow.id), loadLeads(clientRow.id)]);
    }
    setLoading(false);
  }

  async function loadIntegrations(clientId) {
    const { data: rows } = await supabase
      .from('integrations')
      .select('*')
      .eq('client_id', clientId);

    if (!rows) return;
    const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';

    rows.forEach((row) => {
      if (row.provider === 'indiamart') {
        setImWebhookUrl(`${baseUrl}/api/webhooks/indiamart/${row.webhook_token}`);
      } else if (row.provider === 'tradeindia') {
        setTiCreds({
          api_url: row.credentials?.api_url || '',
          user_id: row.credentials?.user_id || '',
          profile_id: row.credentials?.profile_id || '',
          api_key: row.credentials?.api_key || '',
          is_enabled: row.is_enabled
        });
      } else if (row.provider === 'whatsapp') {
        setWaCreds({
          phone_number_id: row.credentials?.phone_number_id || '',
          access_token: row.credentials?.access_token || '',
          template_name: row.credentials?.template_name || 'enquiry_welcome_utility',
          is_enabled: row.is_enabled
        });
      }
    });
  }

  async function loadLeads(clientId) {
    const { data } = await supabase
      .from('leads')
      .select('*')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false })
      .limit(50);
    setLeads(data || []);
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    if (!client) return;
    setSaving(true);
    setStatusMsg('');

    try {
      await supabase
        .from('clients')
        .update({ company_name: companyName, ai_business_context: aiContext })
        .eq('id', client.id);

      await supabase.from('integrations').upsert(
        {
          client_id: client.id,
          provider: 'tradeindia',
          is_enabled: tiCreds.is_enabled,
          credentials: {
            api_url: tiCreds.api_url,
            user_id: tiCreds.user_id,
            profile_id: tiCreds.profile_id,
            api_key: tiCreds.api_key
          }
        },
        { onConflict: 'client_id,provider' }
      );

      await supabase.from('integrations').upsert(
        {
          client_id: client.id,
          provider: 'whatsapp',
          is_enabled: waCreds.is_enabled,
          credentials: {
            phone_number_id: waCreds.phone_number_id,
            access_token: waCreds.access_token,
            template_name: waCreds.template_name
          }
        },
        { onConflict: 'client_id,provider' }
      );

      setStatusMsg('Settings सफलतापूर्वक सेव हो गईं!');
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-8 text-center text-gray-500">Loading AKD Dashboard...</div>;
  if (!user) {
    return (
      <div className="p-8 text-center space-y-3">
        <p className="text-gray-700">कृपया पहले लॉगिन करें।</p>
        <Link href="/login" className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">
          Login Page पर जाएं
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            <span className="text-blue-600">AKD</span> — {companyName || 'Dashboard'}
          </h1>
          <p className="text-sm text-gray-500">
            Plan: {client?.plan_tier?.toUpperCase()} ({client?.max_seats || 1} Seat)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {client?.plan_tier === 'trial' && (
            <UpgradeButton client={client} userEmail={user.email} planTier="basic" onUpgraded={initDashboard} />
          )}
          {client?.plan_tier !== 'pro' && (
            <UpgradeButton client={client} userEmail={user.email} planTier="pro" onUpgraded={initDashboard} />
          )}
          <button
            onClick={() => setActiveTab('leads')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              activeTab === 'leads' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Leads ({leads.length})
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              activeTab === 'settings' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            API & AI Settings
          </button>
        </div>
      </div>

      {activeTab === 'leads' ? (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">हाल की Enquiries</h2>
            <button onClick={() => loadLeads(client.id)} className="text-sm text-blue-600 hover:underline">
              Refresh Leads
            </button>
          </div>

          <div className="overflow-x-auto bg-white border rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 border-b">
                <tr>
                  <th className="p-3">Buyer</th>
                  <th className="p-3">Product</th>
                  <th className="p-3">Source</th>
                  <th className="p-3">Auto-Reply</th>
                  <th className="p-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {leads.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-gray-500">
                      अभी कोई enquiry नहीं आई है।
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-gray-50">
                      <td className="p-3">
                        <div className="font-medium">{lead.buyer_name || 'Buyer'}</div>
                        <div className="text-xs text-gray-500">{lead.buyer_phone || lead.buyer_email}</div>
                      </td>
                      <td className="p-3">{lead.product_name || '-'}</td>
                      <td className="p-3 uppercase text-xs font-semibold">{lead.source}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            lead.reply_status === 'sent'
                              ? 'bg-green-100 text-green-800'
                              : lead.reply_status === 'failed'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {lead.reply_status}
                        </span>
                      </td>
                      <td className="p-3 text-xs text-gray-500">
                        {new Date(lead.created_at).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="p-4 border rounded-xl bg-blue-50/50 space-y-2">
            <h3 className="font-semibold">1. IndiaMART Push API Webhook URL</h3>
            <p className="text-xs text-gray-600">
              इस URL को कॉपी करके अपने IndiaMART Seller Panel (Lead Manager → Push API) में पेस्ट करें:
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={imWebhookUrl}
                className="w-full p-2 text-xs bg-white border rounded-lg font-mono"
              />
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(imWebhookUrl)}
                className="px-3 py-2 bg-gray-800 text-white text-xs rounded-lg shrink-0"
              >
                Copy
              </button>
            </div>
          </div>

          <div className="p-4 bg-white border rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">2. TradeIndia Inquiry API</h3>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={tiCreds.is_enabled}
                  onChange={(e) => setTiCreds({ ...tiCreds, is_enabled: e.target.checked })}
                />
                Enable Sync
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="TradeIndia API URL"
                value={tiCreds.api_url}
                onChange={(e) => setTiCreds({ ...tiCreds, api_url: e.target.value })}
                className="p-2 border rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="User ID"
                value={tiCreds.user_id}
                onChange={(e) => setTiCreds({ ...tiCreds, user_id: e.target.value })}
                className="p-2 border rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Profile ID"
                value={tiCreds.profile_id}
                onChange={(e) => setTiCreds({ ...tiCreds, profile_id: e.target.value })}
                className="p-2 border rounded-lg text-sm"
              />
              <input
                type="password"
                placeholder="API Key"
                value={tiCreds.api_key}
                onChange={(e) => setTiCreds({ ...tiCreds, api_key: e.target.value })}
                className="p-2 border rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="p-4 bg-white border rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">3. Meta WhatsApp Cloud API</h3>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={waCreds.is_enabled}
                  onChange={(e) => setWaCreds({ ...waCreds, is_enabled: e.target.checked })}
                />
                Enable Auto-Reply
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Phone Number ID"
                value={waCreds.phone_number_id}
                onChange={(e) => setWaCreds({ ...waCreds, phone_number_id: e.target.value })}
                className="p-2 border rounded-lg text-sm"
              />
              <input
                type="password"
                placeholder="Permanent Access Token"
                value={waCreds.access_token}
                onChange={(e) => setWaCreds({ ...waCreds, access_token: e.target.value })}
                className="p-2 border rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Approved Template Name"
                value={waCreds.template_name}
                onChange={(e) => setWaCreds({ ...waCreds, template_name: e.target.value })}
                className="p-2 border rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="p-4 bg-white border rounded-xl space-y-3">
            <h3 className="font-semibold">4. कंपनी व AI प्रोडक्ट जानकारी</h3>
            <input
              type="text"
              placeholder="Company Name"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full p-2 border rounded-lg text-sm"
            />
            <textarea
              rows={4}
              placeholder="यहाँ अपने प्रोडक्ट्स, शुरुआती कीमत (MOQ), डिलीवरी शहर और GST की जानकारी लिखें..."
              value={aiContext}
              onChange={(e) => setAiContext(e.target.value)}
              className="w-full p-2 border rounded-lg text-sm"
            />
          </div>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save All Settings'}
            </button>
            {statusMsg && <span className="text-sm text-green-700 font-medium">{statusMsg}</span>}
          </div>
        </form>
      )}
    </div>
  );
}
