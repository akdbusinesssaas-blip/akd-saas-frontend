'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import UpgradeButton from '@/components/UpgradeButton';

const UNIT_OPTIONS = ['kg', 'gm', 'mtr', 'pcs', 'box', 'ton', 'ltr', 'ft', 'roll', 'set', 'pkt'];

const LANG_OPTIONS = [
  { code: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'hinglish', label: 'Hinglish' },
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'Tamil (தமிழ்)' },
  { code: 'te', label: 'Telugu (తెలుగు)' },
  { code: 'kn', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'ml', label: 'Malayalam (മലയാളം)' },
  { code: 'mr', label: 'Marathi (मराठी)' },
  { code: 'gu', label: 'Gujarati (ગુજરાતી)' },
  { code: 'bn', label: 'Bengali (বাংলা)' },
  { code: 'pa', label: 'Punjabi (ਪੰਜਾਬੀ)' },
];

function langLabel(code) {
  const found = LANG_OPTIONS.find((l) => l.code === String(code || '').toLowerCase());
  return found ? found.label.split(' ')[0] : (code ? String(code).toUpperCase() : 'Auto');
}

export default function ClientDashboard() {
  const [user, setUser] = useState(null);
  const [client, setClient] = useState(null);
  const [activeTab, setActiveTab] = useState('leads');
  const [leads, setLeads] = useState([]);
  const [leadSearch, setLeadSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [showPlansModal, setShowPlansModal] = useState(false);

  const [companyName, setCompanyName] = useState('');
  const [aiContext, setAiContext] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('hi');
  const [imWebhookUrl, setImWebhookUrl] = useState('');
  const [bsWebhookToken, setBsWebhookToken] = useState('');
  const [bsWebhookUrl, setBsWebhookUrl] = useState('');

  const [catalog, setCatalog] = useState([]);
  const [newItem, setNewItem] = useState({ product_name: '', specifications_text: '', price: '', gst_rate: '', unit: 'kg' });
  const [savingCatalog, setSavingCatalog] = useState(false);
  const [catalogMsg, setCatalogMsg] = useState('');

  const [supplierDetails, setSupplierDetails] = useState({ contact_person: '', gst: '', phone: '', email: '', address: '' });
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

  const [tiCreds, setTiCreds] = useState({ api_url: '', user_id: '', profile_id: '', api_key: '', is_enabled: false });
  const [waCreds, setWaCreds] = useState({ phone_number_id: '', access_token: '', template_name: 'enquiry_welcome_utility', is_enabled: false });

  // 2-Way Bilingual Reply Modal State
  const [replyLead, setReplyLead] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyTargetLang, setReplyTargetLang] = useState('en');
  const [replySending, setReplySending] = useState(false);
  const [replyMsg, setReplyMsg] = useState('');
  const [replyTranslated, setReplyTranslated] = useState('');
  const [replyHistory, setReplyHistory] = useState([]);

  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://akd-saas-backend.onrender.com';
  const metaWebhookUrl = `${backendUrl}/api/webhooks/whatsapp`;

  useEffect(() => { initDashboard(); }, []);

  async function initDashboard() {
    setLoading(true);
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) { setLoading(false); return; }
    setUser(authUser);

    if (authUser.email) {
      await supabase.from('team_members').update({ user_id: authUser.id }).eq('member_email', authUser.email).is('user_id', null);
    }

    let { data: clientRow } = await supabase.from('clients').select('*').eq('owner_id', authUser.id).single();

    if (!clientRow) {
      const defaultCompany = authUser.user_metadata?.company_name || 'BS Sangnex AI CRM';
      const { data: newClient } = await supabase.from('clients').insert({ owner_id: authUser.id, company_name: defaultCompany }).select().single();
      clientRow = newClient;
      if (clientRow) {
        await supabase.from('integrations').insert({ client_id: clientRow.id, provider: 'indiamart', is_enabled: true });
      }
    }

    if (clientRow) {
      if (clientRow.plan_tier === 'basic' || clientRow.plan_tier === 'trial') {
        await supabase.auth.signOut({ scope: 'others' });
      }
      setClient(clientRow);
      setCompanyName(clientRow.company_name || '');
      setAiContext(clientRow.ai_business_context || '');
      setPreferredLanguage(clientRow.preferred_language || 'hi');
      setCatalog(Array.isArray(clientRow.quotation_catalog) ? clientRow.quotation_catalog : []);
      const savedSup = clientRow.supplier_details || {};
      setSupplierDetails({
        contact_person: savedSup.contact_person || authUser.user_metadata?.full_name || '',
        gst: savedSup.gst || '',
        phone: savedSup.phone || authUser.user_metadata?.phone || '',
        email: savedSup.email || authUser.email || '',
        address: savedSup.address || '',
      });
      await Promise.all([loadIntegrations(clientRow.id), loadLeads(clientRow.id)]);
    }
    setLoading(false);
  }

  async function loadIntegrations(clientId) {
    const { data: rows } = await supabase.from('integrations').select('*').eq('client_id', clientId);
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
          is_enabled: row.is_enabled,
        });
      } else if (row.provider === 'whatsapp') {
        setWaCreds({
          phone_number_id: row.credentials?.phone_number_id || '',
          access_token: row.credentials?.access_token || '',
          template_name: row.credentials?.template_name || 'enquiry_welcome_utility',
          is_enabled: row.is_enabled,
        });
      }
    });
  }

  async function loadLeads(clientId) {
    const { data } = await supabase.from('leads').select('*').eq('client_id', clientId).order('created_at', { ascending: false }).limit(50);
    setLeads(data || []);
  }

  async function handleQuickLanguageChange(newLang) {
    setPreferredLanguage(newLang);
    if (!client) return;
    setClient((prev) => (prev ? { ...prev, preferred_language: newLang } : prev));
    const { error } = await supabase
      .from('clients')
      .update({ preferred_language: newLang })
      .eq('id', client.id);
    if (error) {
      setStatusMsg(`Error: ${error.message}`);
    } else {
      setStatusMsg(`Language updated: ${langLabel(newLang)}`);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = '/login';
  }

  function openWhatsAppChat(phone, message) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) { alert('कृपया पहले Buyer का सही मोबाइल नंबर भरें।'); return; }
    const formatted = digits.length === 10 ? `91${digits}` : digits;
    const text = encodeURIComponent(message || '');
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    if (isMobile) {
      window.location.href = `whatsapp://send?phone=${formatted}&text=${text}`;
    } else {
      window.open(`https://wa.me/${formatted}?text=${text}`, '_blank', 'noopener,noreferrer');
    }
  }

  function prefillQuoteFromLead(lead) {
    setQuoteBuyerName(lead.buyer_name && lead.buyer_name !== 'WhatsApp Visitor' ? lead.buyer_name : '');
    setQuoteBuyerPhone(lead.buyer_phone || '');
    setQuoteBuyerEmail(lead.buyer_email || '');
    setQuoteActionMsg(`Loaded buyer from lead (${lead.product_name || 'Product'}) — अब Products check करके Quotation भेजें।`);
    setActiveTab('quotation');
  }

  async function openBilingualReplyModal(lead) {
    setReplyLead(lead);
    setReplyText('');
    setReplyTargetLang(lead.buyer_lang || 'en');
    setReplyMsg('');
    setReplyTranslated('');
    setReplyHistory([]);
    if (!client?.id || !lead?.id) return;
    try {
      const { data } = await supabase
        .from('message_logs')
        .select('*')
        .eq('client_id', client.id)
        .eq('lead_id', lead.id)
        .order('created_at', { ascending: true })
        .limit(20);
      setReplyHistory(data || []);
    } catch {
      setReplyHistory([]);
    }
  }

  async function handleSendBilingualReply(e) {
    e.preventDefault();
    if (!replyLead || !replyText.trim()) return;
    setReplySending(true);
    setReplyMsg('');
    setReplyTranslated('');
    try {
      const res = await fetch(`${backendUrl}/api/whatsapp/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.id,
          leadId: replyLead.id,
          buyerPhone: replyLead.buyer_phone,
          buyerLang: replyTargetLang || replyLead.buyer_lang || 'en',
          sellerLang: preferredLanguage || 'hi',
          replyText: replyText.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.translatedText || data.translated_text) {
        setReplyTranslated(data.translatedText || data.translated_text);
      }
      if (!res.ok) {
        throw new Error(data.error || 'Reply भेजने में समस्या आई। (Check Meta WhatsApp Cloud API settings)');
      }
      setReplyMsg(`✅ ${langLabel(replyTargetLang)} में translate होकर WhatsApp पर भेज दिया गया!`);
      setReplyText('');
      await Promise.all([
        loadLeads(client.id),
        (async () => {
          const { data: logs } = await supabase
            .from('message_logs')
            .select('*')
            .eq('client_id', client.id)
            .eq('lead_id', replyLead.id)
            .order('created_at', { ascending: true })
            .limit(20);
          setReplyHistory(logs || []);
        })(),
      ]);
    } catch (err) {
      setReplyMsg(`Error: ${err.message}`);
    } finally {
      setReplySending(false);
    }
  }

  const parsedSpecs = newItem.specifications_text.split('\n').map((s) => s.trim()).filter(Boolean);

  async function persistCatalog(updatedCatalog, successText) {
    if (!client) return false;
    setSavingCatalog(true);
    setCatalogMsg('');
    const { error } = await supabase.from('clients').update({ quotation_catalog: updatedCatalog }).eq('id', client.id);
    setSavingCatalog(false);
    if (error) { setCatalogMsg(`Error: ${error.message}`); return false; }
    setCatalog(updatedCatalog);
    setCatalogMsg(successText);
    return true;
  }

  async function handleSaveSupplierDetails() {
    if (!client) return;
    setSavingSupplier(true);
    setSupplierMsg('');
    const { error } = await supabase.from('clients').update({ supplier_details: supplierDetails }).eq('id', client.id);
    setSavingSupplier(false);
    setSupplierMsg(error ? `Error: ${error.message}` : 'Supplier Details सेव हो गईं!');
  }

  async function handleAddCatalogItem() {
    if (!newItem.product_name.trim() || newItem.price === '') { setCatalogMsg('कृपया Product Name और Base Price भरें।'); return; }
    if (catalog.length >= 1000) { setCatalogMsg('अधिकतम 1000 Products ही जोड़ सकते हैं।'); return; }
    if (parsedSpecs.length > 50) { setCatalogMsg('एक Product में अधिकतम 50 Specifications ही डाल सकते हैं।'); return; }
    const gstRate = newItem.gst_rate === '' || newItem.gst_rate == null ? 18 : Math.max(0, Math.min(100, Number(newItem.gst_rate)));
    const itemToAdd = {
      id: Date.now(),
      product_name: newItem.product_name.trim(),
      specifications: parsedSpecs.slice(0, 50),
      specification: parsedSpecs.slice(0, 50).join(', '),
      price: Number(newItem.price),
      gst_rate: gstRate,
      unit: newItem.unit,
    };
    const ok = await persistCatalog([...catalog, itemToAdd], 'Product जोड़कर सेव हो गया!');
    if (ok) setNewItem({ product_name: '', specifications_text: '', price: '', gst_rate: '', unit: newItem.unit });
  }

  async function handleRemoveCatalogItem(idx, itemId) {
    const ok = await persistCatalog(catalog.filter((_, i) => i !== idx), 'Product हटाकर सेव कर दिया गया।');
    if (ok && itemId && selectedMap[itemId]) {
      const next = { ...selectedMap };
      delete next[itemId];
      setSelectedMap(next);
    }
  }

  function toggleSelectItem(itemId) {
    setSelectedMap((prev) => {
      const cur = prev[itemId] || { selected: false, qty: 1 };
      return { ...prev, [itemId]: { ...cur, selected: !cur.selected } };
    });
  }

  function updateItemQty(itemId, rawQty) {
    const qty = rawQty === '' ? '' : Math.max(1, Number(rawQty) || 1);
    setSelectedMap((prev) => ({ ...prev, [itemId]: { ...(prev[itemId] || { qty: 1 }), selected: true, qty } }));
  }

  function toggleSelectAll() {
    const allSelected = catalog.length > 0 && catalog.every((i) => selectedMap[i.id]?.selected);
    if (allSelected) { setSelectedMap({}); return; }
    const next = {};
    catalog.forEach((i) => { next[i.id] = { selected: true, qty: selectedMap[i.id]?.qty || 1 }; });
    setSelectedMap(next);
  }

  const selectedItems = catalog.filter((i) => selectedMap[i.id]?.selected).map((item) => {
    const qty = Math.max(1, Number(selectedMap[item.id]?.qty || 1));
    const gstRate = item.gst_rate !== undefined && item.gst_rate !== null && item.gst_rate !== '' ? Number(item.gst_rate) : 18;
    const baseTotal = Number(item.price || 0) * qty;
    const gstAmount = (baseTotal * gstRate) / 100;
    return { ...item, qty, quantity: qty, gst_rate: gstRate, baseTotal, gstAmount, lineTotal: baseTotal + gstAmount };
  });

  const summaryBase = selectedItems.reduce((s, i) => s + i.baseTotal, 0);
  const summaryGst = selectedItems.reduce((s, i) => s + i.gstAmount, 0);
  const summaryGrand = selectedItems.reduce((s, i) => s + i.lineTotal, 0);

  function handleSendQuotationWhatsApp() {
    if (selectedItems.length === 0) { setQuoteActionMsg('कृपया कम से कम 1 Product सेलेक्ट (Check) करें।'); return; }
    if (!quoteBuyerPhone.trim()) { setQuoteActionMsg('कृपया Buyer का Contact Number भरें।'); return; }
    const lines = selectedItems.map((i, idx) => `${idx + 1}. ${i.product_name} | Qty: ${i.qty} ${i.unit} | Rate: Rs.${Number(i.price || 0).toFixed(2)} + ${i.gst_rate}% GST = Rs.${i.lineTotal.toFixed(2)}`);
    const msg = [
      `Namaste ${quoteBuyerName.trim() || 'Sir/Madam'},`,
      `Official Quotation from *${companyName || 'Our Company'}*`,
      quoteBuyerCompany.trim() ? `Buyer: ${quoteBuyerCompany.trim()}` : '',
      '', ...lines, '',
      `Base Total: Rs.${summaryBase.toFixed(2)}`,
      `Total GST: Rs.${summaryGst.toFixed(2)}`,
      `*Grand Total (Incl. GST): Rs.${summaryGrand.toFixed(2)}*`, '',
      'Note: Loading / Forwarding / Transportation charges extra as actual.',
      supplierDetails.phone ? `Contact: ${supplierDetails.phone}` : '',
    ].filter((l) => l !== '').join('\n');
    openWhatsAppChat(quoteBuyerPhone.trim(), msg);
    setQuoteActionMsg('WhatsApp chat खुल रहा है!');
  }

  async function handleGenerateQuotation(sendEmail) {
    if (selectedItems.length === 0) { setQuoteActionMsg('कृपया कम से कम 1 Product सेलेक्ट (Check) करें।'); return; }
    if (sendEmail && !quoteBuyerEmail.trim() && !supplierDetails.email.trim()) { setQuoteActionMsg('कृपया Buyer या Supplier का Email लिखें।'); return; }
    setQuoteBusy(true);
    setQuoteActionMsg('');
    try {
      const res = await fetch(`${backendUrl}/api/quotation/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: client.id, supplier: supplierDetails,
          buyerCompany: quoteBuyerCompany.trim(), buyerName: quoteBuyerName.trim() || 'Valued Buyer',
          buyerGst: quoteBuyerGst.trim(), buyerPhone: quoteBuyerPhone.trim(),
          buyerEmail: quoteBuyerEmail.trim(), supplierEmail: supplierDetails.email.trim(),
          sendEmail, mode: sendEmail ? 'email' : 'pdf', items: selectedItems,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok) { const e = ct.includes('application/json') ? await res.json() : {}; throw new Error(e.error || 'Quotation generate नहीं हो पाया'); }
      if (ct.includes('application/pdf')) {
        const url = window.URL.createObjectURL(await res.blob());
        const a = document.createElement('a');
        a.href = url;
        a.download = `Quotation-${(companyName || 'BS_Sangnex').replace(/\s+/g, '_')}.pdf`;
        document.body.appendChild(a); a.click(); a.remove();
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
      await supabase.from('clients').update({
        company_name: companyName,
        ai_business_context: aiContext,
        preferred_language: preferredLanguage,
      }).eq('id', client.id);
      await supabase.from('integrations').upsert({ client_id: client.id, provider: 'tradeindia', is_enabled: tiCreds.is_enabled, credentials: { api_url: tiCreds.api_url, user_id: tiCreds.user_id, profile_id: tiCreds.profile_id, api_key: tiCreds.api_key } }, { onConflict: 'client_id,provider' });
      await supabase.from('integrations').upsert({ client_id: client.id, provider: 'whatsapp', is_enabled: waCreds.is_enabled, credentials: { phone_number_id: waCreds.phone_number_id, access_token: waCreds.access_token, template_name: waCreds.template_name } }, { onConflict: 'client_id,provider' });
      setClient((prev) => (prev ? { ...prev, preferred_language: preferredLanguage } : prev));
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
        <Link href="/login" className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Login Page पर जाएं</Link>
      </div>
    );
  }

  const trialDaysLeft = client?.created_at ? Math.max(0, 7 - Math.floor((Date.now() - new Date(client.created_at).getTime()) / 86400000)) : 7;
  const activePlanLabel = client?.plan_tier === 'pro' ? 'PRO Plan (5 Seats)' : client?.plan_tier === 'basic' ? 'BASIC Plan (1 Seat)' : `7-Day Trial (${trialDaysLeft} Days Left)`;

  const todayStr = new Date().toDateString();
  const todayLeadsCount = leads.filter((l) => new Date(l.created_at).toDateString() === todayStr).length;
  const sentRepliesCount = leads.filter((l) => l.reply_status === 'sent').length;
  const uniqueSources = Array.from(new Set(leads.map((l) => (l.source || '').toUpperCase()).filter(Boolean)));

  const filteredLeads = leads.filter((l) => {
    const q = leadSearch.trim().toLowerCase();
    const matchSearch = !q || (l.buyer_name || '').toLowerCase().includes(q) || (l.buyer_phone || '').toLowerCase().includes(q) || (l.product_name || '').toLowerCase().includes(q) || (l.translated_message || '').toLowerCase().includes(q) || (l.original_message || '').toLowerCase().includes(q);
    const matchSource = sourceFilter === 'all' || (l.source || '').toUpperCase() === sourceFilter;
    return matchSearch && matchSource;
  });

  const leadMsg = (lead) =>
    `Namaste ${lead.buyer_name || 'Sir/Madam'}, thank you for your enquiry for ${lead.product_name || 'our product'} at ${companyName || 'our company'}. Please share required quantity so we can send you our best PDF quotation.\n\nNote: Applicable GST & Loading/Forwarding/Transportation charges extra as actual.`;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto p-3 sm:p-6 space-y-5">
        {/* Clean Top Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 truncate">{companyName || 'My Company'}</h1>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${client?.plan_tier === 'pro' ? 'bg-emerald-100 text-emerald-800' : client?.plan_tier === 'basic' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}`}>
                  {activePlanLabel}
                </span>
                <label className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  <span>🌐</span>
                  <select
                    aria-label="My Preferred Language"
                    value={preferredLanguage}
                    onChange={(e) => handleQuickLanguageChange(e.target.value)}
                    className="bg-transparent font-semibold text-indigo-700 focus:outline-none cursor-pointer"
                  >
                    {LANG_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>{opt.label}</option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <a href="/voice/" className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700">🎤 Voice AI</a>
              <button onClick={() => setShowPlansModal(true)} className="px-3 py-1.5 border border-blue-200 text-blue-700 rounded-lg text-xs font-semibold hover:bg-blue-50">Plans</button>
              <button onClick={handleLogout} className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100">Logout</button>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
            <button onClick={() => setActiveTab('leads')} className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${activeTab === 'leads' ? 'bg-blue-700 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              Leads ({leads.length})
            </button>
            <button onClick={() => setActiveTab('quotation')} className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${activeTab === 'quotation' ? 'bg-blue-700 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              Quotation ({catalog.length}/1000)
            </button>
            <button onClick={() => setActiveTab('settings')} className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${activeTab === 'settings' ? 'bg-blue-700 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              API &amp; AI Settings
            </button>
          </div>
          {statusMsg && (
            <div className={`text-xs font-medium ${statusMsg.startsWith('Error:') ? 'text-red-600' : 'text-emerald-700'}`}>
              {statusMsg}
            </div>
          )}
        </div>

        {/* New Year Offer Upgrade Strip (Trial / Basic only) */}
        {client?.plan_tier !== 'pro' && (
          <div className="bg-gradient-to-r from-slate-900 to-blue-950 text-white rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm">
            <div className="text-xs sm:text-sm">
              <span className="text-amber-300 font-bold">🎉 New Year Offer (till 15 Jan 2027):</span>{' '}
              Basic <strong>₹999+GST</strong> (was ₹1,499) · Pro <strong>₹1,999+GST</strong> (was ₹2,999) + 11-Language Voice AI
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {client?.plan_tier === 'trial' && (
                <UpgradeButton client={client} userEmail={user.email} planTier="basic" onUpgraded={initDashboard} />
              )}
              <UpgradeButton client={client} userEmail={user.email} planTier="pro" onUpgraded={initDashboard} />
            </div>
          </div>
        )}

        {/* ================= LEADS TAB ================= */}
        {activeTab === 'leads' ? (
          <div className="space-y-4">
            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs text-slate-500 font-medium">Total Leads</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{leads.length}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs text-slate-500 font-medium">Today&apos;s Enquiries</div>
                <div className="text-2xl font-extrabold text-blue-700 mt-1">{todayLeadsCount}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs text-slate-500 font-medium">Auto-Replies Sent</div>
                <div className="text-2xl font-extrabold text-emerald-600 mt-1">{sentRepliesCount}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs text-slate-500 font-medium">Catalog Products</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{catalog.length}<span className="text-xs font-normal text-slate-400"> /1000</span></div>
              </div>
            </div>

            {/* Search & Source Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-2 flex-1">
                <input
                  type="text"
                  placeholder="Buyer नाम, मोबाइल, Product या Message से खोजें..."
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  className="flex-1 p-2.5 border border-slate-300 rounded-xl text-sm bg-white"
                />
                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="p-2.5 border border-slate-300 rounded-xl text-sm bg-white"
                >
                  <option value="all">All Sources</option>
                  {uniqueSources.map((src) => <option key={src} value={src}>{src}</option>)}
                </select>
              </div>
              <button onClick={() => loadLeads(client.id)} className="px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 whitespace-nowrap">
                ↻ Refresh Leads
              </button>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-3">
              {filteredLeads.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">कोई enquiry नहीं मिली।</div>
              ) : (
                filteredLeads.map((lead) => {
                  const phoneDigits = String(lead.buyer_phone || '').replace(/\D/g, '');
                  const hasMsg = Boolean(lead.translated_message || lead.original_message);
                  return (
                    <div key={lead.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                            <span>{lead.buyer_name || 'Buyer'}</span>
                            {lead.buyer_lang && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                                🌐 {langLabel(lead.buyer_lang)}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">{lead.buyer_phone || lead.buyer_email || 'No contact'}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">{lead.source}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-800">{lead.product_name || '-'}</div>

                      {/* Bilingual Message Preview */}
                      {hasMsg && (
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                          {lead.translated_message && (
                            <div className="text-slate-900">
                              <span className="font-semibold text-indigo-700">{langLabel(preferredLanguage)}:</span> {lead.translated_message}
                            </div>
                          )}
                          {lead.original_message && lead.original_message !== lead.translated_message && (
                            <div className="text-slate-500">
                              <span className="font-semibold">Original ({langLabel(lead.buyer_lang)}):</span> {lead.original_message}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        {lead.reply_status === 'sent' ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">Auto-Reply Sent</span>
                        ) : lead.reply_status === 'failed' ? (
                          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-semibold">Failed</span>
                        ) : (
                          <button type="button" onClick={() => setActiveTab('settings')} className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold underline">
                            Manual Mode (Setup WA)
                          </button>
                        )}
                        <span>{new Date(lead.created_at).toLocaleString('en-IN')}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button type="button" onClick={() => openBilingualReplyModal(lead)} className="py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700">
                          🌐 AI Reply
                        </button>
                        <button type="button" onClick={() => openWhatsAppChat(lead.buyer_phone, leadMsg(lead))} className="py-2 bg-green-600 text-white rounded-lg text-xs font-semibold">WhatsApp</button>
                        <a href={phoneDigits ? `tel:${phoneDigits}` : undefined} className="py-2 text-center bg-slate-900 text-white rounded-lg text-xs font-semibold">Call</a>
                        <button type="button" onClick={() => prefillQuoteFromLead(lead)} className="py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold">Quote</button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto bg-white border border-slate-200 rounded-2xl shadow-sm">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 border-b">
                  <tr>
                    <th className="p-3">Buyer</th>
                    <th className="p-3">Product &amp; Message</th>
                    <th className="p-3">Source</th>
                    <th className="p-3">Auto-Reply</th>
                    <th className="p-3">Actions</th>
                    <th className="p-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredLeads.length === 0 ? (
                    <tr><td colSpan={6} className="p-6 text-center text-slate-500">कोई enquiry नहीं मिली।</td></tr>
                  ) : (
                    filteredLeads.map((lead) => {
                      const phoneDigits = String(lead.buyer_phone || '').replace(/\D/g, '');
                      return (
                        <tr key={lead.id} className="hover:bg-slate-50 align-top">
                          <td className="p-3">
                            <div className="font-semibold text-slate-900 flex items-center gap-1.5 flex-wrap">
                              <span>{lead.buyer_name || 'Buyer'}</span>
                              {lead.buyer_lang && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                                  🌐 {langLabel(lead.buyer_lang)}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500">{lead.buyer_phone || lead.buyer_email}</div>
                          </td>
                          <td className="p-3 max-w-xs">
                            <div className="font-medium text-slate-900">{lead.product_name || '-'}</div>
                            {lead.translated_message && (
                              <div className="text-xs text-slate-700 mt-1">
                                <span className="font-semibold text-indigo-700">{langLabel(preferredLanguage)}:</span> {lead.translated_message}
                              </div>
                            )}
                            {lead.original_message && lead.original_message !== lead.translated_message && (
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                <span className="font-semibold">Original:</span> {lead.original_message}
                              </div>
                            )}
                          </td>
                          <td className="p-3"><span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[11px] font-bold uppercase">{lead.source}</span></td>
                          <td className="p-3">
                            {lead.reply_status === 'sent' ? (
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">Sent</span>
                            ) : lead.reply_status === 'failed' ? (
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">Failed</span>
                            ) : (
                              <button type="button" onClick={() => setActiveTab('settings')} className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 hover:bg-amber-200">
                                Manual Mode
                              </button>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button type="button" onClick={() => openBilingualReplyModal(lead)} className="px-2.5 py-1 bg-indigo-600 text-white rounded-md text-xs font-semibold hover:bg-indigo-700">AI Reply</button>
                              <button type="button" onClick={() => openWhatsAppChat(lead.buyer_phone, leadMsg(lead))} className="px-2.5 py-1 bg-green-600 text-white rounded-md text-xs font-semibold hover:bg-green-700">WhatsApp</button>
                              {phoneDigits && <a href={`tel:${phoneDigits}`} className="px-2.5 py-1 bg-slate-900 text-white rounded-md text-xs font-semibold hover:bg-slate-800">Call</a>}
                              <button type="button" onClick={() => prefillQuoteFromLead(lead)} className="px-2.5 py-1 bg-blue-600 text-white rounded-md text-xs font-semibold hover:bg-blue-700">Quote</button>
                            </div>
                          </td>
                          <td className="p-3 text-xs text-slate-500 whitespace-nowrap">{new Date(lead.created_at).toLocaleString('en-IN')}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === 'quotation' ? (
          /* ================= QUOTATION TAB ================= */
          <div className="space-y-4">
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
              <div className="font-bold">Auto Quotation Rules:</div>
              <div>• अधिकतम <strong>1,000 Products</strong> और हर Product में <strong>50 तक Specifications</strong> डाल सकते हैं।</div>
              <div>• हर Product का <strong>GST %</strong> अलग से डाल सकते हैं (खाली छोड़ने पर <strong>18% GST</strong> लगेगा)।</div>
              <div>• हर Quotation पर यह शर्त दिखेगी: <strong>Loading / Forwarding / Transportation charges extra as actual.</strong></div>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-sm">Supplier Details (एक बार Save करें)</h3>
                <button type="button" disabled={savingSupplier} onClick={handleSaveSupplierDetails} className="px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg disabled:opacity-50">{savingSupplier ? 'Saving...' : 'Save Supplier Details'}</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="Supplier Contact Person" value={supplierDetails.contact_person} onChange={(e) => setSupplierDetails({ ...supplierDetails, contact_person: e.target.value })} className="p-2.5 border rounded-lg text-sm" />
                <input type="text" placeholder="Supplier GSTIN" value={supplierDetails.gst} onChange={(e) => setSupplierDetails({ ...supplierDetails, gst: e.target.value })} className="p-2.5 border rounded-lg text-sm" />
                <input type="text" placeholder="Supplier Contact Number" value={supplierDetails.phone} onChange={(e) => setSupplierDetails({ ...supplierDetails, phone: e.target.value })} className="p-2.5 border rounded-lg text-sm" />
                <input type="email" placeholder="Supplier Email ID" value={supplierDetails.email} onChange={(e) => setSupplierDetails({ ...supplierDetails, email: e.target.value })} className="p-2.5 border rounded-lg text-sm" />
              </div>
              <input type="text" placeholder="Supplier Full Address" value={supplierDetails.address} onChange={(e) => setSupplierDetails({ ...supplierDetails, address: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm" />
              {supplierMsg && <div className="text-xs font-medium text-emerald-700">{supplierMsg}</div>}
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-sm">
              <h3 className="font-semibold text-sm">नया Product जोड़ें ({catalog.length}/1000 Products)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="Product Name (जैसे: Corrugated Box)" value={newItem.product_name} onChange={(e) => setNewItem({ ...newItem, product_name: e.target.value })} className="p-2.5 border rounded-lg text-sm" />
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" placeholder="Base Price (₹)" value={newItem.price} onChange={(e) => setNewItem({ ...newItem, price: e.target.value })} className="p-2.5 border rounded-lg text-sm" />
                  <input type="number" min="0" max="100" step="0.01" placeholder="GST % (18)" value={newItem.gst_rate} onChange={(e) => setNewItem({ ...newItem, gst_rate: e.target.value })} className="p-2.5 border rounded-lg text-sm" />
                  <select value={newItem.unit} onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })} className="p-2.5 border rounded-lg text-sm bg-white">
                    {UNIT_OPTIONS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-medium text-slate-600">Specifications (हर नई लाइन में 1 Specification)</label>
                  <span className={`text-xs font-semibold ${parsedSpecs.length > 50 ? 'text-red-600' : 'text-slate-500'}`}>{parsedSpecs.length}/50 Specs</span>
                </div>
                <textarea rows={3} placeholder={'उदाहरण:\nSize: 12x10x8 inch\nPly: 5-Ply'} value={newItem.specifications_text} onChange={(e) => setNewItem({ ...newItem, specifications_text: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm" />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" disabled={savingCatalog} onClick={handleAddCatalogItem} className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg disabled:opacity-50">{savingCatalog ? 'Saving...' : '+ Add & Save Product'}</button>
                {catalogMsg && <span className="text-xs font-medium text-emerald-700">{catalogMsg}</span>}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto shadow-sm">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 border-b">
                  <tr>
                    <th className="p-3 w-10"><input type="checkbox" checked={catalog.length > 0 && catalog.every((i) => selectedMap[i.id]?.selected)} onChange={toggleSelectAll} /></th>
                    <th className="p-3">Product &amp; Specifications</th>
                    <th className="p-3">Qty</th>
                    <th className="p-3">Rate + GST</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {catalog.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center text-slate-500 text-xs">अभी कोई प्रोडक्ट नहीं जोड़ा गया है।</td></tr>
                  ) : (
                    catalog.map((item, idx) => {
                      const itemId = item.id || idx;
                      const isChecked = !!selectedMap[itemId]?.selected;
                      const qty = selectedMap[itemId]?.qty ?? 1;
                      const gstRate = item.gst_rate !== undefined && item.gst_rate !== null && item.gst_rate !== '' ? Number(item.gst_rate) : 18;
                      const unitRateWithGst = Number(item.price || 0) * (1 + gstRate / 100);
                      const specsList = Array.isArray(item.specifications) ? item.specifications : item.specification ? [item.specification] : [];
                      return (
                        <tr key={itemId} className={isChecked ? 'bg-blue-50/40' : ''}>
                          <td className="p-3"><input type="checkbox" checked={isChecked} onChange={() => toggleSelectItem(itemId)} /></td>
                          <td className="p-3">
                            <div className="font-semibold text-slate-900">{item.product_name}</div>
                            <div className="text-xs text-slate-500">{specsList.length > 0 ? `${specsList.length} Specs: ${specsList.slice(0, 3).join(' • ')}${specsList.length > 3 ? '...' : ''}` : '-'}</div>
                          </td>
                          <td className="p-3"><input type="number" min="1" value={qty} onChange={(e) => updateItemQty(itemId, e.target.value)} className="w-16 p-1.5 border rounded text-xs" /></td>
                          <td className="p-3 text-xs">
                            <div>₹{item.price} / {item.unit} ({gstRate}% GST)</div>
                            <div className="text-emerald-700 font-semibold">Total: ₹{unitRateWithGst.toFixed(2)} / {item.unit}</div>
                          </td>
                          <td className="p-3"><button type="button" disabled={savingCatalog} onClick={() => handleRemoveCatalogItem(idx, itemId)} className="text-xs text-red-600 hover:underline disabled:opacity-50">Remove</button></td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b pb-3">
                <div className="text-sm font-semibold text-slate-900">Buyer Details &amp; Quotation ({selectedItems.length} Selected)</div>
                <div className="flex flex-wrap gap-3 text-xs">
                  <span>Base: <strong>₹{summaryBase.toFixed(2)}</strong></span>
                  <span>GST: <strong>₹{summaryGst.toFixed(2)}</strong></span>
                  <span className="text-emerald-700 font-bold">Grand Total: ₹{summaryGrand.toFixed(2)}</span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="Buyer Company Name" value={quoteBuyerCompany} onChange={(e) => setQuoteBuyerCompany(e.target.value)} className="p-2.5 border rounded-lg text-sm" />
                <input type="text" placeholder="Buyer Contact Person Name" value={quoteBuyerName} onChange={(e) => setQuoteBuyerName(e.target.value)} className="p-2.5 border rounded-lg text-sm" />
                <input type="text" placeholder="Buyer GSTIN (Optional)" value={quoteBuyerGst} onChange={(e) => setQuoteBuyerGst(e.target.value)} className="p-2.5 border rounded-lg text-sm" />
                <input type="text" placeholder="Buyer Contact Number" value={quoteBuyerPhone} onChange={(e) => setQuoteBuyerPhone(e.target.value)} className="p-2.5 border rounded-lg text-sm" />
                <input type="email" placeholder="Buyer Email ID" value={quoteBuyerEmail} onChange={(e) => setQuoteBuyerEmail(e.target.value)} className="p-2.5 border rounded-lg text-sm sm:col-span-2" />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" disabled={quoteBusy || selectedItems.length === 0} onClick={() => handleGenerateQuotation(false)} className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg disabled:opacity-50">{quoteBusy ? 'Please wait...' : 'Download PDF Quotation'}</button>
                <button type="button" disabled={quoteBusy || selectedItems.length === 0} onClick={() => handleGenerateQuotation(true)} className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg disabled:opacity-50">{quoteBusy ? 'Sending...' : 'Send Email (Buyer + Supplier)'}</button>
                <button type="button" disabled={selectedItems.length === 0} onClick={handleSendQuotationWhatsApp} className="px-4 py-2 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50">Send on WhatsApp</button>
                {quoteActionMsg && <span className="text-xs font-medium text-blue-700">{quoteActionMsg}</span>}
              </div>
            </div>
          </div>
        ) : (
          /* ================= SETTINGS TAB ================= */
          <form onSubmit={handleSaveSettings} className="space-y-5">
            <div className="p-4 border-2 border-teal-500 rounded-xl bg-teal-50/60 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-teal-900">BS SANGNEX Seller Portal API Integration</h3>
                <a href="https://seller.bssangnex.com" target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-indigo-700 hover:underline">Open Seller Portal ↗</a>
              </div>
              <p className="text-xs text-slate-700">Copy this API Key &amp; Webhook URL into <strong>seller.bssangnex.com → Settings → Account Settings → BS Sangnex AI CRM API Integration</strong>:</p>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">CRM API Key (x-api-key)</label>
                <div className="flex gap-2">
                  <input type="text" readOnly value={bsWebhookToken} placeholder="Loading..." className="w-full p-2 text-xs bg-white border rounded-lg font-mono" />
                  <button type="button" onClick={() => navigator.clipboard.writeText(bsWebhookToken)} className="px-3 py-2 bg-teal-700 text-white text-xs font-semibold rounded-lg shrink-0">Copy Key</button>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">CRM Webhook URL</label>
                <div className="flex gap-2">
                  <input type="text" readOnly value={bsWebhookUrl} placeholder="https://akd-saas-backend.onrender.com/api/webhook/bssangnex" className="w-full p-2 text-xs bg-white border rounded-lg font-mono" />
                  <button type="button" onClick={() => navigator.clipboard.writeText(bsWebhookUrl)} className="px-3 py-2 bg-slate-800 text-white text-xs font-semibold rounded-lg shrink-0">Copy URL</button>
                </div>
              </div>
            </div>

            <div className="p-4 border border-blue-200 rounded-xl bg-blue-50/50 space-y-2">
              <h3 className="font-semibold">1. IndiaMART Push API Webhook URL</h3>
              <p className="text-xs text-slate-600">IndiaMART Seller Panel (Lead Manager → Push API) में पेस्ट करें:</p>
              <div className="flex gap-2">
                <input type="text" readOnly value={imWebhookUrl} className="w-full p-2 text-xs bg-white border rounded-lg font-mono" />
                <button type="button" onClick={() => navigator.clipboard.writeText(imWebhookUrl)} className="px-3 py-2 bg-slate-800 text-white text-xs rounded-lg shrink-0">Copy</button>
              </div>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">2. TradeIndia Inquiry API</h3>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={tiCreds.is_enabled} onChange={(e) => setTiCreds({ ...tiCreds, is_enabled: e.target.checked })} /> Enable Sync</label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" placeholder="TradeIndia API URL" value={tiCreds.api_url} onChange={(e) => setTiCreds({ ...tiCreds, api_url: e.target.value })} className="p-2 border rounded-lg text-sm" />
                <input type="text" placeholder="User ID" value={tiCreds.user_id} onChange={(e) => setTiCreds({ ...tiCreds, user_id: e.target.value })} className="p-2 border rounded-lg text-sm" />
                <input type="text" placeholder="Profile ID" value={tiCreds.profile_id} onChange={(e) => setTiCreds({ ...tiCreds, profile_id: e.target.value })} className="p-2 border rounded-lg text-sm" />
                <input type="password" placeholder="API Key" value={tiCreds.api_key} onChange={(e) => setTiCreds({ ...tiCreds, api_key: e.target.value })} className="p-2 border rounded-lg text-sm" />
              </div>
            </div>

            <div className="p-4 bg-white border-2 border-indigo-200 rounded-xl space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-indigo-950">3. Meta WhatsApp Cloud API &amp; Auto-Translation</h3>
                  <p className="text-[11px] text-slate-600">Buyer normal WhatsApp पर किसी भी भाषा में भेजेगा — आपको आपकी चुनी भाषा में दिखेगा।</p>
                </div>
                <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={waCreds.is_enabled} onChange={(e) => setWaCreds({ ...waCreds, is_enabled: e.target.checked })} /> Enable Auto-Reply</label>
              </div>

              <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 space-y-1.5">
                <label className="text-xs font-semibold text-indigo-900 block">My Preferred Language (Seller की भाषा)</label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="w-full sm:w-64 p-2 border border-indigo-200 rounded-lg text-sm bg-white font-medium"
                >
                  {LANG_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">Meta Webhook Callback URL</label>
                <div className="flex gap-2">
                  <input type="text" readOnly value={metaWebhookUrl} className="w-full p-2 text-xs bg-slate-50 border rounded-lg font-mono" />
                  <button type="button" onClick={() => navigator.clipboard.writeText(metaWebhookUrl)} className="px-3 py-2 bg-indigo-700 text-white text-xs font-semibold rounded-lg shrink-0">Copy</button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input type="text" placeholder="Phone Number ID" value={waCreds.phone_number_id} onChange={(e) => setWaCreds({ ...waCreds, phone_number_id: e.target.value })} className="p-2 border rounded-lg text-sm" />
                <input type="password" placeholder="Permanent Access Token" value={waCreds.access_token} onChange={(e) => setWaCreds({ ...waCreds, access_token: e.target.value })} className="p-2 border rounded-lg text-sm" />
                <input type="text" placeholder="Approved Template Name" value={waCreds.template_name} onChange={(e) => setWaCreds({ ...waCreds, template_name: e.target.value })} className="p-2 border rounded-lg text-sm" />
              </div>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-sm">
              <h3 className="font-semibold">4. कंपनी व AI प्रोडक्ट जानकारी</h3>
              <input type="text" placeholder="Company Name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full p-2 border rounded-lg text-sm" />
              <textarea rows={4} placeholder="यहाँ अपने प्रोडक्ट्स, शुरुआती कीमत (MOQ), डिलीवरी शहर और GST की जानकारी लिखें..." value={aiContext} onChange={(e) => setAiContext(e.target.value)} className="w-full p-2 border rounded-lg text-sm" />
            </div>

            <div className="flex items-center gap-4">
              <button type="submit" disabled={saving} className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50">{saving ? 'Saving...' : 'Save All Settings'}</button>
              {statusMsg && <span className="text-sm text-emerald-700 font-medium">{statusMsg}</span>}
            </div>
          </form>
        )}

        {/* ================= 2-WAY BILINGUAL REPLY MODAL ================= */}
        {replyLead && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between gap-2 border-b pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    🌐 2-Way AI WhatsApp Reply — {replyLead.buyer_name || 'Buyer'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {replyLead.buyer_phone || 'No phone'} · Product: {replyLead.product_name || '-'}
                  </p>
                </div>
                <button onClick={() => setReplyLead(null)} className="px-2.5 py-1 bg-slate-100 rounded-lg text-xs font-semibold">Close</button>
              </div>

              {/* Latest Buyer Message */}
              {(replyLead.translated_message || replyLead.original_message) && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                  {replyLead.translated_message && (
                    <div><strong className="text-indigo-700">Buyer ({langLabel(preferredLanguage)}):</strong> {replyLead.translated_message}</div>
                  )}
                  {replyLead.original_message && replyLead.original_message !== replyLead.translated_message && (
                    <div className="text-slate-500"><strong>Original ({langLabel(replyLead.buyer_lang)}):</strong> {replyLead.original_message}</div>
                  )}
                </div>
              )}

              {/* Message History */}
              {replyHistory.length > 0 && (
                <div className="max-h-44 overflow-y-auto space-y-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  {replyHistory.map((m) => {
                    const isOut = m.direction === 'outbound';
                    return (
                      <div key={m.id} className={`p-2 rounded-lg text-xs ${isOut ? 'bg-indigo-600 text-white ml-6' : 'bg-white border border-slate-200 mr-6'}`}>
                        <div className="font-semibold text-[10px] opacity-80 mb-0.5">
                          {isOut ? `You (${langLabel(preferredLanguage)} → ${langLabel(m.buyer_lang)})` : `Buyer (${langLabel(m.buyer_lang)})`}
                        </div>
                        <div>
                          {isOut
                            ? (m.original_text || m.message_text || m.reply_text || m.body || m.content || m.text || 'Message sent')
                            : (m.translated_text || m.original_text || m.message_text || m.body || m.content || m.text || 'Message received')}
                        </div>
                        {m.translated_text && m.original_text && m.translated_text !== m.original_text && (
                          <div className="text-[10px] opacity-80 mt-0.5">
                            {isOut ? `Sent: ${m.translated_text}` : `Orig: ${m.original_text}`}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Reply Form */}
              <form onSubmit={handleSendBilingualReply} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-700">Your Language: <strong>{langLabel(preferredLanguage)}</strong></span>
                  <label className="flex items-center gap-1.5">
                    <span className="text-slate-600">Send in:</span>
                    <select
                      value={replyTargetLang}
                      onChange={(e) => setReplyTargetLang(e.target.value)}
                      className="p-1.5 border rounded-lg text-xs bg-white font-semibold"
                    >
                      {LANG_OPTIONS.map((opt) => (
                        <option key={opt.code} value={opt.code}>{opt.label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <textarea
                  rows={3}
                  required
                  placeholder={`${langLabel(preferredLanguage)} में अपना जवाब लिखें — AI उसे ${langLabel(replyTargetLang)} में translate करके WhatsApp पर भेज देगा...`}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-sm"
                />

                {replyTranslated && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                    <div className="font-semibold">Translated ({langLabel(replyTargetLang)}):</div>
                    <div>{replyTranslated}</div>
                    <button
                      type="button"
                      onClick={() => openWhatsAppChat(replyLead.buyer_phone, replyTranslated)}
                      className="text-[11px] font-bold text-green-700 underline"
                    >
                      <span className="sm:hidden">Open in WhatsApp ↗</span>
                      <span className="hidden sm:inline">Open in WhatsApp (wa.me) ↗</span>
                    </button>
                  </div>
                )}

                {replyMsg && (
                  <div className={`text-xs font-medium ${replyMsg.startsWith('Error:') ? 'text-red-600' : 'text-emerald-700'}`}>
                    {replyMsg}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={replySending || !replyText.trim()}
                    className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {replySending ? 'Translating & Sending...' : `Translate & Send (${langLabel(replyTargetLang)})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => openWhatsAppChat(replyLead.buyer_phone, replyTranslated || replyText || leadMsg(replyLead))}
                    className="px-3.5 py-2.5 bg-green-600 text-white rounded-xl text-xs font-bold hover:bg-green-700"
                  >
                    <span className="sm:hidden">WhatsApp</span>
                    <span className="hidden sm:inline">wa.me</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Plans Modal (New Year 2027 Offer) */}
        {showPlansModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Plans &amp; New Year 2027 Offer</h2>
                  <p className="text-xs text-amber-700 font-medium">33% OFF — Valid till 15 Jan 2027</p>
                </div>
                <button onClick={() => setShowPlansModal(false)} className="px-3 py-1 bg-slate-100 rounded-lg text-sm">Close</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 border rounded-xl bg-amber-50/60 space-y-2">
                  <div className="font-bold text-amber-800">7 Days Free Trial</div>
                  <div className="text-2xl font-bold">₹0</div>
                  <ul className="text-xs text-slate-700 space-y-1">
                    <li>• 1 User Seat</li>
                    <li>• IndiaMART / BS SANGNEX Sync</li>
                    <li>• Gemini AI Auto-Reply</li>
                    <li>• Voice AI Demo</li>
                  </ul>
                </div>
                <div className="p-4 border rounded-xl bg-blue-50/50 space-y-2">
                  <div className="font-bold text-blue-800">Basic Plan (33% OFF)</div>
                  <div className="text-xs text-slate-400 line-through">₹1,499 + 18% GST/mo</div>
                  <div className="text-2xl font-bold">₹999<span className="text-xs font-normal"> + GST/mo</span></div>
                  <ul className="text-xs text-slate-700 space-y-1">
                    <li>• 1 User Seat</li>
                    <li>• IndiaMART + TradeIndia + BS SANGNEX</li>
                    <li>• GST PDF Auto-Quotations</li>
                    <li>• 1-Click WhatsApp &amp; Email</li>
                  </ul>
                </div>
                <div className="p-4 border-2 border-emerald-500 rounded-xl bg-emerald-50/50 space-y-2">
                  <div className="font-bold text-emerald-800">Pro Plan (Best Value)</div>
                  <div className="text-xs text-slate-400 line-through">₹2,999 + 18% GST/mo</div>
                  <div className="text-2xl font-bold">₹1,999<span className="text-xs font-normal"> + GST/mo</span></div>
                  <ul className="text-xs text-slate-700 space-y-1">
                    <li>• Up to 5 Team Seats</li>
                    <li>• Everything in Basic Plan</li>
                    <li>• Unlimited 11-Language Voice AI</li>
                    <li>• 2-Way Live Translator &amp; Priority Support</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
