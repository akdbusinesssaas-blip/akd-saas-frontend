'use client';

import { useState, useEffect } from 'react';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'https://akd-saas-backend.onrender.com';

const TABS = [
  { id: 'inbox', label: 'Inbox' },
  { id: 'quotes', label: 'Quotes & Invoices' },
  { id: 'team', label: 'Team (5 Seats)' },
  { id: 'followups', label: 'Follow-Ups' },
  { id: 'csv', label: 'Import / Export' },
];

function StatusTicks({ status }) {
  if (status === 'read') return <span className="text-sky-500 font-bold">✓✓</span>;
  if (status === 'delivered') return <span className="text-slate-400 font-bold">✓✓</span>;
  if (status === 'failed') return <span className="text-rose-500 font-bold">!</span>;
  return <span className="text-slate-400">✓</span>;
}

function addDaysIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatWaNumber(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function openPrintablePdf(q) {
  const isInvoice = q.doc_type === 'invoice';
  const title = isInvoice ? 'TAX INVOICE' : 'QUOTATION';
  const items = Array.isArray(q.items_json) ? q.items_json : [];
  const subtotal = Number(q.subtotal || 0);
  const gstRate = Number(q.gst_rate ?? 18);
  const gstAmt = Number(q.gst_amount || 0);
  const total = Number(q.total_amount || 0);
  const dateStr = q.created_at
    ? new Date(q.created_at).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-IN');

  const esc = (v) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const rowsHtml = items
    .map((item, idx) => {
      const qty = Number(item.qty || 1);
      const rate = Number(item.rate || 0);
      const amt = qty * rate;
      return `<tr>
        <td>${idx + 1}</td>
        <td>${esc(item.name || item.product_name || 'Product / Service')}</td>
        <td style="text-align:right">${qty}</td>
        <td style="text-align:right">₹${rate.toFixed(2)}</td>
        <td style="text-align:right">₹${amt.toFixed(2)}</td>
      </tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(q.doc_number)} - ${title}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 28px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1e293b; padding-bottom: 14px; }
    .brand { font-size: 20px; font-weight: 700; color: #1e293b; }
    .sub { font-size: 12px; color: #475569; margin-top: 4px; }
    .badge { font-size: 18px; font-weight: 700; color: #4338ca; text-align: right; }
    .meta { margin: 18px 0; display: flex; justify-content: space-between; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 9px 10px; }
    th { background: #f1f5f9; text-align: left; }
    .totals { margin-top: 16px; width: 280px; margin-left: auto; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #e2e8f0; }
    .grand { font-size: 15px; font-weight: 700; color: #0f172a; border-bottom: 2px solid #0f172a !important; }
    .footer { margin-top: 42px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
    .no-print { margin-bottom: 16px; text-align: right; }
    .btn { background: #4338ca; color: #fff; border: 0; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: 600; }
    @media print { .no-print { display: none; } body { margin: 12px; } }
  </style>
</head>
<body>
  <div class="no-print"><button class="btn" onclick="window.print()">Print / Save as PDF</button></div>
  <div class="header">
    <div>
      <div class="brand">BS Sangnex AI CRM</div>
      <div class="sub">Generated from bssangnex.info</div>
    </div>
    <div>
      <div class="badge">${title}</div>
      <div class="sub"><strong>No:</strong> ${esc(q.doc_number)}</div>
      <div class="sub"><strong>Date:</strong> ${esc(dateStr)}</div>
    </div>
  </div>
  <div class="meta">
    <div>
      <strong>Bill To:</strong><br/>
      ${esc(q.buyer_name)}<br/>
      ${q.buyer_phone ? `Phone: ${esc(q.buyer_phone)}<br/>` : ''}
      ${q.buyer_gstin ? `GSTIN: ${esc(q.buyer_gstin)}` : ''}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:42px">#</th>
        <th>Product / Service</th>
        <th style="width:70px;text-align:right">Qty</th>
        <th style="width:120px;text-align:right">Rate</th>
        <th style="width:130px;text-align:right">Amount</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>₹${subtotal.toFixed(2)}</span></div>
    <div><span>GST (${gstRate}%)</span><span>₹${gstAmt.toFixed(2)}</span></div>
    <div class="grand"><span>Grand Total</span><span>₹${total.toFixed(2)}</span></div>
  </div>
  ${q.notes ? `<p style="font-size:12px;color:#475569;margin-top:20px;"><strong>Notes:</strong> ${esc(q.notes)}</p>` : ''}
  <div class="footer">
    <span>Thank you for your business!</span>
    <span>Authorized Signatory</span>
  </div>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=820,height=900');
  if (!w) {
    alert('Please allow pop-ups in your browser to open the PDF.');
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

const TAB_FEATURE_MAP = {
  inbox: 'crm_inbox',
  quotes: 'quotes_invoices',
  team: 'team_seats',
  followups: 'followups',
  csv: 'csv_import_export',
};

export default function CoreCrmWorkspace({ clientId, leads = [], enabledFeatures = null }) {
  const visibleTabs = TABS.filter((t) => {
    if (!enabledFeatures) return true;
    const key = TAB_FEATURE_MAP[t.id];
    return Boolean(enabledFeatures[key]);
  });
  const [activeTab, setActiveTab] = useState(visibleTabs[0]?.id || 'inbox');
  const [toast, setToast] = useState('');

  // Inbox state
  const [selectedLead, setSelectedLead] = useState(leads[0] || null);
  const [messages, setMessages] = useState([]);
  const [draftMsg, setDraftMsg] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // Quotes & Invoices state
  const [quotations, setQuotations] = useState([]);
  const [quoteForm, setQuoteForm] = useState({
    buyer_name: '',
    buyer_phone: '',
    buyer_gstin: '',
    product: '',
    qty: 1,
    rate: '',
    gst_rate: 18,
  });

  // Team state
  const [members, setMembers] = useState([]);
  const [maxSeats, setMaxSeats] = useState(5);
  const [inviteForm, setInviteForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'executive',
  });

  // Follow-ups state
  const [followupScope, setFollowupScope] = useState('all');
  const [reminders, setReminders] = useState([]);
  const [newReminder, setNewReminder] = useState({
    lead_id: '',
    due_date: addDaysIso(1),
    note: '',
  });

  // CSV Import state
  const [csvRows, setCsvRows] = useState([]);
  const [csvSummary, setCsvSummary] = useState(null);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  useEffect(() => {
    if (visibleTabs.length > 0 && !visibleTabs.some((t) => t.id === activeTab)) {
      setActiveTab(visibleTabs[0].id);
    }
  }, [enabledFeatures, activeTab, visibleTabs]);

  useEffect(() => {
    if (!selectedLead && leads.length > 0) setSelectedLead(leads[0]);
    if (!newReminder.lead_id && leads.length > 0) {
      setNewReminder((prev) => ({ ...prev, lead_id: leads[0].id }));
    }
  }, [leads, selectedLead, newReminder.lead_id]);

  useEffect(() => {
    if (!clientId) return;
    if (activeTab === 'quotes') loadQuotations();
    if (activeTab === 'team') loadTeam();
    if (activeTab === 'followups') loadFollowups(followupScope);
  }, [activeTab, clientId, followupScope]);

  useEffect(() => {
    if (!clientId || !selectedLead?.id || activeTab !== 'inbox') return;
    loadMessages(selectedLead.id);
  }, [clientId, selectedLead, activeTab]);

  async function apiFetch(path, options = {}) {
    const res = await fetch(`${API_BASE}/api/crm${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': clientId || '',
        ...(options.headers || {}),
      },
    });
    return res.json();
  }

  async function loadMessages(leadId) {
    const json = await apiFetch(`/messages/${leadId}`);
    if (json.ok) setMessages(json.messages || []);
  }

  async function sendChatMessage(e) {
    e.preventDefault();
    const text = draftMsg.trim();
    if (!text || !selectedLead?.id || sendingMsg) return;
    setSendingMsg(true);

    try {
      let translatedBody = null;
      let waStatusNote = 'Saved to CRM inbox.';

      // Attempt live WhatsApp Cloud API reply route if phone exists
      if (selectedLead.buyer_phone) {
        try {
          const waRes = await fetch(`${API_BASE}/api/whatsapp/reply`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              clientId,
              leadId: selectedLead.id,
              buyerPhone: selectedLead.buyer_phone,
              buyerLang: selectedLead.buyer_lang || 'en',
              sellerLang: 'en',
              replyText: text,
            }),
          });
          const waData = await waRes.json().catch(() => ({}));
          if (waData.translatedText || waData.translated_text) {
            translatedBody = waData.translatedText || waData.translated_text;
          }
          if (waRes.ok) {
            waStatusNote =
              waData.mode === 'manual'
                ? 'Saved & translated (Manual Mode) — tap WhatsApp button to send.'
                : 'Sent on WhatsApp & saved to inbox!';
          } else {
            waStatusNote = 'Saved in inbox. (Tap WhatsApp button to send directly.)';
          }
        } catch {
          waStatusNote = 'Saved in inbox. (Tap WhatsApp button to send directly.)';
        }
      }

      const json = await apiFetch('/messages', {
        method: 'POST',
        body: JSON.stringify({
          lead_id: selectedLead.id,
          direction: 'outbound',
          channel: 'whatsapp',
          body: text,
          translated_body: translatedBody,
          status: 'sent',
        }),
      });
      if (json.ok) {
        setMessages((prev) => [...prev, json.message]);
        setDraftMsg('');
        notify(waStatusNote);
      } else {
        notify(json.error || 'Failed to save message.');
      }
    } finally {
      setSendingMsg(false);
    }
  }

  function openWhatsAppDirect() {
    const waNum = formatWaNumber(selectedLead?.buyer_phone);
    if (!waNum) {
      notify('No phone number saved for this buyer.');
      return;
    }
    const text = draftMsg.trim() || `Hello ${selectedLead?.buyer_name || ''}, regarding your enquiry for ${selectedLead?.product_name || 'our product'}.`;
    window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  async function loadQuotations() {
    const json = await apiFetch('/quotations');
    if (json.ok) setQuotations(json.quotations || []);
  }

  async function createQuotation(e) {
    e.preventDefault();
    if (!quoteForm.buyer_name.trim()) return;
    const json = await apiFetch('/quotations', {
      method: 'POST',
      body: JSON.stringify({
        lead_id: selectedLead?.id || null,
        doc_type: 'quotation',
        buyer_name: quoteForm.buyer_name,
        buyer_phone: quoteForm.buyer_phone,
        buyer_gstin: quoteForm.buyer_gstin,
        gst_rate: Number(quoteForm.gst_rate ?? 18),
        items: [
          {
            name: quoteForm.product || 'Product / Service',
            qty: Number(quoteForm.qty || 1),
            rate: Number(quoteForm.rate || 0),
          },
        ],
      }),
    });
    if (json.ok) {
      setQuotations((prev) => [json.quotation, ...prev]);
      setQuoteForm({
        buyer_name: '',
        buyer_phone: '',
        buyer_gstin: '',
        product: '',
        qty: 1,
        rate: '',
        gst_rate: 18,
      });
      notify(`Quotation ${json.quotation.doc_number} saved.`);
    } else {
      notify(json.error || 'Could not save quotation.');
    }
  }

  async function convertToInvoice(quoteId) {
    const json = await apiFetch(`/quotations/${quoteId}/convert-invoice`, {
      method: 'POST',
    });
    if (json.ok) {
      notify(`Tax Invoice ${json.invoice.doc_number} created.`);
      loadQuotations();
    } else {
      notify(json.error || 'Conversion failed.');
    }
  }

  async function loadTeam() {
    const json = await apiFetch('/team');
    if (json.ok) {
      setMembers(json.members || []);
      setMaxSeats(json.max_seats || 5);
    }
  }

  async function inviteMember(e) {
    e.preventDefault();
    if (!inviteForm.full_name.trim() || !inviteForm.email.trim()) return;
    const json = await apiFetch('/team/invite', {
      method: 'POST',
      body: JSON.stringify(inviteForm),
    });
    if (json.ok) {
      setMembers((prev) => [...prev, json.member]);
      setInviteForm({ full_name: '', email: '', phone: '', role: 'executive' });
      notify('Team member invited.');
    } else {
      notify(json.error || 'Invite failed.');
    }
  }

  async function loadFollowups(scope) {
    const json = await apiFetch(`/followups?scope=${scope}`);
    if (json.ok) setReminders(json.reminders || []);
  }

  async function createFollowup(e) {
    e.preventDefault();
    if (!newReminder.lead_id || !newReminder.due_date) {
      notify('Select a lead and due date.');
      return;
    }
    const json = await apiFetch('/followups', {
      method: 'POST',
      body: JSON.stringify(newReminder),
    });
    if (json.ok) {
      setNewReminder((prev) => ({ ...prev, due_date: addDaysIso(1), note: '' }));
      notify('Follow-up reminder added.');
      loadFollowups(followupScope);
    } else {
      notify(json.error || 'Could not add reminder.');
    }
  }

  async function updateReminder(id, payload) {
    const json = await apiFetch(`/followups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    if (json.ok) {
      notify('Follow-up updated.');
      loadFollowups(followupScope);
    }
  }

  function handleCsvFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) return notify('CSV must include headers and at least 1 row.');
      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      const parsed = lines.slice(1).map((line) => {
        const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        const obj = {};
        headers.forEach((h, i) => {
          obj[h] = cols[i] || '';
        });
        return obj;
      });
      setCsvRows(parsed);
      setCsvSummary(null);
    };
    reader.readAsText(file);
  }

  async function importCsvRows() {
    if (csvRows.length === 0) return;
    const json = await apiFetch('/leads/import-csv', {
      method: 'POST',
      body: JSON.stringify({ rows: csvRows }),
    });
    if (json.ok) {
      setCsvSummary(json);
      notify(`Imported ${json.inserted} leads (${json.skipped_duplicates} duplicates skipped).`);
    } else {
      notify(json.error || 'CSV import failed.');
    }
  }

  const getLeadName = (leadId) =>
    leads.find((l) => l.id === leadId)?.buyer_name || 'Buyer';

  if (visibleTabs.length === 0) return null;

  return (
    <div className="space-y-4">
      {toast && (
        <div className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow">
          {toast}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === t.id
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. WHATSAPP CHAT INBOX */}
      {activeTab === 'inbox' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white md:max-h-[460px]">
            <div className="border-b border-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
              Conversations ({leads.length})
            </div>
            {leads.length === 0 && (
              <p className="p-4 text-xs text-slate-400">No leads loaded yet.</p>
            )}
            {leads.map((lead) => (
              <button
                key={lead.id}
                onClick={() => setSelectedLead(lead)}
                className={`w-full border-b border-slate-100 px-3 py-2.5 text-left transition ${
                  selectedLead?.id === lead.id ? 'bg-indigo-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900">
                  {lead.buyer_name || 'Unknown Buyer'}
                </div>
                <div className="truncate text-[11px] text-slate-500">
                  {lead.product_name || lead.product || lead.buyer_phone || 'Enquiry'}
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-col rounded-xl border border-slate-200 bg-white md:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  {selectedLead?.buyer_name || 'Select a conversation'}
                </div>
                {selectedLead?.buyer_phone && (
                  <div className="text-[11px] text-slate-500">{selectedLead.buyer_phone}</div>
                )}
              </div>
              {selectedLead?.buyer_phone && (
                <button
                  type="button"
                  onClick={openWhatsAppDirect}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                >
                  Open WhatsApp ↗
                </button>
              )}
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-3 min-h-[260px] max-h-[340px]">
              {messages.length === 0 && (
                <p className="text-center text-xs text-slate-400 mt-10">
                  No message history yet. Send your first reply below.
                </p>
              )}
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl px-3 py-2 text-xs shadow-sm ${
                      m.direction === 'outbound'
                        ? 'bg-emerald-100 text-slate-900'
                        : 'bg-white text-slate-800 border border-slate-200'
                    }`}
                  >
                    <p>{m.body}</p>
                    {m.translated_body && (
                      <p className="mt-1 border-t border-slate-200/70 pt-1 text-[11px] italic text-slate-600">
                        {m.translated_body}
                      </p>
                    )}
                    <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-500">
                      <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      {m.direction === 'outbound' && <StatusTicks status={m.status} />}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={sendChatMessage} className="flex gap-2 border-t border-slate-100 p-2.5">
              <input
                type="text"
                value={draftMsg}
                onChange={(e) => setDraftMsg(e.target.value)}
                placeholder="Type reply message..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingMsg}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {sendingMsg ? 'Sending...' : 'Send'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. SAVED QUOTATIONS & GST TAX INVOICES */}
      {activeTab === 'quotes' && (
        <div className="space-y-4">
          <form
            onSubmit={createQuotation}
            className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3"
          >
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">Buyer Name *</label>
              <input
                required
                placeholder="e.g. Sharma Traders"
                value={quoteForm.buyer_name}
                onChange={(e) => setQuoteForm({ ...quoteForm, buyer_name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">Phone</label>
              <input
                placeholder="e.g. 9876543210"
                value={quoteForm.buyer_phone}
                onChange={(e) => setQuoteForm({ ...quoteForm, buyer_phone: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">Buyer GSTIN (optional)</label>
              <input
                placeholder="e.g. 09AABCU9603R1ZM"
                value={quoteForm.buyer_gstin}
                onChange={(e) => setQuoteForm({ ...quoteForm, buyer_gstin: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">Product / Service</label>
              <input
                placeholder="e.g. Corrugated Box"
                value={quoteForm.product}
                onChange={(e) => setQuoteForm({ ...quoteForm, product: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Qty</label>
                <input
                  type="number"
                  min="1"
                  value={quoteForm.qty}
                  onChange={(e) => setQuoteForm({ ...quoteForm, qty: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">GST %</label>
                <select
                  value={quoteForm.gst_rate}
                  onChange={(e) => setQuoteForm({ ...quoteForm, gst_rate: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
                >
                  <option value={18}>18%</option>
                  <option value={12}>12%</option>
                  <option value={5}>5%</option>
                  <option value={0}>0%</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">Unit Rate (₹)</label>
              <input
                type="number"
                min="0"
                placeholder="e.g. 500"
                value={quoteForm.rate}
                onChange={(e) => setQuoteForm({ ...quoteForm, rate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 sm:col-span-3"
            >
              Save Quotation (Auto QT Number)
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2">Number</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Buyer</th>
                  <th className="px-3 py-2">Total (incl. GST)</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {quotations.map((q) => (
                  <tr key={q.id} className="border-t border-slate-100">
                    <td className="px-3 py-2 font-semibold">{q.doc_number}</td>
                    <td className="px-3 py-2 uppercase text-[10px]">{q.doc_type}</td>
                    <td className="px-3 py-2">{q.buyer_name}</td>
                    <td className="px-3 py-2">₹{Number(q.total_amount).toFixed(2)}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openPrintablePdf(q)}
                          className="rounded bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-700"
                        >
                          PDF
                        </button>
                        {q.doc_type === 'quotation' && q.status !== 'invoiced' ? (
                          <button
                            type="button"
                            onClick={() => convertToInvoice(q.id)}
                            className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                          >
                            Convert to Invoice
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 capitalize">{q.status}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {quotations.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                      No saved quotations or invoices yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. PRO PLAN TEAM MANAGEMENT (5 SEATS) */}
      {activeTab === 'team' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Team Seats</h3>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {members.filter((m) => m.status !== 'disabled').length} / {maxSeats} seats used
              </span>
            </div>
            <form onSubmit={inviteMember} className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
              <input
                required
                placeholder="Full Name"
                value={inviteForm.full_name}
                onChange={(e) => setInviteForm({ ...inviteForm, full_name: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={inviteForm.email}
                onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <select
                value={inviteForm.role}
                onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="executive">Sales Executive</option>
                <option value="manager">Sales Manager</option>
                <option value="owner">Owner</option>
              </select>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Invite Member
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between border-b border-slate-100 px-4 py-3 text-xs last:border-b-0"
              >
                <div>
                  <div className="font-semibold text-slate-900">{m.full_name}</div>
                  <div className="text-slate-500">{m.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                    {m.role}
                  </span>
                  <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-700">
                    {m.status}
                  </span>
                </div>
              </div>
            ))}
            {members.length === 0 && (
              <p className="p-5 text-center text-xs text-slate-400">No team members invited yet.</p>
            )}
          </div>
        </div>
      )}

      {/* 4. FOLLOW-UP REMINDERS */}
      {activeTab === 'followups' && (
        <div className="space-y-3">
          <form
            onSubmit={createFollowup}
            className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4"
          >
            <select
              required
              value={newReminder.lead_id}
              onChange={(e) => setNewReminder({ ...newReminder, lead_id: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="">Select Lead</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.buyer_name || l.buyer_phone || 'Buyer'}
                </option>
              ))}
            </select>
            <input
              required
              type="date"
              value={newReminder.due_date}
              onChange={(e) => setNewReminder({ ...newReminder, due_date: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              placeholder="Note (e.g. Call for quote approval)"
              value={newReminder.note}
              onChange={(e) => setNewReminder({ ...newReminder, note: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              + Add Follow-Up
            </button>
          </form>

          <div className="flex gap-2">
            {['all', 'overdue', 'today', 'upcoming'].map((s) => (
              <button
                key={s}
                onClick={() => setFollowupScope(s)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${
                  followupScope === s
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            {reminders.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 text-xs last:border-b-0"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {getLeadName(r.lead_id)} · Due: {r.due_date}
                  </div>
                  <div className="text-slate-500">{r.note || 'Follow up with buyer'}</div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => updateReminder(r.id, { due_date: addDaysIso(1) })}
                    className="rounded border border-slate-200 px-2 py-1 text-[11px]"
                  >
                    +1d
                  </button>
                  <button
                    onClick={() => updateReminder(r.id, { due_date: addDaysIso(3) })}
                    className="rounded border border-slate-200 px-2 py-1 text-[11px]"
                  >
                    +3d
                  </button>
                  <button
                    onClick={() => updateReminder(r.id, { due_date: addDaysIso(7) })}
                    className="rounded border border-slate-200 px-2 py-1 text-[11px]"
                  >
                    +7d
                  </button>
                  <button
                    onClick={() => updateReminder(r.id, { status: 'done' })}
                    className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    Done
                  </button>
                </div>
              </div>
            ))}
            {reminders.length === 0 && (
              <p className="p-5 text-center text-xs text-slate-400">
                No pending follow-up reminders in this view.
              </p>
            )}
          </div>
        </div>
      )}

      {/* 5. BULK CSV IMPORT & EXPORT */}
      {activeTab === 'csv' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-900">Import Leads (CSV)</h3>
            <p className="text-xs text-slate-500">
              Columns supported: <code>name, phone, email, city, product, source</code>. Duplicate
              phone numbers are skipped automatically.
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFile}
              className="block w-full text-xs text-slate-600"
            />
            {csvRows.length > 0 && (
              <button
                onClick={importCsvRows}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Import {csvRows.length} Leads
              </button>
            )}
            {csvSummary && (
              <p className="text-xs font-medium text-emerald-700">
                Inserted: {csvSummary.inserted} | Skipped duplicates:{' '}
                {csvSummary.skipped_duplicates}
              </p>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-900">Export Leads (CSV / Excel)</h3>
            <p className="text-xs text-slate-500">
              Download all your leads, reply statuses, quote statuses, and follow-up dates in
              Excel-ready CSV format.
            </p>
            <a
              href={`${API_BASE}/api/crm/leads/export-csv?client_id=${encodeURIComponent(
                clientId || ''
              )}`}
              className="inline-block rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Download Leads CSV
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
