'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import UpgradeButton from '@/components/UpgradeButton';

const UNIT_OPTIONS = [
  'kg',
  'gm',
  'mtr',
  'pcs',
  'box',
  'ton',
  'ltr',
  'ft',
  'roll',
  'set',
  'pkt'
];

export default function ClientDashboard() {
  const [user, setUser] = useState(null);
  const [client, setClient] = useState(null);
  const [activeTab, setActiveTab] = useState('leads');
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [showPlansModal, setShowPlansModal] = useState(false);

  const [companyName, setCompanyName] = useState('');
  const [aiContext, setAiContext] = useState('');
  const [imWebhookUrl, setImWebhookUrl] = useState('');
  const [bsWebhookToken, setBsWebhookToken] = useState('');
  const [bsWebhookUrl, setBsWebhookUrl] = useState('');

  const [catalog, setCatalog] = useState([]);
  const [newItem, setNewItem] = useState({
    product_name: '',
    specifications_text: '',
    price: '',
    gst_rate: '',
    unit: 'kg'
  });
  const [savingCatalog, setSavingCatalog] = useState(false);
  const [catalogMsg, setCatalogMsg] = useState('');

  const [supplierDetails, setSupplierDetails] = useState({
    contact_person: '',
    gst: '',
    phone: '',
    email: '',
    address: ''
  });
  const [savingSupplier, setSavingSupplier] = useState(false);
  const [supplierMsg, setSupplierMsg] = useState('');

  const [selectedMap, setSelectedMap] = useState({});
  const [quoteBuyerCompany, setQuoteBuyerCompany] = useState('');
  const [quoteBuyerName, setQuoteBuyerName] = useState('');
  const [quoteBuyerGst, setQuoteBuyerGst] = useState('');
  const [quoteBuyerPhone, setQuoteBuyerPhone] = useState('');
  const [quoteBuyerEmail, setQuoteBuyerEmail] = useState('');
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteActionMsg, setQuoteActionMsg] = useState('');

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

  const backendUrl =
    process.env.NEXT_PUBLIC_BACKEND_URL || 'https://akd-saas-backend.onrender.com';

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
      const defaultCompany = authUser.user_metadata?.company_name || 'My B2B Company';
      const { data: newClient } = await supabase
        .from('clients')
        .insert({ owner_id: authUser.id, company_name: defaultCompany })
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
      setCatalog(Array.isArray(clientRow.quotation_catalog) ? clientRow.quotation_catalog : []);
      const savedSup = clientRow.supplier_details || {};
      setSupplierDetails({
        contact_person: savedSup.contact_person || authUser.user_metadata?.full_name || '',
        gst: savedSup.gst || '',
        phone: savedSup.phone || authUser.user_metadata?.phone || '',
        email: savedSup.email || authUser.email || '',
        address: savedSup.address || ''
      });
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

    rows.forEach((row) => {
      if (row.provider === 'indiamart') {
        setImWebhookUrl(`${backendUrl}/api/webhooks/indiamart/${row.webhook_token}`);
        setBsWebhookToken(row.webhook_token || '');
        setBsWebhookUrl(`${backendUrl}/api/webhook/bssangnex`);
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

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = '/login';
  }

  function openWhatsAppChat(phone, message) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) {
      alert('कृपया पहले Buyer का सही मोबाइल नंबर भरें।');
      return;
    }
    const formatted = digits.length === 10 ? `91${digits}` : digits;
    const url = `https://wa.me/${formatted}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  const parsedSpecs = newItem.specifications_text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  async function persistCatalog(updatedCatalog, successText) {
    if (!client) return false;
    setSavingCatalog(true);
    setCatalogMsg('');
    const { error } = await supabase
      .from('clients')
      .update({ quotation_catalog: updatedCatalog })
      .eq('id', client.id);

    setSavingCatalog(false);
    if (error) {
      setCatalogMsg(`Error: ${error.message}`);
      return false;
    }
    setCatalog(updatedCatalog);
    setCatalogMsg(successText);
    return true;
  }

  async function handleSaveSupplierDetails() {
    if (!client) return;
    setSavingSupplier(true);
    setSupplierMsg('');
    const { error } = await supabase
      .from('clients')
      .update({ supplier_details: supplierDetails })
      .eq('id', client.id);
    setSavingSupplier(false);
    if (error) {
      setSupplierMsg(`Error: ${error.message}`);
    } else {
      setSupplierMsg('Supplier Details सेव हो गईं!');
    }
  }

  async function handleAddCatalogItem() {
    if (!newItem.product_name.trim() || newItem.price === '') {
      setCatalogMsg('कृपया Product Name और Base Price भरें।');
      return;
    }
    if (catalog.length >= 1000) {
      setCatalogMsg('अधिकतम 1000 Products ही जोड़ सकते हैं।');
      return;
    }
    if (parsedSpecs.length > 50) {
      setCatalogMsg('एक Product में अधिकतम 50 Specifications ही डाल सकते हैं।');
      return;
    }

    const gstRate =
      newItem.gst_rate === '' || newItem.gst_rate === null || newItem.gst_rate === undefined
        ? 18
        : Math.max(0, Math.min(100, Number(newItem.gst_rate)));

    const itemToAdd = {
      id: Date.now(),
      product_name: newItem.product_name.trim(),
      specifications: parsedSpecs.slice(0, 50),
      specification: parsedSpecs.slice(0, 50).join(', '),
      price: Number(newItem.price),
      gst_rate: gstRate,
      unit: newItem.unit
    };

    const updatedCatalog = [...catalog, itemToAdd];
    const ok = await persistCatalog(updatedCatalog, 'Product जोड़कर सेव हो गया!');
    if (ok) {
      setNewItem({
        product_name: '',
        specifications_text: '',
        price: '',
        gst_rate: '',
        unit: newItem.unit
      });
    }
  }

  async function handleRemoveCatalogItem(idx, itemId) {
    const updatedCatalog = catalog.filter((_, i) => i !== idx);
    const ok = await persistCatalog(updatedCatalog, 'Product हटाकर सेव कर दिया गया।');
    if (ok && itemId && selectedMap[itemId]) {
      const nextMap = { ...selectedMap };
      delete nextMap[itemId];
      setSelectedMap(nextMap);
    }
  }

  function toggleSelectItem(itemId) {
    setSelectedMap((prev) => {
      const current = prev[itemId] || { selected: false, qty: 1 };
      return {
        ...prev,
        [itemId]: { ...current, selected: !current.selected }
      };
    });
  }

  function updateItemQty(itemId, rawQty) {
    const qty = rawQty === '' ? '' : Math.max(1, Number(rawQty) || 1);
    setSelectedMap((prev) => {
      const current = prev[itemId] || { selected: true, qty: 1 };
      return {
        ...prev,
        [itemId]: { ...current, selected: true, qty }
      };
    });
  }

  function toggleSelectAll() {
    const allSelected = catalog.length > 0 && catalog.every((item) => selectedMap[item.id]?.selected);
    if (allSelected) {
      setSelectedMap({});
    } else {
      const next = {};
      catalog.forEach((item) => {
        next[item.id] = { selected: true, qty: selectedMap[item.id]?.qty || 1 };
      });
      setSelectedMap(next);
    }
  }

  const selectedItems = catalog
    .filter((item) => selectedMap[item.id]?.selected)
    .map((item) => {
      const qty = Math.max(1, Number(selectedMap[item.id]?.qty || 1));
      const baseUnit = Number(item.price || 0);
      const gstRate =
        item.gst_rate !== undefined && item.gst_rate !== null && item.gst_rate !== ''
          ? Number(item.gst_rate)
          : 18;
      const baseTotal = baseUnit * qty;
      const gstAmount = (baseTotal * gstRate) / 100;
      const lineTotal = baseTotal + gstAmount;
      return {
        ...item,
        qty,
        quantity: qty,
        gst_rate: gstRate,
        baseTotal,
        gstAmount,
        lineTotal
      };
    });

  const summaryBase = selectedItems.reduce((sum, i) => sum + i.baseTotal, 0);
  const summaryGst = selectedItems.reduce((sum, i) => sum + i.gstAmount, 0);
  const summaryGrand = selectedItems.reduce((sum, i) => sum + i.lineTotal, 0);

  function handleSendQuotationWhatsApp() {
    if (selectedItems.length === 0) {
      setQuoteActionMsg('कृपया कम से कम 1 Product सेलेक्ट (Check) करें।');
      return;
    }
    if (!quoteBuyerPhone.trim()) {
      setQuoteActionMsg('कृपया Buyer का Contact Number भरें।');
      return;
    }

    const lines = selectedItems.map(
      (item, idx) =>
        `${idx + 1}. ${item.product_name} | Qty: ${item.qty} ${item.unit} | Rate: Rs.${Number(item.price || 0).toFixed(2)} + ${item.gst_rate}% GST = Rs.${item.lineTotal.toFixed(2)}`
    );

    const msg = [
      `Namaste ${quoteBuyerName.trim() || 'Sir/Madam'},`,
      `Official Quotation from *${companyName || 'Our Company'}*`,
      quoteBuyerCompany.trim() ? `Buyer: ${quoteBuyerCompany.trim()}` : '',
      '',
      ...lines,
      '',
      `Base Total: Rs.${summaryBase.toFixed(2)}`,
      `Total GST: Rs.${summaryGst.toFixed(2)}`,
      `*Grand Total (Incl. GST): Rs.${summaryGrand.toFixed(2)}*`,
      '',
      'Note: Loading / Forwarding / Transportation charges extra as actual.',
      supplierDetails.phone ? `Contact: ${supplierDetails.phone}` : ''
    ]
      .filter((line) => line !== '')
      .join('\n');

    openWhatsAppChat(quoteBuyerPhone.trim(), msg);
    setQuoteActionMsg('WhatsApp Business chat खुल रहा है!');
  }

  async function handleGenerateQuotation(sendEmail) {
    if (selectedItems.length === 0) {
      setQuoteActionMsg('कृपया कम से कम 1 Product सेलेक्ट (Check) करें।');
      return;
    }
    if (sendEmail && !quoteBuyerEmail.trim() && !supplierDetails.email.trim()) {
      setQuoteActionMsg('कृपया Buyer या Supplier का Email लिखें।');
      return;
    }

    setQuoteBusy(true);
    setQuoteActionMsg('');

    try {
      const res = await fetch(`${backendUrl}/api/quotation/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.id,
          supplier: supplierDetails,
          buyerCompany: quoteBuyerCompany.trim(),
          buyerName: quoteBuyerName.trim() || 'Valued Buyer',
          buyerGst: quoteBuyerGst.trim(),
          buyerPhone: quoteBuyerPhone.trim(),
          buyerEmail: quoteBuyerEmail.trim(),
          supplierEmail: supplierDetails.email.trim(),
          sendEmail,
          mode: sendEmail ? 'email' : 'pdf',
          items: selectedItems
        })
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok) {
        const errData = contentType.includes('application/json') ? await res.json() : {};
        throw new Error(errData.error || 'Quotation generate नहीं हो पाया');
      }

      if (contentType.includes('application/pdf')) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Quotation-${(companyName || 'AKD').replace(/\s+/g, '_')}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        setQuoteActionMsg('PDF Quotation डाउनलोड हो गया!');
      } else {
        const data = await res.json();
        setQuoteActionMsg(data.message || 'Quotation Email सफलतापूर्वक भेज दिया गया!');
      }
    } catch (err) {
      setQuoteActionMsg(`Error: ${err.message}`);
    } finally {
      setQuoteBusy(false);
    }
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

  if (loading) return <div className="p-8 text-center text-gray-500">Loading Dashboard...</div>;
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

  const trialDaysLeft = client?.created_at
    ? Math.max(0, 7 - Math.floor((Date.now() - new Date(client.created_at).getTime()) / (1000 * 60 * 60 * 24)))
    : 7;

  const activePlanLabel =
    client?.plan_tier === 'pro'
      ? 'Active Plan: PRO (5 Seats)'
      : client?.plan_tier === 'basic'
      ? 'Active Plan: BASIC (1 Seat)'
      : `7 Days Free Trial (${trialDaysLeft} Days Left)`;

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-2xl font-bold text-gray-900">
              {companyName || 'My Company'}
            </h1>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 border rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100"
            >
              Logout
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 rounded-full text-xs font-semibold">
              {activePlanLabel}
            </span>
            <button
              onClick={() => setShowPlansModal(true)}
              className="text-xs text-blue-600 underline font-medium"
            >
              View Trial, Basic &amp; Pro Services
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowPlansModal(true)}
            className="px-3 py-2 border border-blue-200 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-50"
          >
            Plans &amp; Services
          </button>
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
            onClick={() => setActiveTab('quotation')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              activeTab === 'quotation' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Quotation ({catalog.length}/1000)
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              activeTab === 'settings' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            API &amp; AI Settings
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
                  <th className="p-3">WhatsApp</th>
                  <th className="p-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {leads.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-gray-500">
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
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() =>
                            openWhatsAppChat(
                              lead.buyer_phone,
                              `Namaste ${lead.buyer_name || 'Sir/Madam'}, thank you for your enquiry for ${lead.product_name || 'our product'} at ${companyName || 'our company'}. Please share required quantity so we can send you our best PDF quotation.\n\nNote: Applicable GST & Loading/Forwarding/Transportation charges extra as actual.`
                            )
                          }
                          className="px-2.5 py-1 bg-green-600 text-white rounded-md text-xs font-semibold hover:bg-green-700 whitespace-nowrap"
                        >
                          WhatsApp
                        </button>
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
      ) : activeTab === 'quotation' ? (
        <div className="space-y-4">
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
            <div className="font-bold">Auto Quotation Rules:</div>
            <div>• अधिकतम <strong>1,000 Products</strong> और हर Product में <strong>50 तक Specifications</strong> डाल सकते हैं।</div>
            <div>• हर Product का <strong>GST %</strong> अलग से डाल सकते हैं (खाली छोड़ने पर <strong>18% GST</strong> लगेगा)।</div>
            <div>• हर Quotation पर यह शर्त दिखेगी: <strong>Loading / Forwarding / Transportation charges extra as actual.</strong></div>
          </div>

          <div className="p-4 bg-white border rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Supplier Details (एक बार Save करें)</h3>
              <button
                type="button"
                disabled={savingSupplier}
                onClick={handleSaveSupplierDetails}
                className="px-3 py-1.5 bg-gray-900 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {savingSupplier ? 'Saving...' : 'Save Supplier Details'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Supplier Contact Person"
                value={supplierDetails.contact_person}
                onChange={(e) => setSupplierDetails({ ...supplierDetails, contact_person: e.target.value })}
                className="p-2.5 border rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Supplier GSTIN"
                value={supplierDetails.gst}
                onChange={(e) => setSupplierDetails({ ...supplierDetails, gst: e.target.value })}
                className="p-2.5 border rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Supplier Contact Number"
                value={supplierDetails.phone}
                onChange={(e) => setSupplierDetails({ ...supplierDetails, phone: e.target.value })}
                className="p-2.5 border rounded-lg text-sm"
              />
              <input
                type="email"
                placeholder="Supplier Email ID"
                value={supplierDetails.email}
                onChange={(e) => setSupplierDetails({ ...supplierDetails, email: e.target.value })}
                className="p-2.5 border rounded-lg text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Supplier Full Address"
              value={supplierDetails.address}
              onChange={(e) => setSupplierDetails({ ...supplierDetails, address: e.target.value })}
              className="w-full p-2.5 border rounded-lg text-sm"
            />
            {supplierMsg && <div className="text-xs font-medium text-green-700">{supplierMsg}</div>}
          </div>

          <div className="p-4 bg-white border rounded-xl space-y-3">
            <h3 className="font-semibold text-sm">नया Product जोड़ें ({catalog.length}/1000 Products)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Product Name (जैसे: Corrugated Box)"
                value={newItem.product_name}
                onChange={(e) => setNewItem({ ...newItem, product_name: e.target.value })}
                className="p-2.5 border rounded-lg text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  placeholder="Base Price (₹)"
                  value={newItem.price}
                  onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                  className="p-2.5 border rounded-lg text-sm"
                />
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  placeholder="GST % (18)"
                  value={newItem.gst_rate}
                  onChange={(e) => setNewItem({ ...newItem, gst_rate: e.target.value })}
                  className="p-2.5 border rounded-lg text-sm"
                />
                <select
                  value={newItem.unit}
                  onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                  className="p-2.5 border rounded-lg text-sm bg-white"
                >
                  {UNIT_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-medium text-gray-600">
                  Specifications (हर नई लाइन में 1 Specification लिखें)
                </label>
                <span className={`text-xs font-semibold ${parsedSpecs.length > 50 ? 'text-red-600' : 'text-gray-500'}`}>
                  {parsedSpecs.length}/50 Specs
                </span>
              </div>
              <textarea
                rows={3}
                placeholder={'उदाहरण:\nSize: 12x10x8 inch\nPly: 5-Ply\nGSM: 180 GSM Kraft\nColor: Natural Brown'}
                value={newItem.specifications_text}
                onChange={(e) => setNewItem({ ...newItem, specifications_text: e.target.value })}
                className="w-full p-2.5 border rounded-lg text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={savingCatalog}
                onClick={handleAddCatalogItem}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {savingCatalog ? 'Saving...' : '+ Add & Save Product'}
              </button>
              {catalogMsg && <span className="text-xs font-medium text-green-700">{catalogMsg}</span>}
            </div>
          </div>

          <div className="bg-white border rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 border-b">
                <tr>
                  <th className="p-3 w-10">
                    <input
                      type="checkbox"
                      checked={catalog.length > 0 && catalog.every((item) => selectedMap[item.id]?.selected)}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="p-3">Product &amp; Specifications</th>
                  <th className="p-3">Qty</th>
                  <th className="p-3">Rate + GST</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {catalog.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-gray-500 text-xs">
                      अभी कोई प्रोडक्ट नहीं जोड़ा गया है। ऊपर से जोड़ें — यह अपने आप सेव हो जाएगा।
                    </td>
                  </tr>
                ) : (
                  catalog.map((item, idx) => {
                    const itemId = item.id || idx;
                    const isChecked = !!selectedMap[itemId]?.selected;
                    const qty = selectedMap[itemId]?.qty ?? 1;
                    const gstRate =
                      item.gst_rate !== undefined && item.gst_rate !== null && item.gst_rate !== ''
                        ? Number(item.gst_rate)
                        : 18;
                    const unitRateWithGst = Number(item.price || 0) * (1 + gstRate / 100);
                    const specsList = Array.isArray(item.specifications)
                      ? item.specifications
                      : item.specification
                      ? [item.specification]
                      : [];

                    return (
                      <tr key={itemId} className={isChecked ? 'bg-blue-50/40' : ''}>
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectItem(itemId)}
                          />
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-gray-900">{item.product_name}</div>
                          <div className="text-xs text-gray-500">
                            {specsList.length > 0
                              ? `${specsList.length} Specs: ${specsList.slice(0, 3).join(' • ')}${specsList.length > 3 ? '...' : ''}`
                              : '-'}
                          </div>
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            min="1"
                            value={qty}
                            onChange={(e) => updateItemQty(itemId, e.target.value)}
                            className="w-16 p-1.5 border rounded text-xs"
                          />
                        </td>
                        <td className="p-3 text-xs">
                          <div>₹{item.price} / {item.unit} ({gstRate}% GST)</div>
                          <div className="text-emerald-700 font-semibold">
                            Total: ₹{unitRateWithGst.toFixed(2)} / {item.unit}
                          </div>
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            disabled={savingCatalog}
                            onClick={() => handleRemoveCatalogItem(idx, itemId)}
                            className="text-xs text-red-600 hover:underline disabled:opacity-50"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-white border rounded-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b pb-3">
              <div className="text-sm font-semibold text-gray-900">
                Buyer Details &amp; Quotation ({selectedItems.length} Selected)
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                <span>Base: <strong>₹{summaryBase.toFixed(2)}</strong></span>
                <span>GST: <strong>₹{summaryGst.toFixed(2)}</strong></span>
                <span className="text-emerald-700 font-bold">Grand Total: ₹{summaryGrand.toFixed(2)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Buyer Company Name"
                value={quoteBuyerCompany}
                onChange={(e) => setQuoteBuyerCompany(e.target.value)}
                className="p-2.5 border rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Buyer Contact Person Name"
                value={quoteBuyerName}
                onChange={(e) => setQuoteBuyerName(e.target.value)}
                className="p-2.5 border rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Buyer GSTIN (Optional)"
                value={quoteBuyerGst}
                onChange={(e) => setQuoteBuyerGst(e.target.value)}
                className="p-2.5 border rounded-lg text-sm"
              />
              <input
                type="text"
                placeholder="Buyer Contact Number"
                value={quoteBuyerPhone}
                onChange={(e) => setQuoteBuyerPhone(e.target.value)}
                className="p-2.5 border rounded-lg text-sm"
              />
              <input
                type="email"
                placeholder="Buyer Email ID"
                value={quoteBuyerEmail}
                onChange={(e) => setQuoteBuyerEmail(e.target.value)}
                className="p-2.5 border rounded-lg text-sm sm:col-span-2"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={quoteBusy || selectedItems.length === 0}
                onClick={() => handleGenerateQuotation(false)}
                className="px-4 py-2 bg-gray-900 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {quoteBusy ? 'Please wait...' : 'Download PDF Quotation'}
              </button>
              <button
                type="button"
                disabled={quoteBusy || selectedItems.length === 0}
                onClick={() => handleGenerateQuotation(true)}
                className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg disabled:opacity-50"
              >
                {quoteBusy ? 'Sending...' : 'Send Email (Buyer + Supplier)'}
              </button>
              <button
                type="button"
                disabled={selectedItems.length === 0}
                onClick={handleSendQuotationWhatsApp}
                className="px-4 py-2 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                Send on WhatsApp
              </button>
              {quoteActionMsg && (
                <span className="text-xs font-medium text-blue-700">{quoteActionMsg}</span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="p-4 border-2 border-teal-500 rounded-xl bg-teal-50/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-teal-900">BS SANGNEX Seller Portal API Integration</h3>
              <a
                href="https://seller.bssangnex.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-indigo-700 hover:underline"
              >
                Open Seller Portal ↗
              </a>
            </div>
            <p className="text-xs text-gray-700">
              Copy this API Key &amp; Webhook URL and paste them into <strong>seller.bssangnex.com → Settings → Account Settings → BS Sangnex AI CRM API Integration</strong>:
            </p>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-gray-700">CRM API Key (x-api-key)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={bsWebhookToken}
                  placeholder="Loading..."
                  className="w-full p-2 text-xs bg-white border rounded-lg font-mono"
                />
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(bsWebhookToken)}
                  className="px-3 py-2 bg-teal-700 text-white text-xs font-semibold rounded-lg shrink-0"
                >
                  Copy Key
                </button>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-gray-700">CRM Webhook URL</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={bsWebhookUrl}
                  placeholder="https://akd-saas-backend.onrender.com/api/webhook/bssangnex"
                  className="w-full p-2 text-xs bg-white border rounded-lg font-mono"
                />
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(bsWebhookUrl)}
                  className="px-3 py-2 bg-gray-800 text-white text-xs font-semibold rounded-lg shrink-0"
                >
                  Copy URL
                </button>
              </div>
            </div>
          </div>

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

      {showPlansModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-bold text-gray-900">Plans &amp; Included Services</h2>
              <button
                onClick={() => setShowPlansModal(false)}
                className="px-3 py-1 bg-gray-100 rounded-lg text-sm"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 border rounded-xl bg-amber-50/60 space-y-2">
                <div className="font-bold text-amber-800">7 Days Free Trial</div>
                <div className="text-2xl font-bold">₹0</div>
                <ul className="text-xs text-gray-700 space-y-1">
                  <li>• 1 User Seat</li>
                  <li>• IndiaMART Lead Sync</li>
                  <li>• Gemini AI Auto-Reply</li>
                  <li>• Test WhatsApp Integration</li>
                </ul>
              </div>

              <div className="p-4 border rounded-xl bg-blue-50/50 space-y-2">
                <div className="font-bold text-blue-800">Basic Plan</div>
                <div className="text-2xl font-bold">₹799<span className="text-xs font-normal">/mo</span></div>
                <ul className="text-xs text-gray-700 space-y-1">
                  <li>• 1 User Seat</li>
                  <li>• IndiaMART + TradeIndia Sync</li>
                  <li>• 24x7 WhatsApp Auto-Reply</li>
                  <li>• Custom AI Product Info</li>
                </ul>
              </div>

              <div className="p-4 border rounded-xl bg-emerald-50/50 space-y-2">
                <div className="font-bold text-emerald-800">Pro Plan</div>
                <div className="text-2xl font-bold">₹1,499<span className="text-xs font-normal">/mo</span></div>
                <ul className="text-xs text-gray-700 space-y-1">
                  <li>• Up to 5 Team Seats</li>
                  <li>• IndiaMART + TradeIndia Sync</li>
                  <li>• Auto Quotation (1000 Products)</li>
                  <li>• Priority Support &amp; Updates</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
