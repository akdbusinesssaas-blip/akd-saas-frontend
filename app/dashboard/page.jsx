'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import UpgradeButton from '@/components/UpgradeButton';
import PdfBrandingUploader from '@/components/PdfBrandingUploader';
import CoreCrmWorkspace from '@/components/CoreCrmWorkspace';
const UNIT_OPTIONS = ['kg', 'gm', 'mtr', 'pcs', 'box', 'ton', 'ltr', 'ft', 'roll', 'set', 'pkt'];
const BRAND_FOOTER = '⚡ _Powered by BS Sangnex AI CRM_';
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
function appendBrandFooter(text) {
const clean = String(text || '').trim();
if (!clean) return BRAND_FOOTER;
if (clean.includes('BS Sangnex AI CRM')) return clean;
return `${clean}\n\n${BRAND_FOOTER}`;
}
const VOICE_LANG_MAP = {
  hi: 'hi-IN', hinglish: 'hi-IN', en: 'en-IN', ta: 'ta-IN', te: 'te-IN',
  kn: 'kn-IN', ml: 'ml-IN', mr: 'mr-IN', gu: 'gu-IN', bn: 'bn-IN', pa: 'pa-IN'
};
function slugifyCompany(name, fallbackId) {
  const s = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32);
  return s || (fallbackId ? `seller-${String(fallbackId).slice(0, 8)}` : 'my-business');
}
export default function ClientDashboard() {
const [user, setUser] = useState(null);
const [client, setClient] = useState(null);
const [activeTab, setActiveTab] = useState('leads');
const [leads, setLeads] = useState([]);
const [leadSearch, setLeadSearch] = useState('');
const [sourceFilter, setSourceFilter] = useState('all');
const [leadModalOpen, setLeadModalOpen] = useState(false);
const [editingLeadId, setEditingLeadId] = useState(null);
const [leadSaving, setLeadSaving] = useState(false);
const [leadFormMsg, setLeadFormMsg] = useState('');
const [leadViewFilter, setLeadViewFilter] = useState('today'); // 'all' | 'today' | 'replied' | 'pending_reply' | 'quote_pending' | 'followup_due'
const [leadForm, setLeadForm] = useState({ buyer_name: '', buyer_phone: '', buyer_email: '', product_name: '', source: 'whatsapp', reply_status: 'pending', quote_sent: false, next_follow_up: '', original_message: '' });
const [loading, setLoading] = useState(true);
const [saving, setSaving] = useState(false);
const [statusMsg, setStatusMsg] = useState('');
const [showPlansModal, setShowPlansModal] = useState(false);
const [crmFeatures, setCrmFeatures] = useState(null);
const [showCrmTab, setShowCrmTab] = useState(false);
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
const [aiSpecsLoading, setAiSpecsLoading] = useState(false);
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
// Voice AI Calling Link State (Trial + Paid Only)
const [voiceSlug, setVoiceSlug] = useState('');
const [voiceLang, setVoiceLang] = useState('hi-IN');
const [voiceGreeting, setVoiceGreeting] = useState('');
const [voiceSaving, setVoiceSaving] = useState(false);
const [voiceMsg, setVoiceMsg] = useState('');
const [voiceCopied, setVoiceCopied] = useState(false);
// Voice Transcript & WhatsApp Templates Modal State
const [transcriptLead, setTranscriptLead] = useState(null);
const [transcriptData, setTranscriptData] = useState(null);
const [transcriptLoading, setTranscriptLoading] = useState(false);
const [waTplLead, setWaTplLead] = useState(null);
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
try {
  fetch(`${backendUrl}/api/crm/access?client_id=${encodeURIComponent(clientRow.id)}`)
    .then((r) => r.json())
    .then((j) => {
      if (j?.ok) {
        setCrmFeatures(j.features || null);
        setShowCrmTab(Boolean(j.allowed));
      } else {
        setShowCrmTab(String(clientRow.plan_tier || '').toLowerCase() === 'pro');
      }
    })
    .catch(() => {
      setShowCrmTab(String(clientRow.plan_tier || '').toLowerCase() === 'pro');
    });
} catch {
  setShowCrmTab(String(clientRow.plan_tier || '').toLowerCase() === 'pro');
}
setCompanyName(clientRow.company_name || '');
setAiContext(clientRow.ai_business_context || '');
setPreferredLanguage(clientRow.preferred_language || 'hi');
setCatalog(Array.isArray(clientRow.quotation_catalog) ? clientRow.quotation_catalog : []);
const savedSup = clientRow.supplier_details || {};
setSupplierDetails({
...savedSup,
contact_person: savedSup.contact_person || authUser.user_metadata?.full_name || '',
gst: savedSup.gst || '',
phone: savedSup.phone || authUser.user_metadata?.phone || '',
email: savedSup.email || authUser.email || '',
address: savedSup.address || '',
});
await Promise.all([loadIntegrations(clientRow.id), loadLeads(clientRow.id), loadVoiceSeller(clientRow)]);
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
if (!digits) { alert('Please enter a valid buyer phone number first.'); return; }
const formatted = digits.length === 10 ? `91${digits}` : digits;
const text = encodeURIComponent(appendBrandFooter(message || ''));
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
if (isMobile) {
window.location.href = `whatsapp://send?phone=${formatted}&text=${text}`;
} else {
window.open(`https://wa.me/${formatted}?text=${text}`, '_blank', 'noopener,noreferrer');
}
}
function openAddLeadModal() {
setEditingLeadId(null);
setLeadForm({ buyer_name: '', buyer_phone: '', buyer_email: '', product_name: '', source: 'whatsapp', reply_status: 'pending', quote_sent: false, next_follow_up: '', original_message: '' });
setLeadFormMsg('');
setLeadModalOpen(true);
}
function openEditLeadModal(lead) {
setEditingLeadId(lead.id);
setLeadForm({
buyer_name: lead.buyer_name || '',
buyer_phone: lead.buyer_phone || '',
buyer_email: lead.buyer_email || '',
product_name: lead.product_name || '',
source: (lead.source || 'other').toLowerCase(),
reply_status: lead.reply_status || 'pending',
quote_sent: Boolean(lead.quote_sent),
next_follow_up: lead.next_follow_up ? String(lead.next_follow_up).slice(0, 10) : '',
original_message: lead.original_message || lead.translated_message || '',
});
setLeadFormMsg('');
setLeadModalOpen(true);
}
async function handleSaveManualLead(e) {
e.preventDefault();
if (!client) return;
if (!leadForm.buyer_name.trim() && !leadForm.buyer_phone.trim()) {
setLeadFormMsg('Please enter buyer name or phone number.');
return;
}
setLeadSaving(true);
setLeadFormMsg('');
const payload = {
buyer_name: leadForm.buyer_name.trim() || 'Buyer',
buyer_phone: leadForm.buyer_phone.trim(),
buyer_email: leadForm.buyer_email.trim(),
product_name: leadForm.product_name.trim() || '-',
source: leadForm.source || 'other',
reply_status: leadForm.reply_status || 'pending',
quote_sent: Boolean(leadForm.quote_sent),
next_follow_up: leadForm.next_follow_up || null,
original_message: leadForm.original_message.trim(),
translated_message: leadForm.original_message.trim(),
};
try {
if (editingLeadId) {
const { error } = await supabase.from('leads').update(payload).eq('id', editingLeadId).eq('client_id', client.id);
if (error) throw error;
setStatusMsg('Lead updated successfully!');
} else {
const { error } = await supabase.from('leads').insert({ ...payload, client_id: client.id, buyer_lang: preferredLanguage || 'en' });
if (error) throw error;
setStatusMsg('New lead added successfully!');
}
setLeadModalOpen(false);
await loadLeads(client.id);
} catch (err) {
setLeadFormMsg(`Error: ${err.message}`);
} finally {
setLeadSaving(false);
}
}
function prefillQuoteFromLead(lead) {
setQuoteBuyerName(lead.buyer_name && lead.buyer_name !== 'WhatsApp Visitor' ? lead.buyer_name : '');
setQuoteBuyerPhone(lead.buyer_phone || '');
setQuoteBuyerEmail(lead.buyer_email || '');
setQuoteActionMsg(`Loaded buyer from lead (${lead.product_name || 'Product'}) — select products below to generate a quotation.`);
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
throw new Error(data.error || 'Could not send reply. Check Meta WhatsApp Cloud API settings.');
}
if (data.mode === 'manual') {
setReplyMsg(`✅ Translated to ${langLabel(replyTargetLang)} (Manual Mode). Tap "Open in WhatsApp ↗" below to send.`);
} else {
setReplyMsg(`✅ Translated to ${langLabel(replyTargetLang)} and sent on WhatsApp!`);
}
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
setSupplierMsg(error ? `Error: ${error.message}` : 'Supplier details saved!');
}
async function handleAiFillSpecs() {
if (!newItem.product_name.trim()) { setCatalogMsg('Please enter a Product Name first, then tap AI Auto-Fill.'); return; }
setAiSpecsLoading(true);
setCatalogMsg('');
try {
const res = await fetch(`${backendUrl}/api/ai/generate-specs`, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({
productName: newItem.product_name.trim(),
unit: newItem.unit,
hint: newItem.specifications_text.trim(),
}),
});
const data = await res.json().catch(() => ({}));
if (!res.ok || !Array.isArray(data.specifications)) {
throw new Error(data.error || 'Could not generate AI specifications.');
}
setNewItem((prev) => ({
...prev,
specifications_text: data.specifications.join('\n'),
gst_rate: prev.gst_rate === '' || prev.gst_rate == null ? String(data.suggested_gst_rate ?? 18) : prev.gst_rate,
}));
setCatalogMsg(`✨ AI filled ${data.specifications.length} specifications. Review and tap "+ Add & Save Product".`);
} catch (err) {
setCatalogMsg(`Error: ${err.message}`);
} finally {
setAiSpecsLoading(false);
}
}
async function handleAddCatalogItem() {
if (!newItem.product_name.trim() || newItem.price === '') { setCatalogMsg('Please enter Product Name and Base Price.'); return; }
if (catalog.length >= 1000) { setCatalogMsg('Maximum limit is 1,000 products.'); return; }
if (parsedSpecs.length > 50) { setCatalogMsg('Maximum limit is 50 specifications per product.'); return; }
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
const ok = await persistCatalog([...catalog, itemToAdd], 'Product added and saved!');
if (ok) setNewItem({ product_name: '', specifications_text: '', price: '', gst_rate: '', unit: newItem.unit });
}
async function handleRemoveCatalogItem(idx, itemId) {
const ok = await persistCatalog(catalog.filter((_, i) => i !== idx), 'Product removed and saved.');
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
function buildQuotationWhatsAppText(pdfUrl = '') {
const lines = selectedItems.map((i, idx) => `${idx + 1}. ${i.product_name} | Qty: ${i.qty} ${i.unit} | Rate: Rs.${Number(i.price || 0).toFixed(2)} + ${i.gst_rate}% GST = Rs.${i.lineTotal.toFixed(2)}`);
return [
`Namaste ${quoteBuyerName.trim() || 'Sir/Madam'},`,
`Official Quotation from *${companyName || 'Our Company'}*`,
quoteBuyerCompany.trim() ? `Buyer: ${quoteBuyerCompany.trim()}` : '',
'', ...lines, '',
`Base Total: Rs.${summaryBase.toFixed(2)}`,
`Total GST: Rs.${summaryGst.toFixed(2)}`,
`*Grand Total (Incl. GST): Rs.${summaryGrand.toFixed(2)}*`, '',
pdfUrl ? `📄 *Download Quotation PDF:* ${pdfUrl}` : '',
'Note: Loading / Forwarding / Transportation charges extra as actual.',
supplierDetails.phone ? `Contact: ${supplierDetails.phone}` : '',
].filter((l) => l !== '').join('\n');
}
async function handleSendQuotationWhatsApp() {
if (selectedItems.length === 0) { setQuoteActionMsg('Please select at least 1 product.'); return; }
if (!quoteBuyerPhone.trim()) { setQuoteActionMsg('Please enter buyer contact number.'); return; }
setQuoteBusy(true);
setQuoteActionMsg('Preparing PDF download link...');
let pdfUrl = '';
try {
const res = await fetch(`${backendUrl}/api/quotation/generate`, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({
clientId: client.id, supplier: supplierDetails,
buyerCompany: quoteBuyerCompany.trim(), buyerName: quoteBuyerName.trim() || 'Valued Buyer',
buyerGst: quoteBuyerGst.trim(), buyerPhone: quoteBuyerPhone.trim(),
buyerEmail: quoteBuyerEmail.trim(), supplierEmail: supplierDetails.email.trim(),
sendEmail: false, mode: 'pdf_link', items: selectedItems,
}),
});
if (res.ok) {
const d = await res.json();
pdfUrl = d?.pdfUrl || '';
}
} catch (_e) { /* continue with text message */ }
finally { setQuoteBusy(false); }
openWhatsAppChat(quoteBuyerPhone.trim(), buildQuotationWhatsAppText(pdfUrl));
setQuoteActionMsg(pdfUrl ? 'Opening WhatsApp with PDF link!' : 'Opening WhatsApp chat!');
}
async function handleSharePdfWhatsApp() {
if (selectedItems.length === 0) { setQuoteActionMsg('Please select at least 1 product.'); return; }
setQuoteBusy(true);
setQuoteActionMsg('Generating PDF quotation...');
try {
const res = await fetch(`${backendUrl}/api/quotation/generate`, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({
clientId: client.id, supplier: supplierDetails,
buyerCompany: quoteBuyerCompany.trim(), buyerName: quoteBuyerName.trim() || 'Valued Buyer',
buyerGst: quoteBuyerGst.trim(), buyerPhone: quoteBuyerPhone.trim(),
buyerEmail: quoteBuyerEmail.trim(), supplierEmail: supplierDetails.email.trim(),
sendEmail: false, mode: 'pdf', items: selectedItems,
}),
});
if (!res.ok) throw new Error('Could not generate quotation PDF.');
const blob = await res.blob();
const filename = `Quotation-${(companyName || 'BS_Sangnex').replace(/\s+/g, '_')}.pdf`;
const pdfFile = new File([blob], filename, { type: 'application/pdf' });
if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
await navigator.share({
title: filename,
text: appendBrandFooter(buildQuotationWhatsAppText('')),
files: [pdfFile],
});
setQuoteActionMsg('PDF opened in share sheet!');
} else {
const url = window.URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url; a.download = filename;
document.body.appendChild(a); a.click(); a.remove();
window.URL.revokeObjectURL(url);
setQuoteActionMsg('File sharing is not supported in this browser — PDF downloaded so you can attach it in WhatsApp.');
}
} catch (err) {
if (err?.name !== 'AbortError') setQuoteActionMsg(`Error: ${err.message}`);
} finally {
setQuoteBusy(false);
}
}
async function handleGenerateQuotation(sendEmail) {
if (selectedItems.length === 0) { setQuoteActionMsg('Please select at least 1 product.'); return; }
if (sendEmail && !quoteBuyerEmail.trim() && !supplierDetails.email.trim()) { setQuoteActionMsg('Please enter a buyer or supplier email address.'); return; }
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
if (!res.ok) { const e = ct.includes('application/json') ? await res.json() : {}; throw new Error(e.error || 'Could not generate quotation.'); }
if (ct.includes('application/pdf')) {
const url = window.URL.createObjectURL(await res.blob());
const a = document.createElement('a');
a.href = url;
a.download = `Quotation-${(companyName || 'BS_Sangnex').replace(/\s+/g, '_')}.pdf`;
document.body.appendChild(a); a.click(); a.remove();
window.URL.revokeObjectURL(url);
setQuoteActionMsg('PDF quotation downloaded!');
} else {
const data = await res.json();
setQuoteActionMsg(data.message || 'Quotation email sent successfully!');
}
} catch (err) {
setQuoteActionMsg(`Error: ${err.message}`);
} finally {
setQuoteBusy(false);
}
}
async function loadVoiceSeller(clientRow) {
if (!clientRow?.id) return;
try {
const { data } = await supabase
.from('voice_sellers')
.select('id, language, greeting')
.eq('client_id', clientRow.id)
.order('created_at', { ascending: true })
.limit(1)
.maybeSingle();
if (data) {
setVoiceSlug(data.id || slugifyCompany(clientRow.company_name, clientRow.id));
setVoiceLang(data.language || VOICE_LANG_MAP[clientRow.preferred_language] || 'hi-IN');
setVoiceGreeting(data.greeting || `Namaste! ${clientRow.company_name || 'BS Sangnex'} mein aapka swagat hai. Aapko kaunsa product chahiye?`);
} else {
setVoiceSlug(slugifyCompany(clientRow.company_name, clientRow.id));
setVoiceLang(VOICE_LANG_MAP[clientRow.preferred_language] || 'hi-IN');
setVoiceGreeting(`Namaste! ${clientRow.company_name || 'BS Sangnex'} mein aapka swagat hai. Aapko kaunsa product chahiye?`);
}
} catch (_) {}
}
async function handleSaveVoiceAI() {
if (!client?.id) return;
const isPaid = client.plan_tier === 'basic' || client.plan_tier === 'pro';
const tDays = client.created_at ? Math.max(0, 7 - Math.floor((Date.now() - new Date(client.created_at).getTime()) / 86400000)) : 7;
if (!isPaid && !(client.plan_tier === 'trial' && tDays > 0)) {
setShowPlansModal(true);
return;
}
const cleanSlug = slugifyCompany(voiceSlug || companyName, client.id);
setVoiceSlug(cleanSlug);
setVoiceSaving(true);
setVoiceMsg('');
try {
const { error } = await supabase.from('voice_sellers').upsert({
id: cleanSlug,
client_id: client.id,
company_name: companyName || client.company_name || 'BS Sangnex Seller',
mobile: supplierDetails?.phone || user?.user_metadata?.phone || '',
plan: client.plan_tier === 'pro' ? 'pro' : client.plan_tier === 'basic' ? 'smart' : 'free',
language: voiceLang || 'hi-IN',
greeting: voiceGreeting.trim() || `Namaste! ${companyName || client.company_name || 'BS Sangnex'} mein aapka swagat hai.`
}, { onConflict: 'id' });
if (error) throw error;
setVoiceMsg('Voice AI link saved & live!');
} catch (err) {
setVoiceMsg(`Error: ${err.message}`);
} finally {
setVoiceSaving(false);
}
}
function isVoiceLead(lead) {
const s = String(lead?.source || '').toLowerCase();
const t = String(lead?.translated_message || '');
return s === 'voice_ai' || t.includes('[WEB_AI') || t.includes('[PLIVO');
}
async function openTranscriptModal(lead) {
setTranscriptLead(lead);
setTranscriptData(null);
setTranscriptLoading(true);
try {
const { data: sellers } = await supabase
.from('voice_sellers')
.select('id')
.eq('client_id', client.id);
const sellerIds = (sellers || []).map((x) => x.id).filter(Boolean);
const phoneClean = String(lead?.buyer_phone || '').replace(/\D/g, '').slice(-10);
let query = supabase
.from('voice_call_logs')
.select('id, seller_id, caller_name, caller_phone, channel, duration_sec, summary, transcript, created_at')
.order('created_at', { ascending: false })
.limit(1);
if (sellerIds.length > 0) query = query.in('seller_id', sellerIds);
if (phoneClean) query = query.ilike('caller_phone', `%${phoneClean}%`);
const { data } = await query;
setTranscriptData(data?.[0] || null);
} catch (_) {
setTranscriptData(null);
} finally {
setTranscriptLoading(false);
}
}
function getWaTemplates(lead) {
const buyer = lead?.buyer_name || 'Sir/Madam';
const prod = (lead?.product_name || 'your enquiry').slice(0, 80);
const comp = companyName || client?.company_name || 'our company';
return [
{
title: 'Quotation Ready',
text: appendBrandFooter(`Namaste ${buyer}, thank you for contacting ${comp} regarding ${prod}. We are preparing your best quotation. Please confirm exact quantity & delivery city.`)
},
{
title: 'Follow-Up',
text: appendBrandFooter(`Namaste ${buyer}, just following up from ${comp} on your enquiry for ${prod}. Do you need updated pricing or sample details?`)
},
{
title: 'Payment Reminder',
text: appendBrandFooter(`Namaste ${buyer}, gentle reminder from ${comp} regarding pending payment for ${prod}. Please share the payment screenshot once completed.`)
}
];
}
async function handleSaveSettings(e) {
e.preventDefault();
if (!client) return;
setSaving(true);
setStatusMsg('');
try {
await supabase.from('clients').update({ company_name: companyName, ai_business_context: aiContext, preferred_language: preferredLanguage }).eq('id', client.id);
await supabase.from('integrations').upsert({ client_id: client.id, provider: 'tradeindia', is_enabled: tiCreds.is_enabled, credentials: { api_url: tiCreds.api_url, user_id: tiCreds.user_id, profile_id: tiCreds.profile_id, api_key: tiCreds.api_key } }, { onConflict: 'client_id,provider' });
await supabase.from('integrations').upsert({ client_id: client.id, provider: 'whatsapp', is_enabled: waCreds.is_enabled, credentials: { phone_number_id: waCreds.phone_number_id, access_token: waCreds.access_token, template_name: waCreds.template_name } }, { onConflict: 'client_id,provider' });
setClient((prev) => (prev ? { ...prev, preferred_language: preferredLanguage } : prev));
setStatusMsg('Settings saved successfully!');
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
<p className="text-gray-700">Please sign in first.</p>
<Link href="/login" className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">Go to Sign In</Link>
</div>
);
}
const trialDaysLeft = client?.created_at ? Math.max(0, 7 - Math.floor((Date.now() - new Date(client.created_at).getTime()) / 86400000)) : 7;
const activePlanLabel = client?.plan_tier === 'pro' ? 'PRO Plan (5 Seats)' : client?.plan_tier === 'basic' ? 'BASIC Plan (1 Seat)' : `7-Day Trial (${trialDaysLeft} Days Left)`;
const isPaidPlan = client?.plan_tier === 'basic' || client?.plan_tier === 'pro';
const isActiveTrial = client?.plan_tier === 'trial' && trialDaysLeft > 0;
const canUseVoiceAI = isPaidPlan || isActiveTrial;
const activeVoiceSlug = slugifyCompany(voiceSlug || companyName, client?.id);
const voiceLinkUrl = `https://bssangnex.info/voice/?seller=${activeVoiceSlug}`;
const voiceWaShareText = encodeURIComponent(`Namaste! Welcome to ${companyName || client?.company_name || 'our store'}. Give your enquiry by voice in 11 Indian languages:\n${voiceLinkUrl}\n\n⚡ _Powered by BS Sangnex AI CRM_`);
const todayStr = new Date().toDateString();
const todayISO = new Date().toLocaleDateString('en-CA');
const todayLeadsCount = leads.filter((l) => new Date(l.created_at).toDateString() === todayStr).length;
const sentRepliesCount = leads.filter((l) => l.reply_status === 'sent').length;
const pendingReplyCount = leads.filter((l) => l.reply_status !== 'sent').length;
const quotePendingCount = leads.filter((l) => !l.quote_sent).length;
const followUpDueCount = leads.filter((l) => l.next_follow_up && String(l.next_follow_up).slice(0, 10) <= todayISO).length;
const uniqueSources = Array.from(new Set(leads.map((l) => (l.source || '').toUpperCase()).filter(Boolean)));
const formatFollowUp = (d) => {
if (!d) return '';
const iso = String(d).slice(0, 10);
if (iso === todayISO) return 'Today';
const dt = new Date(iso + 'T00:00:00');
const label = Number.isNaN(dt.getTime()) ? iso : dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
return iso < todayISO ? `Overdue (${label})` : label;
};
const filteredLeads = leads.filter((l) => {
const q = leadSearch.trim().toLowerCase();
const matchSearch = !q || (l.buyer_name || '').toLowerCase().includes(q) || (l.buyer_phone || '').toLowerCase().includes(q) || (l.product_name || '').toLowerCase().includes(q) || (l.translated_message || '').toLowerCase().includes(q) || (l.original_message || '').toLowerCase().includes(q);
const matchSource = sourceFilter === 'all' || (l.source || '').toUpperCase() === sourceFilter;
let matchView = true;
if (leadViewFilter === 'today') matchView = new Date(l.created_at).toDateString() === todayStr;
else if (leadViewFilter === 'replied') matchView = l.reply_status === 'sent';
else if (leadViewFilter === 'pending_reply') matchView = l.reply_status !== 'sent';
else if (leadViewFilter === 'quote_pending') matchView = !l.quote_sent;
else if (leadViewFilter === 'followup_due') matchView = Boolean(l.next_follow_up && String(l.next_follow_up).slice(0, 10) <= todayISO);
return matchSearch && matchSource && matchView;
});
const getInitials = (name = '') => {
const parts = String(name || 'BS').trim().split(/\s+/).filter(Boolean);
return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase() || 'BS';
};
const sourceBadgeClass = (src = '') => {
const s = String(src || '').toLowerCase();
if (s === 'whatsapp') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
if (s === 'email') return 'bg-amber-50 text-amber-700 border-amber-200';
if (s === 'reference') return 'bg-purple-50 text-purple-700 border-purple-200';
if (s === 'indiamart') return 'bg-blue-50 text-blue-700 border-blue-200';
if (s === 'tradeindia') return 'bg-sky-50 text-sky-700 border-sky-200';
if (s === 'bssangnex') return 'bg-teal-50 text-teal-700 border-teal-200';
return 'bg-slate-100 text-slate-700 border-slate-200';
};
const leadMsg = (lead) =>
`Namaste ${lead.buyer_name || 'Sir/Madam'}, thank you for your enquiry for ${lead.product_name || 'our product'} at ${companyName || 'our company'}. Please share required quantity so we can send you our best PDF quotation.\n\nNote: Applicable GST & Loading/Forwarding/Transportation charges extra as actual.`;
return (
<div className="min-h-screen bg-[#f4f6fb]">
<div className="max-w-6xl mx-auto p-3 sm:p-6 space-y-4">
{/* Modern Sticky Top Shell */}
<div className="bg-white/95 backdrop-blur border border-slate-200/80 rounded-2xl p-3.5 sm:p-4 shadow-sm space-y-3">
<div className="flex items-start justify-between gap-3">
<div className="flex items-center gap-3 min-w-0">
<div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm">
{getInitials(companyName || 'BS')}
</div>
<div className="min-w-0">
<h1 className="text-base sm:text-xl font-extrabold text-slate-900 truncate leading-tight">{companyName || 'My Company'}</h1>
<div className="flex items-center gap-1.5 flex-wrap mt-1">
<button type="button" onClick={() => setShowPlansModal(true)} className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide uppercase cursor-pointer hover:opacity-80 ${client?.plan_tier === 'pro' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : client?.plan_tier === 'basic' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}`}>
{activePlanLabel}
</button>
<span className="text-[11px] text-slate-400 truncate hidden sm:inline">{user.email}</span>
</div>
</div>
</div>
<div className="flex items-center gap-1.5 shrink-0">
<a href="/voice/" className="px-2.5 py-1.5 bg-emerald-600 text-white rounded-lg text-[11px] font-semibold hover:bg-emerald-700 whitespace-nowrap">🎤 Voice</a>
<button type="button" onClick={() => setShowPlansModal(true)} className="px-2.5 py-1.5 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold hover:bg-slate-50">Plans</button>
<button type="button" onClick={handleLogout} className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-500 hover:bg-slate-50">Logout</button>
</div>
</div>

{/* Compact Email + Language Strip */}
<div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
<span className="truncate">{user.email}</span>
<label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-semibold shrink-0">
<span>🌐</span>
<select
aria-label="My Preferred Language"
value={preferredLanguage}
onChange={(e) => handleQuickLanguageChange(e.target.value)}
className="bg-transparent text-[11px] font-semibold text-slate-700 focus:outline-none cursor-pointer"
>
{LANG_OPTIONS.map((opt) => (
<option key={opt.code} value={opt.code}>{opt.label}</option>
))}
</select>
</label>
</div>

{/* Single-Row 3-Column Segmented Tab Bar */}
<div className={`grid ${showCrmTab ? 'grid-cols-4' : 'grid-cols-3'} gap-1 p-1 bg-slate-100 rounded-xl`}>
<button type="button" onClick={() => setActiveTab('leads')} className={`py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition text-center whitespace-nowrap ${activeTab === 'leads' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
Leads <span className="ml-0.5 text-[10px] font-semibold opacity-75">({leads.length})</span>
</button>
<button type="button" onClick={() => setActiveTab('quotation')} className={`py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition text-center whitespace-nowrap ${activeTab === 'quotation' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
Quotes <span className="ml-0.5 text-[10px] font-semibold opacity-75">({catalog.length})</span>
</button>
{showCrmTab && (
<button type="button" onClick={() => setActiveTab('crm')} className={`py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition text-center whitespace-nowrap ${activeTab === 'crm' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
CRM Pro
</button>
)}
<button type="button" onClick={() => setActiveTab('settings')} className={`py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition text-center whitespace-nowrap ${activeTab === 'settings' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
Settings
</button>
</div>
{statusMsg && (
<div className={`text-xs font-medium px-3 py-2 rounded-xl ${statusMsg.startsWith('Error:') ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
{statusMsg}
</div>
)}
</div>

{/* Refined New Year Offer Strip (Trial / Basic only) */}
{client?.plan_tier !== 'pro' && (
<div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm border border-indigo-900/60">
<div className="space-y-1">
<span className="inline-block px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-bold tracking-wider uppercase border border-amber-400/30">
New Year Offer · Till 15 Jan 2027
</span>
<div className="text-xs sm:text-sm text-slate-100">
Basic <strong className="text-white">₹999+GST</strong> <span className="line-through text-slate-400 text-[11px]">₹1,499</span> · Pro <strong className="text-white">₹1,999+GST</strong> <span className="line-through text-slate-400 text-[11px]">₹2,999</span> + 11-Language Voice AI
</div>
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
{/* 4 Clickable Icon-Badged KPI Cards */}
<div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
<button type="button" onClick={() => setLeadViewFilter('today')} className={`text-left bg-white rounded-2xl p-3.5 sm:p-4 shadow-sm hover:shadow transition flex items-start justify-between gap-2 border-2 ${leadViewFilter === 'today' ? 'border-blue-600 ring-2 ring-blue-600/15' : 'border-slate-200/80'}`}>
<div>
<div className="text-[11px] font-semibold text-slate-500">Today&apos;s Leads</div>
<div className="text-2xl font-extrabold text-blue-700 mt-1">{todayLeadsCount}</div>
<div className="text-[10px] text-slate-400 mt-0.5">Tap to filter today</div>
</div>
<div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-sm shrink-0">⚡</div>
</button>
<button type="button" onClick={() => setLeadViewFilter('replied')} className={`text-left bg-white rounded-2xl p-3.5 sm:p-4 shadow-sm hover:shadow transition flex items-start justify-between gap-2 border-2 ${leadViewFilter === 'replied' ? 'border-emerald-600 ring-2 ring-emerald-600/15' : 'border-slate-200/80'}`}>
<div>
<div className="text-[11px] font-semibold text-slate-500">Replies Sent</div>
<div className="text-2xl font-extrabold text-emerald-600 mt-1">{sentRepliesCount}</div>
<div className="text-[10px] text-slate-400 mt-0.5">Tap to view replied</div>
</div>
<div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm shrink-0">✅</div>
</button>
<button type="button" onClick={() => setActiveTab('quotation')} className="text-left bg-white border-2 border-slate-200/80 rounded-2xl p-3.5 sm:p-4 shadow-sm hover:shadow hover:border-indigo-400 transition flex items-start justify-between gap-2">
<div>
<div className="text-[11px] font-semibold text-slate-500">Catalog Items</div>
<div className="text-2xl font-extrabold text-slate-900 mt-1">{catalog.length}<span className="text-xs font-medium text-slate-400">/1000</span></div>
<div className="text-[10px] text-indigo-600 font-semibold mt-0.5">Open Quotes →</div>
</div>
<div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-sm shrink-0">📦</div>
</button>
<button type="button" onClick={() => setLeadViewFilter('all')} className={`text-left bg-white rounded-2xl p-3.5 sm:p-4 shadow-sm hover:shadow transition flex items-start justify-between gap-2 border-2 ${leadViewFilter === 'all' ? 'border-slate-900 ring-2 ring-slate-900/10' : 'border-slate-200/80'}`}>
<div>
<div className="text-[11px] font-semibold text-slate-500">Total Leads</div>
<div className="text-2xl font-extrabold text-slate-900 mt-1">{leads.length}</div>
<div className="text-[10px] text-slate-400 mt-0.5">Tap to view all</div>
</div>
<div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center text-sm shrink-0">👥</div>
</button>
</div>

{/* Quick Pipeline Filter Chips */}
<div className="flex items-center gap-2 overflow-x-auto pb-1">
{[
{ key: 'today', label: `Today (${todayLeadsCount})` },
{ key: 'pending_reply', label: `Reply Pending (${pendingReplyCount})` },
{ key: 'quote_pending', label: `Quote Pending (${quotePendingCount})` },
{ key: 'followup_due', label: `Follow-Up Due (${followUpDueCount})` },
{ key: 'all', label: `All (${leads.length})` },
].map((chip) => (
<button
key={chip.key}
type="button"
onClick={() => setLeadViewFilter(chip.key)}
className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border transition ${leadViewFilter === chip.key ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'}`}
>
{chip.label}
</button>
))}
</div>

{/* Unified Compact Search + Filter + Add Lead Toolbar */}
<div className="bg-white border border-slate-200/80 rounded-2xl p-3 shadow-sm flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
<div className="relative flex-1">
<span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
<input
type="text"
placeholder="Search buyer, phone, product, or notes..."
value={leadSearch}
onChange={(e) => setLeadSearch(e.target.value)}
className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
/>
</div>
<div className="flex items-center gap-2">
<select
value={sourceFilter}
onChange={(e) => setSourceFilter(e.target.value)}
className="flex-1 sm:flex-none px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold bg-slate-50 text-slate-700"
>
<option value="all">All Sources</option>
{uniqueSources.map((src) => <option key={src} value={src}>{src}</option>)}
</select>
<button type="button" onClick={openAddLeadModal} className="px-3.5 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 whitespace-nowrap shadow-sm">
+ Add Lead
</button>
<button type="button" title="Refresh Leads" onClick={() => loadLeads(client.id)} className="px-3 py-2 border border-slate-200 bg-slate-50 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-100 whitespace-nowrap">
↻
</button>
</div>
</div>
{/* Mobile Card View */}
<div className="md:hidden space-y-3">
{filteredLeads.length === 0 ? (
<div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">No leads found.</div>
) : (
filteredLeads.map((lead) => {
const phoneDigits = String(lead.buyer_phone || '').replace(/\D/g, '');
const hasMsg = Boolean(lead.translated_message || lead.original_message);
return (
<div key={lead.id} className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
<div className="flex items-start justify-between gap-2.5">
<div className="flex items-center gap-2.5 min-w-0">
<div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
{getInitials(lead.buyer_name || 'Buyer')}
</div>
<div className="min-w-0">
<div className="font-bold text-sm text-slate-900 flex items-center gap-1.5 flex-wrap leading-tight">
<span className="truncate">{lead.buyer_name || 'Buyer'}</span>
{lead.buyer_lang && (
<span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[9px] font-bold">
{langLabel(lead.buyer_lang)}
</span>
)}
</div>
<div className="text-[11px] text-slate-500 mt-0.5 truncate">{lead.buyer_phone || lead.buyer_email || 'No contact'}</div>
</div>
</div>
<span className={`px-2 py-0.5 rounded-md border text-[9px] font-bold uppercase tracking-wide shrink-0 ${sourceBadgeClass(lead.source)}`}>{lead.source || 'other'}</span>
</div>

<div className="text-sm font-semibold text-slate-800">{lead.product_name || '-'}</div>

{hasMsg && (
<div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs">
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

<div className="flex flex-wrap items-center gap-1.5 text-[10px]">
<span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-bold ${lead.reply_status === 'sent' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : lead.reply_status === 'failed' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}>
{lead.reply_status === 'sent' ? '✅ Reply: Done' : lead.reply_status === 'failed' ? '⚠️ Reply: Failed' : '⏳ Reply: Pending'}
</span>
<span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-bold ${lead.quote_sent ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
{lead.quote_sent ? '📄 Quote: Sent' : '📄 Quote: Pending'}
</span>
<button type="button" onClick={() => openEditLeadModal(lead)} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-bold ${lead.next_follow_up && String(lead.next_follow_up).slice(0, 10) <= todayISO ? 'bg-rose-50 text-rose-700 border-rose-200' : lead.next_follow_up ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
{lead.next_follow_up ? `📅 Follow-Up: ${formatFollowUp(lead.next_follow_up)}` : '📅 Set Follow-Up'}
</button>
</div>
<div className="text-[10px] text-slate-400">Added: {new Date(lead.created_at).toLocaleString('en-IN')}</div>

<div className="space-y-2 pt-1 border-t border-slate-100">
<div className="grid grid-cols-2 gap-2">
<button type="button" onClick={() => openBilingualReplyModal(lead)} className="py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700">🌐 AI Reply</button>
<button type="button" onClick={() => openWhatsAppChat(lead.buyer_phone, leadMsg(lead))} className="py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700">WhatsApp</button>
</div>
<div className="grid grid-cols-3 gap-2">
<a href={phoneDigits ? `tel:${phoneDigits}` : undefined} className="py-1.5 text-center border border-slate-200 bg-white text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50">Call</a>
<button type="button" onClick={() => prefillQuoteFromLead(lead)} className="py-1.5 border border-blue-200 bg-blue-50 text-blue-700 rounded-xl text-xs font-semibold hover:bg-blue-100">Quote</button>
<button type="button" onClick={() => openEditLeadModal(lead)} className="py-1.5 border border-slate-200 bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-100">Edit</button>
</div>
<div className={`grid gap-2 ${isVoiceLead(lead) ? 'grid-cols-2' : 'grid-cols-1'}`}>
{isVoiceLead(lead) && (
<button type="button" onClick={() => openTranscriptModal(lead)} className="py-1.5 border border-purple-200 bg-purple-50 text-purple-800 rounded-xl text-xs font-semibold hover:bg-purple-100">Transcript</button>
)}
<button type="button" onClick={() => setWaTplLead(lead)} className="py-1.5 border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold hover:bg-emerald-100">WA Templates</button>
</div>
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
<tr><td colSpan={6} className="p-6 text-center text-slate-500">No leads found.</td></tr>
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
<td className="p-3"><span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${sourceBadgeClass(lead.source)}`}>{lead.source || 'other'}</span></td>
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
<button type="button" onClick={() => openEditLeadModal(lead)} className="px-2.5 py-1 border border-slate-300 text-slate-700 bg-white rounded-md text-xs font-semibold hover:bg-slate-100">Edit</button>
{isVoiceLead(lead) && (
<button type="button" onClick={() => openTranscriptModal(lead)} className="px-2.5 py-1 bg-purple-700 text-white rounded-md text-xs font-semibold hover:bg-purple-800">Transcript</button>
)}
<button type="button" onClick={() => setWaTplLead(lead)} className="px-2.5 py-1 border border-emerald-300 text-emerald-800 bg-emerald-50 rounded-md text-xs font-semibold hover:bg-emerald-100">Templates</button>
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
<div>• You can add up to <strong>1,000 Products</strong> with up to <strong>50 Specifications</strong> each.</div>
<div>• Set a custom <strong>GST %</strong> per product (defaults to <strong>18% GST</strong> if left blank).</div>
<div>• Every quotation includes: <strong>Loading / Forwarding / Transportation charges extra as actual.</strong></div>
</div>
<div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-sm">
<div className="flex items-center justify-between gap-2">
<h3 className="font-semibold text-sm">Supplier Details (Save Once)</h3>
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
<PdfBrandingUploader
client={client}
supplierDetails={supplierDetails}
setSupplierDetails={setSupplierDetails}
/>
</div>
<div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-sm">
<h3 className="font-semibold text-sm">Add New Product ({catalog.length}/1000 Products)</h3>
<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
<input type="text" placeholder="Product Name (e.g. Corrugated Box)" value={newItem.product_name} onChange={(e) => setNewItem({ ...newItem, product_name: e.target.value })} className="p-2.5 border rounded-lg text-sm" />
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
<label className="text-xs font-medium text-slate-600">Specifications (1 per line)</label>
<div className="flex items-center gap-2">
<button type="button" disabled={aiSpecsLoading || !newItem.product_name.trim()} onClick={handleAiFillSpecs} className="px-2.5 py-1 bg-indigo-600 text-white text-[11px] font-semibold rounded-md hover:bg-indigo-700 disabled:opacity-50">
{aiSpecsLoading ? 'Generating...' : '✨ AI Auto-Fill Specs'}
</button>
<span className={`text-xs font-semibold ${parsedSpecs.length > 50 ? 'text-red-600' : 'text-slate-500'}`}>{parsedSpecs.length}/50 Specs</span>
</div>
</div>
<textarea rows={3} placeholder={'Example:\nSize: 12x10x8 inch\nPly: 5-Ply'} value={newItem.specifications_text} onChange={(e) => setNewItem({ ...newItem, specifications_text: e.target.value })} className="w-full p-2.5 border rounded-lg text-sm" />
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
<tr><td colSpan={5} className="p-6 text-center text-slate-500 text-xs">No products added yet.</td></tr>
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
<button type="button" disabled={quoteBusy || selectedItems.length === 0} onClick={handleSendQuotationWhatsApp} className="px-4 py-2 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50">WhatsApp (Text + PDF Link)</button>
<button type="button" disabled={quoteBusy || selectedItems.length === 0} onClick={handleSharePdfWhatsApp} className="px-4 py-2 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 disabled:opacity-50">Share PDF File ↗</button>
{quoteActionMsg && <span className="text-xs font-medium text-blue-700">{quoteActionMsg}</span>}
</div>
</div>
</div>
) : activeTab === 'crm' && showCrmTab ? (
/* ================= CORE CRM PRO TAB ================= */
<CoreCrmWorkspace clientId={client?.id} leads={leads} enabledFeatures={crmFeatures} />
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
{/* Voice AI Calling Link Card (Trial + Paid Plans Only) */}
<div className={`p-4 border-2 rounded-xl space-y-3 ${canUseVoiceAI ? 'border-purple-400 bg-purple-50/60' : 'border-slate-300 bg-slate-100/80'}`}>
<div className="flex flex-wrap items-center justify-between gap-2">
<div className="flex items-center gap-2">
<h3 className={`font-semibold ${canUseVoiceAI ? 'text-purple-950' : 'text-slate-700'}`}>Voice AI Calling Link (11 Languages)</h3>
<span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${client?.plan_tier === 'pro' ? 'bg-emerald-100 text-emerald-800' : client?.plan_tier === 'basic' ? 'bg-blue-100 text-blue-800' : isActiveTrial ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-600'}`}>
{client?.plan_tier === 'pro' ? 'PRO' : client?.plan_tier === 'basic' ? 'BASIC' : isActiveTrial ? `TRIAL · ${trialDaysLeft}d left` : 'LOCKED'}
</span>
</div>
{canUseVoiceAI && (
<a href={voiceLinkUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-purple-700 hover:underline">Open Voice AI ↗</a>
)}
</div>
{canUseVoiceAI ? (
<>
<p className="text-xs text-slate-700">Share this personal link in your WhatsApp Business auto-reply, Google Business Profile, or visiting card QR. Every voice enquiry auto-saves directly into your <strong>Leads</strong> dashboard.</p>
<div className="space-y-1">
<label className="text-[11px] font-semibold text-slate-700">Your Personal Voice AI Link</label>
<div className="flex flex-wrap sm:flex-nowrap gap-2">
<input type="text" readOnly value={voiceLinkUrl} className="w-full p-2 text-xs bg-white border border-purple-200 rounded-lg font-mono" />
<button type="button" onClick={() => { navigator.clipboard.writeText(voiceLinkUrl); setVoiceCopied(true); setTimeout(() => setVoiceCopied(false), 1800); }} className="px-3 py-2 bg-purple-700 text-white text-xs font-semibold rounded-lg shrink-0">{voiceCopied ? 'Copied!' : 'Copy Link'}</button>
<a href={`https://wa.me/?text=${voiceWaShareText}`} target="_blank" rel="noopener noreferrer" className="px-3 py-2 bg-green-600 text-white text-xs font-semibold rounded-lg shrink-0 text-center">WhatsApp</a>
</div>
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
<div className="space-y-1">
<label className="text-[11px] font-semibold text-slate-700">Link ID (Slug)</label>
<input type="text" value={voiceSlug} onChange={(e) => setVoiceSlug(e.target.value)} placeholder="e.g. sharma-traders" className="w-full p-2 border border-purple-200 rounded-lg text-xs bg-white font-mono" />
</div>
<div className="space-y-1">
<label className="text-[11px] font-semibold text-slate-700">Default Voice Language</label>
<select value={voiceLang} onChange={(e) => setVoiceLang(e.target.value)} className="w-full p-2 border border-purple-200 rounded-lg text-xs bg-white font-medium">
<option value="hi-IN">Hindi (हिन्दी)</option>
<option value="en-IN">English (India)</option>
<option value="mr-IN">Marathi (मराठी)</option>
<option value="gu-IN">Gujarati (ગુજરાતી)</option>
<option value="ta-IN">Tamil (தமிழ்)</option>
<option value="te-IN">Telugu (తెలుగు)</option>
<option value="kn-IN">Kannada (ಕನ್ನಡ)</option>
<option value="ml-IN">Malayalam (മലയാളം)</option>
<option value="bn-IN">Bengali (বাংলা)</option>
<option value="pa-IN">Punjabi (ਪੰਜਾਬੀ)</option>
</select>
</div>
</div>
<div className="space-y-1">
<label className="text-[11px] font-semibold text-slate-700">Custom Voice Greeting</label>
<input type="text" value={voiceGreeting} onChange={(e) => setVoiceGreeting(e.target.value)} placeholder="Namaste! Welcome to our store. Which product do you need?" className="w-full p-2 border border-purple-200 rounded-lg text-xs bg-white" />
</div>
<div className="flex flex-wrap items-center gap-3">
<button type="button" onClick={handleSaveVoiceAI} disabled={voiceSaving} className="px-4 py-2 bg-purple-700 text-white text-xs font-semibold rounded-lg hover:bg-purple-800 disabled:opacity-50">{voiceSaving ? 'Saving...' : 'Save Voice AI Settings'}</button>
{voiceMsg && <span className={`text-xs font-medium ${voiceMsg.startsWith('Error:') ? 'text-red-600' : 'text-emerald-700'}`}>{voiceMsg}</span>}
</div>
</>
) : (
<div className="flex flex-wrap items-center justify-between gap-3">
<p className="text-xs text-slate-600">Your free trial has ended. Upgrade to <strong>Basic</strong> or <strong>Pro</strong> to unlock your personal 11-language Voice AI Calling Link with auto CRM lead sync.</p>
<button type="button" onClick={() => setShowPlansModal(true)} className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 shrink-0">Upgrade Plan</button>
</div>
)}
</div>
<div className="p-4 border border-blue-200 rounded-xl bg-blue-50/50 space-y-2">
<h3 className="font-semibold">1. IndiaMART Push API Webhook URL</h3>
<p className="text-xs text-slate-600">Paste this URL in IndiaMART Seller Panel (Lead Manager → Push API):</p>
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
<p className="text-[11px] text-slate-600">Buyers can message in any language — replies are translated into your preferred language.</p>
</div>
<label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={waCreds.is_enabled} onChange={(e) => setWaCreds({ ...waCreds, is_enabled: e.target.checked })} /> Enable Auto-Reply</label>
</div>
<div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 space-y-1.5">
<label className="text-xs font-semibold text-indigo-900 block">My Preferred Language</label>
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
<h3 className="font-semibold">4. Company & AI Product Context</h3>
<input type="text" placeholder="Company Name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full p-2 border rounded-lg text-sm" />
<textarea rows={4} placeholder="Describe your products, MOQ, starting price, delivery cities, and GST details..." value={aiContext} onChange={(e) => setAiContext(e.target.value)} className="w-full p-2 border rounded-lg text-sm" />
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
placeholder={`Type your reply in ${langLabel(preferredLanguage)} — AI will translate it to ${langLabel(replyTargetLang)}...`}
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
<div onClick={() => setShowPlansModal(false)} className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
<div onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl p-5 space-y-4">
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
{/* Manual Add / Edit Lead Modal */}
{leadModalOpen && (
<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
<div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl max-h-[92vh] overflow-y-auto">
<div className="flex items-center justify-between">
<h3 className="text-lg font-bold text-slate-900">{editingLeadId ? 'Edit Lead' : 'Add Manual Lead'}</h3>
<button type="button" onClick={() => setLeadModalOpen(false)} className="text-slate-400 hover:text-slate-700 text-xl font-bold">✕</button>
</div>
<form onSubmit={handleSaveManualLead} className="space-y-3">
<div>
<label className="block text-xs font-semibold text-slate-700 mb-1">Lead Source</label>
<select
value={leadForm.source}
onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value })}
className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white"
>
<option value="whatsapp">WhatsApp</option>
<option value="email">Email</option>
<option value="reference">Reference</option>
<option value="other">Other</option>
<option value="indiamart">IndiaMART</option>
<option value="tradeindia">TradeIndia</option>
<option value="bssangnex">BS SANGNEX</option>
</select>
</div>
<div>
<label className="block text-xs font-semibold text-slate-700 mb-1">Buyer Name</label>
<input type="text" placeholder="Enter buyer name" value={leadForm.buyer_name} onChange={(e) => setLeadForm({ ...leadForm, buyer_name: e.target.value })} className="w-full p-2.5 border border-slate-300 rounded-xl text-sm" />
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
<div>
<label className="block text-xs font-semibold text-slate-700 mb-1">Phone / WhatsApp</label>
<input type="text" placeholder="e.g. 9876543210" value={leadForm.buyer_phone} onChange={(e) => setLeadForm({ ...leadForm, buyer_phone: e.target.value })} className="w-full p-2.5 border border-slate-300 rounded-xl text-sm" />
</div>
<div>
<label className="block text-xs font-semibold text-slate-700 mb-1">Email (Optional)</label>
<input type="email" placeholder="buyer@company.com" value={leadForm.buyer_email} onChange={(e) => setLeadForm({ ...leadForm, buyer_email: e.target.value })} className="w-full p-2.5 border border-slate-300 rounded-xl text-sm" />
</div>
</div>
<div>
<label className="block text-xs font-semibold text-slate-700 mb-1">Product / Requirement</label>
<input type="text" placeholder="e.g. 5-Ply Corrugated Box" value={leadForm.product_name} onChange={(e) => setLeadForm({ ...leadForm, product_name: e.target.value })} className="w-full p-2.5 border border-slate-300 rounded-xl text-sm" />
</div>
<div>
<label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Message</label>
<textarea rows={3} placeholder="Add enquiry details or follow-up notes..." value={leadForm.original_message} onChange={(e) => setLeadForm({ ...leadForm, original_message: e.target.value })} className="w-full p-2.5 border border-slate-300 rounded-xl text-sm" />
</div>
<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
<div>
<label className="block text-xs font-semibold text-slate-700 mb-1">Reply Status</label>
<select
value={leadForm.reply_status}
onChange={(e) => setLeadForm({ ...leadForm, reply_status: e.target.value })}
className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white"
>
<option value="pending">Pending</option>
<option value="sent">Replied / Sent</option>
<option value="failed">Failed</option>
</select>
</div>
<div>
<label className="block text-xs font-semibold text-slate-700 mb-1">Next Follow-Up Date</label>
<input
type="date"
value={leadForm.next_follow_up}
onChange={(e) => setLeadForm({ ...leadForm, next_follow_up: e.target.value })}
className="w-full p-2.5 border border-slate-300 rounded-xl text-sm bg-white"
/>
</div>
</div>
<label className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-200 cursor-pointer">
<input
type="checkbox"
checked={Boolean(leadForm.quote_sent)}
onChange={(e) => setLeadForm({ ...leadForm, quote_sent: e.target.checked })}
className="w-4 h-4 accent-blue-600"
/>
<span>Quote Sent to Buyer</span>
</label>
{leadFormMsg && <div className="text-xs font-medium text-red-600">{leadFormMsg}</div>}
<div className="flex items-center justify-end gap-2 pt-1">
<button type="button" onClick={() => setLeadModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700">Cancel</button>
<button type="submit" disabled={leadSaving} className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 disabled:opacity-50">
{leadSaving ? 'Saving...' : editingLeadId ? 'Update Lead' : 'Save Lead'}
</button>
</div>
</form>
</div>
</div>
)}
{/* ================= VOICE TRANSCRIPT MODAL ================= */}
{transcriptLead && (
<div onClick={() => setTranscriptLead(null)} className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
<div onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-md max-h-[88vh] overflow-y-auto rounded-2xl p-4 space-y-3 shadow-2xl">
<div className="flex items-start justify-between gap-2 border-b pb-2.5">
<div>
<h2 className="text-base font-bold text-slate-900">Voice AI Transcript</h2>
<p className="text-xs text-slate-500">{transcriptLead.buyer_name || 'Caller'} · {transcriptLead.buyer_phone || '-'}</p>
</div>
<button type="button" onClick={() => setTranscriptLead(null)} className="px-2.5 py-1 bg-slate-100 rounded-lg text-xs font-semibold">Close</button>
</div>
{transcriptLoading ? (
<p className="text-xs text-slate-500 py-6 text-center">Loading call transcript...</p>
) : !transcriptData ? (
<div className="space-y-2 text-xs text-slate-600">
<p><strong>Saved Summary:</strong> {transcriptLead.translated_message || transcriptLead.product_name}</p>
<p><strong>Buyer Notes:</strong> {transcriptLead.original_message || '-'}</p>
</div>
) : (
<div className="space-y-3">
<div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200 text-xs space-y-1">
<p className="font-semibold text-purple-900">{transcriptData.summary}</p>
<p className="text-[11px] text-purple-700 uppercase">{transcriptData.channel || 'web_ai'} · {transcriptData.duration_sec || 0}s</p>
</div>
<div className="space-y-2 max-h-[45vh] overflow-y-auto">
{Array.isArray(transcriptData.transcript) && transcriptData.transcript.length > 0 ? (
transcriptData.transcript.map((m, idx) => (
<div key={idx} className={`flex ${m.role === 'buyer' ? 'justify-end' : 'justify-start'}`}>
<div className={`max-w-[85%] rounded-xl px-3 py-1.5 text-xs ${m.role === 'buyer' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-800'}`}>
<span className="block text-[10px] opacity-75 font-semibold mb-0.5">{m.role === 'buyer' ? 'Buyer' : 'AI Assistant'}</span>
{m.text}
</div>
</div>
))
) : (
<p className="text-xs text-slate-500">No line-by-line transcript saved for this call.</p>
)}
</div>
</div>
)}
</div>
</div>
)}
{/* ================= READY WHATSAPP TEMPLATES MODAL ================= */}
{waTplLead && (
<div onClick={() => setWaTplLead(null)} className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
<div onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-md rounded-2xl p-4 space-y-3 shadow-2xl">
<div className="flex items-start justify-between gap-2 border-b pb-2.5">
<div>
<h2 className="text-base font-bold text-slate-900">Quick WhatsApp Templates</h2>
<p className="text-xs text-slate-500">{waTplLead.buyer_name || 'Buyer'} · {waTplLead.buyer_phone || '-'}</p>
</div>
<button type="button" onClick={() => setWaTplLead(null)} className="px-2.5 py-1 bg-slate-100 rounded-lg text-xs font-semibold">Close</button>
</div>
<div className="space-y-2.5">
{getWaTemplates(waTplLead).map((tpl, i) => (
<div key={i} className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
<p className="text-xs font-bold text-emerald-900">{tpl.title}</p>
<p className="text-xs text-slate-700 whitespace-pre-line">{tpl.text}</p>
<button
type="button"
onClick={() => { openWhatsAppChat(waTplLead.buyer_phone, tpl.text); setWaTplLead(null); }}
className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
>
Send on WhatsApp
</button>
</div>
))}
</div>
</div>
</div>
)}
<footer className="pt-4 pb-2 text-center text-[11px] text-slate-400 flex flex-wrap items-center justify-center gap-3">
<span>© {new Date().getFullYear()} BS Sangnex AI CRM</span>
<a href="/privacy" className="hover:text-slate-600 underline">Privacy Policy</a>
<a href="/terms" className="hover:text-slate-600 underline">Terms &amp; Conditions</a>
<a href="/refund" className="hover:text-slate-600 underline">Refund Policy</a>
</footer>
</div>
</div>
);
}