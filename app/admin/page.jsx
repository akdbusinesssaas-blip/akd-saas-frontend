'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { adminSupabase as supabase } from '@/lib/supabase';

async function adminFetch(url, opts = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token || '';
  const headers = {
    ...(opts.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  return fetch(url, { ...opts, headers });
}

const BACKEND_URL = 'https://akd-saas-backend.onrender.com';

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

function downloadCsv(filename, rows, columns) {
  const esc = (val) => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const header = columns.map((c) => esc(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => esc(c.get(r))).join(',')).join('\n');
  const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const PLAN_LABELS = {
  trial: 'Trial',
  basic: 'Basic',
  pro: 'Pro',
};

const OPTIONAL_PRO_FEATURES = [
  { key: 'crm_inbox', label: 'WhatsApp + CRM Chat Inbox' },
  { key: 'quotes_invoices', label: 'Saved Quotes (QT), Invoices (INV) & PDF' },
  { key: 'team_seats', label: 'Team Seats (Multi-User, up to 5)' },
  { key: 'followups', label: 'Auto Follow-Up Reminders' },
  { key: 'csv_import_export', label: 'Bulk CSV Import / Export' },
  { key: 'voice_ai', label: 'Unlimited 11-Language Voice AI' },
  { key: 'live_translator', label: '2-Way Live Translator' },
];

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'sellers', label: 'Sellers' },
  { id: 'signups', label: 'Signups' },
  { id: 'calls', label: 'Voice AI' },
  { id: 'security', label: 'Security' },
  { id: 'support', label: 'Support' },
  { id: 'offers', label: 'Offers' },
  { id: 'audit', label: 'Audit Log' },
  { id: 'sync', label: 'Lead Sync' },
  { id: 'unmoderated', label: 'Unmoderated' },
];

export default function AdminDashboardPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  // Health indicator
  const [backendStatus, setBackendStatus] = useState('checking');

  // Filters & search
  const [sellerSearch, setSellerSearch] = useState('');
  const [sellerFilter, setSellerFilter] = useState('all');
  const [callSearch, setCallSearch] = useState('');

  // Seller clickable full edit / save / delete modal
  const [previewSeller, setPreviewSeller] = useState(null);
  const [companyDraft, setCompanyDraft] = useState('');
  const [emailDraft, setEmailDraft] = useState('');
  const [phoneDraft, setPhoneDraft] = useState('');
  const [planDraft, setPlanDraft] = useState('trial');
  const [suspendedDraft, setSuspendedDraft] = useState(false);
  const [plivoDraft, setPlivoDraft] = useState('');
  const [minLimitDraft, setMinLimitDraft] = useState(100);
  const [sellerNoteDraft, setSellerNoteDraft] = useState('');
  const [featureFlagsDraft, setFeatureFlagsDraft] = useState({});
  const [loadingFlags, setLoadingFlags] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Lead Sync diagnostic tab state + Webhook Error Logs
  const [syncList, setSyncList] = useState([]);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncResults, setSyncResults] = useState({});
  const [webhookLogs, setWebhookLogs] = useState([]);
  const [webhookLogsLoading, setWebhookLogsLoading] = useState(false);
  const [webhookLogsMsg, setWebhookLogsMsg] = useState('');
  const [webhookProviderFilter, setWebhookProviderFilter] = useState('all'); // all | bs_sangnex | indiamart
  const [webhookStatusFilter, setWebhookStatusFilter] = useState('failed'); // failed | all | success | skipped
  const [showErrorGuide, setShowErrorGuide] = useState(false);

  // Unmoderated tab state
  const [unmodItems, setUnmodItems] = useState([]);
  const [unmodClients, setUnmodClients] = useState([]);
  const [unmodLoading, setUnmodLoading] = useState(false);
  const [unmodFilter, setUnmodFilter] = useState('all');
  const [editUnmod, setEditUnmod] = useState(null);
  const [unmodForm, setUnmodForm] = useState({});

  // Direct Admin Sign-In state
  const [adminLoginEmail, setAdminLoginEmail] = useState('akdbusinesssaas@gmail.com');
  const [adminLoginBusy, setAdminLoginBusy] = useState(false);
  const [adminLoginMsg, setAdminLoginMsg] = useState('');
  const [adminLoginError, setAdminLoginError] = useState(false);
  const [adminOtpSent, setAdminOtpSent] = useState(false);
  const [adminOtpCode, setAdminOtpCode] = useState('');
  const [adminOtpCooldown, setAdminOtpCooldown] = useState(0);

  // Signup notes draft map
  const [signupNotes, setSignupNotes] = useState({});

  // Data from admin_dashboard_overview()
  const [data, setData] = useState({
    clients: [],
    signup_leads: [],
    voice_sellers: [],
    voice_call_logs: [],
    otp_today: [],
    audit_logs: [],
    app_settings: {},
    support_requests: [],
    lead_counts: {},
  });

  // Dynamic settings forms
  const [offerForm, setOfferForm] = useState({
    enabled: true,
    badge: 'NEW YEAR OFFER · TILL 15 JAN 2027',
    text: 'Basic ₹999+GST · Pro ₹1,999+GST + 11-Language Voice AI',
    basic_price: 999,
    pro_price: 1999,
    expires_at: '2027-01-15',
  });
  const [announceForm, setAnnounceForm] = useState({
    enabled: false,
    maintenance_mode: false,
    message: '',
  });

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  }

  function openSellerModal(c) {
    setPreviewSeller(c);
    setConfirmDelete(false);
    setCompanyDraft(c.company_name || '');
    setEmailDraft(c.email || '');
    setPhoneDraft(c.phone || '');
    setPlanDraft(c.tier || 'trial');
    setSuspendedDraft(Boolean(c.is_suspended));
    setPlivoDraft(c.plivo_number || '');
    setMinLimitDraft(Number(c.voice_minutes_limit || 100));
    setSellerNoteDraft(c.admin_notes || '');
    setLoadingFlags(true);
    setFeatureFlagsDraft(c.feature_flags && typeof c.feature_flags === 'object' ? { ...c.feature_flags } : {});
    fetch(`${BACKEND_URL}/api/crm/access?client_id=${encodeURIComponent(c.id)}`)
      .then((r) => r.json())
      .then((j) => {
        if (j?.ok && j.features) setFeatureFlagsDraft(j.features);
      })
      .catch(() => {})
      .finally(() => setLoadingFlags(false));
  }

  async function saveSellerAllChanges() {
    if (!previewSeller) return;
    setBusyId(`save-${previewSeller.id}`);
    try {
      const r = await adminFetch(`${BACKEND_URL}/api/crm/admin/clients/${previewSeller.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyDraft,
          email: emailDraft,
          phone: phoneDraft,
          plan_tier: planDraft,
          is_suspended: suspendedDraft,
          plivo_number: plivoDraft,
          voice_minutes_limit: Number(minLimitDraft || 100),
          admin_notes: sellerNoteDraft,
          feature_flags: featureFlagsDraft,
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j?.ok) {
        showToast(`Save failed: ${j?.error || 'Could not update seller'}`);
        return;
      }
      showToast('Seller details, plan & feature toggles saved!');
      setPreviewSeller(null);
      await loadOverview();
    } catch (err) {
      showToast(`Error: ${err.message}`);
    } finally {
      setBusyId('');
    }
  }

  async function deleteSellerNow(mode = 'hard') {
    if (!previewSeller) return;
    setBusyId(`del-${previewSeller.id}`);
    try {
      const r = await adminFetch(
        `${BACKEND_URL}/api/crm/admin/clients/${previewSeller.id}?mode=${mode}`,
        { method: 'DELETE' }
      );
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j?.ok) {
        showToast(`Delete failed: ${j?.error || 'Could not delete seller'}`);
        return;
      }
      showToast(j.message || 'Seller deleted');
      setConfirmDelete(false);
      setPreviewSeller(null);
      await loadOverview();
    } catch (err) {
      showToast(`Error: ${err.message}`);
    } finally {
      setBusyId('');
    }
  }

  useEffect(() => {
    if (adminOtpCooldown <= 0) return;
    const t = setTimeout(() => setAdminOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [adminOtpCooldown]);

  async function handleAdminGoogleLogin() {
    setAdminLoginBusy(true);
    setAdminLoginMsg('');
    setAdminLoginError(false);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/admin/` },
    });
    if (error) {
      setAdminLoginError(true);
      setAdminLoginMsg(error.message || 'Google login failed');
      setAdminLoginBusy(false);
    }
  }

  async function handleAdminMagicLink(e) {
    if (e && e.preventDefault) e.preventDefault();
    const em = adminLoginEmail.trim().toLowerCase();
    if (!em || !em.includes('@')) {
      setAdminLoginError(true);
      setAdminLoginMsg('Please enter a valid admin email address.');
      return;
    }
    setAdminLoginBusy(true);
    setAdminLoginMsg('');
    setAdminLoginError(false);
    const { error } = await supabase.auth.signInWithOtp({
      email: em,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}/admin/`,
      },
    });
    setAdminLoginBusy(false);
    if (error) {
      setAdminLoginError(true);
      setAdminLoginMsg(error.message || 'Could not send admin OTP');
    } else {
      setAdminOtpSent(true);
      setAdminOtpCode('');
      setAdminOtpCooldown(30);
      setAdminLoginError(false);
      setAdminLoginMsg(`6-digit OTP & login link sent to ${em}. Enter the OTP below or click the email button.`);
    }
  }

  async function handleAdminVerifyOtp(e) {
    e.preventDefault();
    const em = adminLoginEmail.trim().toLowerCase();
    const tok = adminOtpCode.replace(/\D/g, '').trim();
    if (!em || tok.length < 6) {
      setAdminLoginError(true);
      setAdminLoginMsg('Please enter the 6-digit OTP from your email.');
      return;
    }
    setAdminLoginBusy(true);
    setAdminLoginMsg('');
    setAdminLoginError(false);
    const { data, error } = await supabase.auth.verifyOtp({
      email: em,
      token: tok,
      type: 'email',
    });
    setAdminLoginBusy(false);
    if (error) {
      setAdminLoginError(true);
      setAdminLoginMsg(`Invalid or expired OTP: ${error.message}`);
      return;
    }
    if (data?.session?.user) {
      setUser(data.session.user);
      setAdminOtpSent(false);
      setAdminOtpCode('');
      await loadOverview();
    }
  }

  async function loadUnmoderated() {
    setUnmodLoading(true);
    try {
      const r = await adminFetch(`${BACKEND_URL}/api/crm/admin/unmoderated`);
      const j = await r.json();
      if (j?.ok) {
        setUnmodItems(j.items || []);
        setUnmodClients(j.clients || []);
      } else {
        showToast(j?.error || 'Could not load unmoderated items');
      }
    } catch {
      showToast('Backend unreachable while loading unmoderated items');
    } finally {
      setUnmodLoading(false);
    }
  }

  function openUnmodEditor(item) {
    setEditUnmod(item);
    if (item.item_type === 'signup') {
      setUnmodForm({
        item_type: 'signup',
        id: item.id,
        company_name: item.company_name || item.full_name || '',
        full_name: item.full_name || '',
        email: item.email || '',
        phone: item.phone || '',
        plan_tier: 'trial',
        notes: item.notes || '',
      });
    } else {
      setUnmodForm({
        item_type: 'enquiry',
        id: item.id,
        client_id: item.client_id || unmodClients[0]?.id || '',
        buyer_name: item.buyer_name || '',
        phone: item.phone || '',
        email: item.email || '',
        product_name: item.product_name || '',
        message: item.message || '',
      });
    }
  }

  async function saveAndActivateUnmod(e) {
    e.preventDefault();
    setBusyId('unmod-save');
    try {
      const r = await adminFetch(`${BACKEND_URL}/api/crm/admin/unmoderated/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(unmodForm),
      });
      const j = await r.json();
      if (j?.ok) {
        showToast(j.message || 'Activated & made live!');
        setEditUnmod(null);
        loadUnmoderated();
        loadOverview();
      } else {
        showToast(j?.error || 'Activation failed');
      }
    } catch (err) {
      showToast(err.message || 'Could not activate');
    } finally {
      setBusyId('');
    }
  }

  async function loadWebhookLogs(nextProvider = webhookProviderFilter, nextStatus = webhookStatusFilter) {
    setWebhookLogsLoading(true);
    setWebhookLogsMsg('');
    try {
      const qs = new URLSearchParams({
        provider: nextProvider,
        status: nextStatus,
        limit: '60',
      });
      const r = await adminFetch(`${BACKEND_URL}/api/crm/admin/webhook-logs?${qs.toString()}`);
      const j = await r.json();
      if (j?.ok) {
        setWebhookLogs(j.logs || []);
      } else {
        setWebhookLogs([]);
        setWebhookLogsMsg(j?.error || 'Could not load webhook logs');
      }
    } catch {
      setWebhookLogs([]);
      setWebhookLogsMsg('Backend unreachable while loading webhook logs');
    } finally {
      setWebhookLogsLoading(false);
    }
  }

  async function clearWebhookLogs() {
    setBusyId('clear-wlogs');
    try {
      const r = await adminFetch(
        `${BACKEND_URL}/api/crm/admin/webhook-logs?provider=${encodeURIComponent(webhookProviderFilter)}`,
        { method: 'DELETE' }
      );
      const j = await r.json();
      if (j?.ok) {
        showToast('Webhook logs cleared');
        loadWebhookLogs();
        loadSyncStatus();
      } else {
        showToast(j?.error || 'Could not clear logs');
      }
    } catch (e) {
      showToast(e.message || 'Error clearing logs');
    } finally {
      setBusyId('');
    }
  }

  async function loadSyncStatus() {
    setSyncLoading(true);
    try {
      const r = await adminFetch(`${BACKEND_URL}/api/crm/admin/sync-status`);
      const j = await r.json();
      if (j?.ok) setSyncList(j.sellers || []);
      else showToast(j?.error || 'Could not load sync status');
    } catch {
      showToast('Backend unreachable while loading sync status');
    } finally {
      setSyncLoading(false);
    }
  }

  async function runTradeIndiaSyncNow(clientId) {
    setBusyId(`ti-${clientId}`);
    try {
      const r = await adminFetch(`${BACKEND_URL}/api/crm/admin/sync-tradeindia/${clientId}`, {
        method: 'POST',
      });
      const j = await r.json();
      setSyncResults((prev) => ({
        ...prev,
        [clientId]: j.ok
          ? `TradeIndia: fetched ${j.fetched}, inserted ${j.inserted}, skipped ${j.skipped} (${j.range})`
          : `TradeIndia Error: ${j.error || 'Sync failed'}`,
      }));
      if (j.ok && j.inserted > 0) loadSyncStatus();
    } catch (e) {
      setSyncResults((prev) => ({ ...prev, [clientId]: `TradeIndia Error: ${e.message}` }));
    } finally {
      setBusyId('');
    }
  }

  async function testWebhook(clientId, provider = 'bs_sangnex') {
    setBusyId(`${provider}-${clientId}`);
    const label = provider === 'indiamart' ? 'IndiaMART' : 'BS SANGNEX';
    try {
      const r = await adminFetch(
        `${BACKEND_URL}/api/crm/admin/test-webhook/${clientId}?provider=${encodeURIComponent(provider)}`,
        { method: 'POST' }
      );
      const j = await r.json();
      setSyncResults((prev) => ({
        ...prev,
        [clientId]: j.ok
          ? `${label} (${j.token_hint}): ${j.message}`
          : `${label} Error: ${j.error || 'Test failed'}`,
      }));
      loadWebhookLogs();
      loadSyncStatus();
    } catch (e) {
      setSyncResults((prev) => ({ ...prev, [clientId]: `${label} Error: ${e.message}` }));
    } finally {
      setBusyId('');
    }
  }

  async function checkBackendHealth() {
    setBackendStatus('checking');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(BACKEND_URL, { signal: controller.signal });
      clearTimeout(timer);
      setBackendStatus(res.ok ? 'up' : 'sleeping');
    } catch (_) {
      clearTimeout(timer);
      setBackendStatus('sleeping');
    }
  }

  async function loadOverview() {
    setLoading(true);
    setErrorMsg('');
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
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

    const next = {
      clients: Array.isArray(res?.clients) ? res.clients : [],
      signup_leads: Array.isArray(res?.signup_leads) ? res.signup_leads : [],
      voice_sellers: Array.isArray(res?.voice_sellers) ? res.voice_sellers : [],
      voice_call_logs: Array.isArray(res?.voice_call_logs) ? res.voice_call_logs : [],
      otp_today: Array.isArray(res?.otp_today) ? res.otp_today : [],
      audit_logs: Array.isArray(res?.audit_logs) ? res.audit_logs : [],
      app_settings: res?.app_settings && typeof res.app_settings === 'object' ? res.app_settings : {},
      support_requests: Array.isArray(res?.support_requests) ? res.support_requests : [],
      lead_counts: res?.lead_counts && typeof res.lead_counts === 'object' ? res.lead_counts : {},
    };
    setData(next);

    if (next.app_settings?.offer_banner) {
      setOfferForm((prev) => ({ ...prev, ...next.app_settings.offer_banner }));
    }
    if (next.app_settings?.announcement_banner) {
      setAnnounceForm((prev) => ({ ...prev, ...next.app_settings.announcement_banner }));
    }

    const noteMap = {};
    next.signup_leads.forEach((s) => {
      noteMap[s.id] = s.admin_notes || '';
    });
    setSignupNotes(noteMap);
    setLoading(false);
  }

  useEffect(() => {
    loadOverview();
    checkBackendHealth();
  }, []);

  const nowMs = Date.now();
  const voiceByClient = useMemo(() => {
    const map = {};
    data.voice_sellers.forEach((v) => {
      if (v.client_id) map[v.client_id] = v;
    });
    return map;
  }, [data.voice_sellers]);

  const enrichedClients = useMemo(() => {
    return data.clients.map((c) => {
      const sd = c.supplier_details || {};
      const email = sd.email || c.email || '';
      const phone = sd.phone || sd.mobile || sd.whatsapp || '';
      const tier = (c.plan_tier || 'trial').toLowerCase();
      const baseEndMs = c.trial_extended_until
        ? new Date(c.trial_extended_until).getTime()
        : c.created_at
        ? new Date(c.created_at).getTime() + 7 * 86400000
        : nowMs + 7 * 86400000;
      const daysLeft = Math.max(0, Math.ceil((baseEndMs - nowMs) / 86400000));
      const isTrial = tier === 'trial';
      const isExpired = isTrial && daysLeft === 0;
      const isExpiringSoon = isTrial && daysLeft > 0 && daysLeft <= 2;
      const lastActive = c.last_active_at || c.created_at;
      const inactiveDays = lastActive
        ? Math.floor((nowMs - new Date(lastActive).getTime()) / 86400000)
        : 0;
      const leadCount = Number(data.lead_counts?.[c.id] || 0);
      const voice = voiceByClient[c.id] || null;
      const aiCost = Number(c.monthly_ai_cost_inr || 0);
      const planPrice =
        tier === 'pro'
          ? Number(offerForm.pro_price || 1999)
          : tier === 'basic'
          ? Number(offerForm.basic_price || 999)
          : 0;
      const marginInr = planPrice - aiCost;

      const onboarding = {
        profile: Boolean(c.company_name),
        phone: Boolean(phone),
        voiceLink: Boolean(voice),
        leads: leadCount > 0,
      };
      const doneSteps = Object.values(onboarding).filter(Boolean).length;

      return {
        ...c,
        email,
        phone,
        tier,
        daysLeft,
        isTrial,
        isExpired,
        isExpiringSoon,
        inactiveDays,
        leadCount,
        voice,
        aiCost,
        planPrice,
        marginInr,
        onboarding,
        doneSteps,
      };
    });
  }, [data.clients, data.lead_counts, voiceByClient, offerForm.basic_price, offerForm.pro_price, nowMs]);

  const metrics = useMemo(() => {
    const basicCount = enrichedClients.filter((c) => c.tier === 'basic' && !c.is_suspended).length;
    const proCount = enrichedClients.filter((c) => c.tier === 'pro' && !c.is_suspended).length;
    const paidCount = basicCount + proCount;
    const mrr =
      basicCount * Number(offerForm.basic_price || 999) +
      proCount * Number(offerForm.pro_price || 1999);
    const expiringCount = enrichedClients.filter((c) => c.isTrial && c.daysLeft <= 2).length;
    const inactiveCount = enrichedClients.filter((c) => c.inactiveDays >= 7 && !c.is_suspended).length;
    const suspendedCount = enrichedClients.filter((c) => c.is_suspended).length;
    const otpBlocked = data.otp_today.filter((o) => Number(o.otp_count) >= 3).length;
    const openSupport = data.support_requests.filter((r) => r.status === 'open').length;
    const totalSignups = data.signup_leads.length + enrichedClients.length;
    const trialPct = totalSignups ? Math.round((enrichedClients.length / totalSignups) * 100) : 0;
    const paidPct = enrichedClients.length ? Math.round((paidCount / enrichedClients.length) * 100) : 0;
    return {
      basicCount,
      proCount,
      paidCount,
      mrr,
      expiringCount,
      inactiveCount,
      suspendedCount,
      otpBlocked,
      openSupport,
      totalSignups,
      trialPct,
      paidPct,
    };
  }, [enrichedClients, data.otp_today, data.support_requests, data.signup_leads, offerForm.basic_price, offerForm.pro_price]);

  const filteredSellers = useMemo(() => {
    const q = sellerSearch.trim().toLowerCase();
    return enrichedClients.filter((c) => {
      if (sellerFilter === 'trial' && !c.isTrial) return false;
      if (sellerFilter === 'expiring' && !(c.isTrial && c.daysLeft <= 2)) return false;
      if (sellerFilter === 'expired' && !c.isExpired) return false;
      if (sellerFilter === 'basic' && c.tier !== 'basic') return false;
      if (sellerFilter === 'pro' && c.tier !== 'pro') return false;
      if (sellerFilter === 'inactive' && c.inactiveDays < 7) return false;
      if (sellerFilter === 'suspended' && !c.is_suspended) return false;
      if (!q) return true;
      return (
        String(c.company_name || '').toLowerCase().includes(q) ||
        String(c.email || '').toLowerCase().includes(q) ||
        String(c.phone || '').toLowerCase().includes(q) ||
        String(c.plivo_number || '').toLowerCase().includes(q)
      );
    });
  }, [enrichedClients, sellerSearch, sellerFilter]);

  const filteredCalls = useMemo(() => {
    const q = callSearch.trim().toLowerCase();
    if (!q) return data.voice_call_logs;
    return data.voice_call_logs.filter((l) =>
      [l.caller_name, l.caller_phone, l.summary, l.ai_summary, l.language, l.seller_slug]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [data.voice_call_logs, callSearch]);

  async function updateClient(clientId, patch, label) {
    setBusyId(clientId);
    const { error } = await supabase.rpc('admin_update_client', {
      p_client_id: clientId,
      p_plan_tier: patch.plan_tier ?? null,
      p_extend_days: patch.extend_days ?? null,
      p_is_suspended: typeof patch.is_suspended === 'boolean' ? patch.is_suspended : null,
      p_admin_notes: patch.admin_notes ?? null,
      p_plivo_number: patch.plivo_number ?? null,
      p_voice_minutes_limit:
        typeof patch.voice_minutes_limit === 'number' ? patch.voice_minutes_limit : null,
    });
    setBusyId('');
    if (error) {
      showToast(`Error: ${error.message}`);
      return;
    }
    showToast(label || 'Seller updated');
    await loadOverview();
  }

  async function toggleVoiceSeller(voiceId, nextActive) {
    setBusyId(voiceId);
    const { error } = await supabase.rpc('admin_toggle_voice_seller', {
      p_seller_id: voiceId,
      p_is_active: nextActive,
    });
    setBusyId('');
    if (error) {
      showToast(`Error: ${error.message}`);
      return;
    }
    showToast(`Voice AI ${nextActive ? 'enabled' : 'disabled'}`);
    await loadOverview();
  }

  async function updateSignupLead(leadId, status) {
    setBusyId(leadId);
    const { error } = await supabase.rpc('admin_update_signup_lead', {
      p_lead_id: leadId,
      p_admin_status: status,
      p_admin_notes: signupNotes[leadId] || '',
    });
    setBusyId('');
    if (error) {
      showToast(`Error: ${error.message}`);
      return;
    }
    showToast(`Signup marked as ${status}`);
    await loadOverview();
  }

  async function saveSetting(key, value, label) {
    setBusyId(key);
    const { error } = await supabase.rpc('admin_save_app_setting', {
      p_key: key,
      p_value: value,
    });
    setBusyId('');
    if (error) {
      showToast(`Error: ${error.message}`);
      return;
    }
    showToast(`${label} saved live`);
    await loadOverview();
  }

  async function resolveSupport(reqId, status) {
    setBusyId(reqId);
    const { error } = await supabase.rpc('admin_resolve_support_request', {
      p_req_id: reqId,
      p_status: status,
      p_admin_notes: '',
    });
    setBusyId('');
    if (error) {
      showToast(`Error: ${error.message}`);
      return;
    }
    showToast(`Ticket marked ${status}`);
    await loadOverview();
  }

  function exportSellersCsv() {
    downloadCsv('bs-sangnex-sellers.csv', enrichedClients, [
      { label: 'Company', get: (r) => r.company_name },
      { label: 'Email', get: (r) => r.email },
      { label: 'Phone', get: (r) => r.phone },
      { label: 'Plan', get: (r) => r.tier.toUpperCase() },
      { label: 'Days Left', get: (r) => r.daysLeft },
      { label: 'Leads', get: (r) => r.leadCount },
      { label: 'Voice Slug', get: (r) => r.voice?.seller_slug || r.voice?.slug || '' },
      { label: 'Plivo Number', get: (r) => r.plivo_number || '' },
      { label: 'Plan Value INR', get: (r) => r.planPrice },
      { label: 'AI Cost INR', get: (r) => r.aiCost },
      { label: 'Suspended', get: (r) => (r.is_suspended ? 'YES' : 'NO') },
      { label: 'Created At', get: (r) => r.created_at },
    ]);
  }

  function exportCallsCsv() {
    downloadCsv('bs-sangnex-voice-calls.csv', data.voice_call_logs, [
      { label: 'Date', get: (r) => r.created_at },
      { label: 'Seller Slug', get: (r) => r.seller_slug || '' },
      { label: 'Caller Name', get: (r) => r.caller_name || '' },
      { label: 'Caller Phone', get: (r) => r.caller_phone || '' },
      { label: 'Language', get: (r) => r.language || '' },
      { label: 'Duration (s)', get: (r) => r.duration_sec || r.duration || 0 },
      { label: 'Summary', get: (r) => r.ai_summary || r.summary || '' },
    ]);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-sm text-slate-600">
        Loading Admin Control Suite...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-sm">
          <div className="text-center space-y-1">
            <h1 className="text-lg font-bold text-slate-900">BS Sangnex Admin Login</h1>
            <p className="text-xs text-slate-500">Sign in directly to open Admin Control (authorized owner only).</p>
          </div>
          <button
            type="button"
            disabled={adminLoginBusy}
            onClick={handleAdminGoogleLogin}
            className="w-full py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>Continue with Google (Admin)</span>
          </button>
          <div className="text-center text-[11px] font-semibold text-slate-400">OR</div>
          {!adminOtpSent ? (
            <form onSubmit={handleAdminMagicLink} className="space-y-2.5">
              <input
                type="email"
                required
                value={adminLoginEmail}
                onChange={(e) => setAdminLoginEmail(e.target.value)}
                placeholder="admin@email.com"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
              <button
                type="submit"
                disabled={adminLoginBusy}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-semibold disabled:opacity-50"
              >
                {adminLoginBusy ? 'Sending OTP...' : 'Send Admin Login OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminVerifyOtp} className="space-y-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">Enter 6-Digit Admin OTP</span>
                <button
                  type="button"
                  onClick={() => {
                    setAdminOtpSent(false);
                    setAdminOtpCode('');
                    setAdminLoginMsg('');
                    setAdminLoginError(false);
                  }}
                  className="text-[11px] font-semibold text-blue-600 hover:underline"
                >
                  Change Email
                </button>
              </div>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                value={adminOtpCode}
                onChange={(e) => setAdminOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="------"
                className="w-full px-3 py-2.5 border border-slate-300 bg-white rounded-xl text-xl font-bold text-center font-mono tracking-[0.4em] text-slate-900"
              />
              <button
                type="submit"
                disabled={adminLoginBusy || adminOtpCode.length < 6}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold disabled:opacity-50"
              >
                {adminLoginBusy ? 'Verifying...' : 'Verify OTP & Open Admin'}
              </button>
              <button
                type="button"
                onClick={handleAdminMagicLink}
                disabled={adminLoginBusy || adminOtpCooldown > 0}
                className="w-full py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-100 disabled:opacity-50"
              >
                {adminOtpCooldown > 0 ? `Resend OTP in ${adminOtpCooldown}s` : 'Resend OTP'}
              </button>
            </form>
          )}
          {adminLoginMsg && (
            <p className={`text-xs text-center rounded-lg p-2 border ${
              adminLoginError
                ? 'text-red-700 bg-red-50 border-red-100'
                : 'text-emerald-700 bg-emerald-50 border-emerald-100'
            }`}>
              {adminLoginMsg}
            </p>
          )}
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
          <p className="text-xs text-red-700 bg-red-50 p-2.5 rounded-lg border border-red-100">{errorMsg}</p>
          <div className="flex gap-2 flex-wrap">
            <button
              type="button"
              onClick={async () => {
                await supabase.auth.signOut();
                setUser(null);
                setErrorMsg('');
              }}
              className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold"
            >
              Switch Email / Sign Out
            </button>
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

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-5 pb-14">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg max-w-sm">
          {toast}
        </div>
      )}

      <div className="max-w-6xl mx-auto space-y-4">
        {/* Top Header + Live Health Strip */}
        <header className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-slate-900">BS Sangnex AI CRM — Admin Control</h1>
              <p className="text-xs text-slate-500">Owner: {user.email}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportSellersCsv}
                className="px-2.5 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold"
              >
                Export Sellers CSV
              </button>
              <button
                type="button"
                onClick={exportCallsCsv}
                className="px-2.5 py-1.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg text-xs font-semibold"
              >
                Export Calls CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  loadOverview();
                  checkBackendHealth();
                }}
                className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold"
              >
                Refresh
              </button>
              <Link href="/dashboard" className="px-3 py-1.5 bg-slate-100 text-slate-800 rounded-lg text-xs font-semibold">
                Dashboard
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Supabase: Connected
            </span>
            <span
              className={`inline-flex items-center gap-1.5 ${
                backendStatus === 'up'
                  ? 'text-emerald-700'
                  : backendStatus === 'sleeping'
                  ? 'text-amber-700'
                  : 'text-slate-500'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  backendStatus === 'up'
                    ? 'bg-emerald-500'
                    : backendStatus === 'sleeping'
                    ? 'bg-amber-500'
                    : 'bg-slate-400'
                }`}
              />
              Render API:{' '}
              {backendStatus === 'up'
                ? 'Online'
                : backendStatus === 'sleeping'
                ? 'Sleeping / Waking (~50s)'
                : 'Checking...'}
            </span>
            <span className="text-slate-500">Offer Banner: {offerForm.enabled ? 'ON' : 'OFF'}</span>
            {announceForm.maintenance_mode && (
              <span className="text-red-700 font-bold">Maintenance Mode: ON</span>
            )}
          </div>
        </header>

        {/* 6 Clickable KPI Cards */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <button type="button" onClick={() => setActiveTab('overview')} className="text-left p-3.5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-blue-400">
            <div className="text-[10px] font-bold uppercase text-slate-500">Est. MRR</div>
            <div className="text-xl font-extrabold text-emerald-700 mt-1">₹{metrics.mrr.toLocaleString('en-IN')}</div>
            <div className="text-[11px] text-slate-500">{metrics.paidCount} paid sellers</div>
          </button>

          <button type="button" onClick={() => { setSellerFilter('expiring'); setActiveTab('sellers'); }} className="text-left p-3.5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-red-400">
            <div className="text-[10px] font-bold uppercase text-slate-500">Trials Expiring</div>
            <div className="text-xl font-extrabold text-red-600 mt-1">{metrics.expiringCount}</div>
            <div className="text-[11px] text-slate-500">≤ 2 days left</div>
          </button>

          <button type="button" onClick={() => setActiveTab('signups')} className="text-left p-3.5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-amber-400">
            <div className="text-[10px] font-bold uppercase text-slate-500">Abandoned</div>
            <div className="text-xl font-extrabold text-amber-600 mt-1">{data.signup_leads.length}</div>
            <div className="text-[11px] text-slate-500">Partial signups</div>
          </button>

          <button type="button" onClick={() => { setSellerFilter('all'); setActiveTab('sellers'); }} className="text-left p-3.5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-blue-400">
            <div className="text-[10px] font-bold uppercase text-slate-500">Total Sellers</div>
            <div className="text-xl font-extrabold text-blue-700 mt-1">{enrichedClients.length}</div>
            <div className="text-[11px] text-slate-500">{metrics.inactiveCount} inactive (7d+)</div>
          </button>

          <button type="button" onClick={() => setActiveTab('calls')} className="text-left p-3.5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-emerald-400">
            <div className="text-[10px] font-bold uppercase text-slate-500">Voice AI Calls</div>
            <div className="text-xl font-extrabold text-emerald-600 mt-1">{data.voice_call_logs.length}</div>
            <div className="text-[11px] text-slate-500">Logged calls</div>
          </button>

          <button type="button" onClick={() => setActiveTab('security')} className="text-left p-3.5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-slate-400">
            <div className="text-[10px] font-bold uppercase text-slate-500">OTP / Tickets</div>
            <div className="text-xl font-extrabold text-slate-900 mt-1">{metrics.otpBlocked} / {metrics.openSupport}</div>
            <div className="text-[11px] text-slate-500">3/3 limit · Open help</div>
          </button>
        </section>

        {/* Scrollable Navigation Tabs */}
        <nav className="flex gap-1.5 overflow-x-auto pb-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                if (t.id === 'sync') {
                  loadSyncStatus();
                  loadWebhookLogs();
                }
                if (t.id === 'unmoderated') loadUnmoderated();
              }}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                activeTab === t.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {t.label}
              {t.id === 'support' && metrics.openSupport > 0 ? ` (${metrics.openSupport})` : ''}
            </button>
          ))}
        </nav>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Conversion Funnel</h2>
              <div className="space-y-2.5 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-slate-700">Signup Started (incl. Abandoned)</span>
                    <span className="font-bold text-slate-900">{metrics.totalSignups} (100%)</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-slate-600 rounded-full" style={{ width: '100%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-slate-700">Registered Sellers (Trial / Active)</span>
                    <span className="font-bold text-blue-700">{enrichedClients.length} ({metrics.trialPct}%)</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full" style={{ width: `${metrics.trialPct}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-slate-700">Paid Plans (Basic + Pro)</span>
                    <span className="font-bold text-emerald-700">{metrics.paidCount} ({metrics.paidPct}% of sellers)</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${metrics.paidPct}%` }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Plan &amp; Revenue Breakdown (excl. 18% GST)</h2>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
                  <div className="text-[10px] font-bold text-amber-800 uppercase">Trial</div>
                  <div className="text-lg font-extrabold text-amber-700">{enrichedClients.filter((c) => c.tier === 'trial').length}</div>
                </div>
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                  <div className="text-[10px] font-bold text-blue-800 uppercase">Basic (₹{offerForm.basic_price})</div>
                  <div className="text-lg font-extrabold text-blue-700">{metrics.basicCount}</div>
                </div>
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                  <div className="text-[10px] font-bold text-emerald-800 uppercase">Pro (₹{offerForm.pro_price})</div>
                  <div className="text-lg font-extrabold text-emerald-700">{metrics.proCount}</div>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Suspended accounts: <strong>{metrics.suspendedCount}</strong> · Inactive (7+ days):{' '}
                <strong>{metrics.inactiveCount}</strong>
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm md:col-span-2 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Action Needed: Expiring / Expired Trials ({metrics.expiringCount})</h2>
                <button type="button" onClick={() => { setSellerFilter('expiring'); setActiveTab('sellers'); }} className="text-xs font-semibold text-blue-700">
                  Open All Sellers →
                </button>
              </div>
              {metrics.expiringCount === 0 ? (
                <p className="text-xs text-slate-500">No trials expiring right now.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {enrichedClients.filter((c) => c.isTrial && c.daysLeft <= 2).slice(0, 8).map((c) => (
                    <div key={c.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <button type="button" onClick={() => openSellerModal(c)} className="text-left hover:underline">
                        <div className="font-bold text-slate-900">{c.company_name || 'Unnamed Seller'}</div>
                        <div className="text-slate-500">
                          {c.email || '-'} · <span className="text-red-600 font-semibold">{c.daysLeft}d left</span>
                        </div>
                      </button>
                      <div className="flex flex-wrap gap-1.5">
                        <button type="button" disabled={busyId === c.id} onClick={() => updateClient(c.id, { extend_days: 7 }, '+7 days trial added')} className="px-2.5 py-1 bg-amber-100 text-amber-900 rounded-lg font-semibold">+7d Trial</button>
                        <button type="button" disabled={busyId === c.id} onClick={() => updateClient(c.id, { plan_tier: 'basic' }, 'Upgraded to Basic')} className="px-2.5 py-1 bg-blue-600 text-white rounded-lg font-semibold">Set Basic</button>
                        {cleanWaPhone(c.phone) && (
                          <a href={`https://wa.me/${cleanWaPhone(c.phone)}?text=${encodeURIComponent(`Hello ${c.company_name || ''}, your BS Sangnex AI CRM trial is ending soon. Reply YES to activate the New Year Offer.`)}`} target="_blank" rel="noreferrer" className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg font-semibold">
                            WA Follow-Up
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SELLERS */}
        {activeTab === 'sellers' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <input
                type="text"
                value={sellerSearch}
                onChange={(e) => setSellerSearch(e.target.value)}
                placeholder="Search company, email, phone, or Plivo number..."
                className="flex-1 min-w-[210px] px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  ['all', 'All'],
                  ['trial', 'Trial'],
                  ['expiring', 'Expiring'],
                  ['expired', 'Expired'],
                  ['basic', 'Basic'],
                  ['pro', 'Pro'],
                  ['inactive', 'Inactive 7d+'],
                  ['suspended', 'Suspended'],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSellerFilter(k)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border ${
                      sellerFilter === k
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredSellers.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">No sellers match this filter.</p>
              ) : (
                filteredSellers.map((c) => {
                  const voiceSlug = c.voice?.seller_slug || c.voice?.slug || '';
                  const voiceUrl = voiceSlug ? `https://bssangnex.info/voice/?seller=${voiceSlug}` : '';
                  return (
                    <div key={c.id} className="py-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openSellerModal(c)}
                          className="text-left space-y-0.5 flex-1 min-w-[220px] rounded-xl p-1 -m-1 hover:bg-slate-50 transition"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-indigo-700 hover:underline">
                              {c.company_name || 'Unnamed Company'}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              c.tier === 'pro' ? 'bg-emerald-100 text-emerald-800'
                                : c.tier === 'basic' ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              {PLAN_LABELS[c.tier] || c.tier}
                            </span>
                            {c.is_suspended && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">SUSPENDED</span>
                            )}
                            {c.isTrial && (
                              <span className={`text-[11px] font-semibold ${c.daysLeft <= 2 ? 'text-red-600' : 'text-slate-500'}`}>
                                {c.daysLeft}d left
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            {c.email || 'No email'} · {c.phone || 'No phone'} · Leads: <strong>{c.leadCount}</strong> · Inactive: <strong>{c.inactiveDays}d</strong>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 pt-0.5">
                            <span>Onboarding: <strong>{c.doneSteps}/4</strong></span>
                            <span className={c.onboarding.profile ? 'text-emerald-700' : 'text-slate-400'}>Profile</span>
                            <span className={c.onboarding.phone ? 'text-emerald-700' : 'text-slate-400'}>Phone</span>
                            <span className={c.onboarding.voiceLink ? 'text-emerald-700' : 'text-slate-400'}>Voice Link</span>
                            <span className={c.onboarding.leads ? 'text-emerald-700' : 'text-slate-400'}>First Lead</span>
                            {c.aiCost > 0 && (
                              <span className={c.marginInr >= 0 ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                                · AI Cost ₹{c.aiCost} (Margin ₹{c.marginInr})
                              </span>
                            )}
                          </div>
                        </button>

                        <div className="flex flex-wrap gap-1.5">
                          <button type="button" disabled={busyId === c.id} onClick={() => updateClient(c.id, { extend_days: 7 }, '+7 days trial extended')} className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-[11px] font-semibold">+7d Trial</button>
                          <button type="button" disabled={busyId === c.id} onClick={() => updateClient(c.id, { plan_tier: 'basic' }, 'Plan set to Basic')} className="px-2.5 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg text-[11px] font-semibold">Basic</button>
                          <button type="button" disabled={busyId === c.id} onClick={() => updateClient(c.id, { plan_tier: 'pro' }, 'Plan set to Pro')} className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-[11px] font-semibold">Pro</button>
                          <button type="button" disabled={busyId === c.id} onClick={() => updateClient(c.id, { is_suspended: !c.is_suspended }, c.is_suspended ? 'Seller resumed' : 'Seller suspended')} className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-lg text-[11px] font-semibold">{c.is_suspended ? 'Resume' : 'Suspend'}</button>
                          <button type="button" onClick={() => openSellerModal(c)} className="px-2.5 py-1 bg-slate-900 text-white rounded-lg text-[11px] font-semibold">Edit / Inspect</button>
                        </div>
                      </div>

                      {voiceUrl && (
                        <div className="flex flex-wrap items-center gap-2 text-[11px] bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5">
                          <span className="font-mono text-slate-700 truncate max-w-full">{voiceUrl}</span>
                          <button type="button" onClick={() => { navigator.clipboard?.writeText(voiceUrl); showToast('Voice link copied'); }} className="text-blue-700 font-semibold">Copy</button>
                          <button type="button" disabled={busyId === c.voice?.id} onClick={() => toggleVoiceSeller(c.voice.id, c.voice.is_active === false)} className={`font-semibold ${c.voice?.is_active === false ? 'text-emerald-700' : 'text-red-600'}`}>
                            {c.voice?.is_active === false ? 'Enable Voice' : 'Disable Voice'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SIGNUPS */}
        {activeTab === 'signups' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Abandoned / Partial Registrations ({data.signup_leads.length})</h2>
            {data.signup_leads.length === 0 ? (
              <p className="text-xs text-slate-500">No partial signups captured yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.signup_leads.map((row) => (
                  <div key={row.id} className="py-3 space-y-2 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900">{row.company_name || row.full_name || row.email}</div>
                        <div className="text-slate-500">
                          {row.email} · {row.phone || 'No phone'} · Stage: <strong>{row.status || 'started'}</strong> · {fmtDate(row.updated_at || row.created_at)}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {cleanWaPhone(row.phone) && (
                          <>
                            <a href={`https://wa.me/${cleanWaPhone(row.phone)}?text=${encodeURIComponent(`Hello ${row.full_name || ''}, need help finishing your BS Sangnex AI CRM setup?`)}`} target="_blank" rel="noreferrer" className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg font-semibold">WhatsApp</a>
                            <a href={`tel:${row.phone}`} className="px-2.5 py-1 bg-slate-900 text-white rounded-lg font-semibold">Call</a>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select value={row.admin_status || 'new'} onChange={(e) => updateSignupLead(row.id, e.target.value)} className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 font-semibold">
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="converted">Converted</option>
                        <option value="not_interested">Not Interested</option>
                      </select>
                      <input type="text" value={signupNotes[row.id] ?? ''} onChange={(e) => setSignupNotes((prev) => ({ ...prev, [row.id]: e.target.value }))} placeholder="Add follow-up note..." className="flex-1 min-w-[180px] px-2.5 py-1.5 border border-slate-200 rounded-lg" />
                      <button type="button" disabled={busyId === row.id} onClick={() => updateSignupLead(row.id, row.admin_status || 'contacted')} className="px-3 py-1.5 bg-blue-700 text-white rounded-lg font-semibold">Save</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: VOICE AI */}
        {activeTab === 'calls' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Voice AI Call Logs ({filteredCalls.length})</h2>
              <input type="text" value={callSearch} onChange={(e) => setCallSearch(e.target.value)} placeholder="Search caller, seller, language, summary..." className="w-full sm:w-64 px-3 py-1.5 border border-slate-200 rounded-xl text-xs" />
            </div>
            {filteredCalls.length === 0 ? (
              <p className="text-xs text-slate-500">No Voice AI calls found.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredCalls.map((l, idx) => (
                  <div key={l.id || idx} className="py-3 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-slate-900">
                        {l.caller_name || 'Buyer'} ({l.caller_phone || '-'})
                        <span className="ml-2 font-normal text-slate-500">{l.seller_slug || '-'} · {l.language || '-'} · {l.duration_sec || l.duration || 0}s</span>
                      </div>
                      <span className="text-slate-400">{fmtDate(l.created_at)}</span>
                    </div>
                    <p className="text-slate-700">{l.ai_summary || l.summary || 'No AI summary recorded.'}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: SECURITY */}
        {activeTab === 'security' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Today&apos;s OTP Rate Monitor (Max 3 OTP / Day)</h2>
            {data.otp_today.length === 0 ? (
              <p className="text-xs text-slate-500">No OTP requests recorded today.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {data.otp_today.map((o, i) => (
                  <div key={`${o.email}-${i}`} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-slate-900">{o.email}</div>
                      <div className="text-slate-500">Last: {fmtDate(o.last_otp_at)}</div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full font-bold ${Number(o.otp_count) >= 3 ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                      {o.otp_count} / 3 OTP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: SUPPORT */}
        {activeTab === 'support' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Seller Help &amp; Callback Requests ({data.support_requests.length})</h2>
            {data.support_requests.length === 0 ? (
              <p className="text-xs text-slate-500">No support requests right now.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {data.support_requests.map((r) => (
                  <div key={r.id} className="py-3 flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-900">{r.company_name || r.email} — {r.subject}</div>
                      <div className="text-slate-500">{r.email} · {r.phone || '-'} · {fmtDate(r.created_at)}</div>
                      <p className="text-slate-700">{r.message}</p>
                    </div>
                    <button type="button" disabled={busyId === r.id} onClick={() => resolveSupport(r.id, r.status === 'resolved' ? 'open' : 'resolved')} className={`px-2.5 py-1 rounded-lg font-semibold ${r.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-900 text-white'}`}>
                      {r.status === 'resolved' ? 'Resolved (Reopen)' : 'Mark Resolved'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 7: OFFERS */}
        {activeTab === 'offers' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Dynamic Offer Banner</h2>
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input type="checkbox" checked={Boolean(offerForm.enabled)} onChange={(e) => setOfferForm((p) => ({ ...p, enabled: e.target.checked }))} />
                  Enabled
                </label>
              </div>
              <input type="text" value={offerForm.badge || ''} onChange={(e) => setOfferForm((p) => ({ ...p, badge: e.target.value }))} placeholder="Offer badge text" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              <textarea rows={2} value={offerForm.text || ''} onChange={(e) => setOfferForm((p) => ({ ...p, text: e.target.value }))} placeholder="Main banner message" className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              <div className="grid grid-cols-3 gap-2">
                <label className="text-[11px] text-slate-600">
                  Basic (₹)
                  <input type="number" value={offerForm.basic_price ?? 999} onChange={(e) => setOfferForm((p) => ({ ...p, basic_price: Number(e.target.value) }))} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" />
                </label>
                <label className="text-[11px] text-slate-600">
                  Pro (₹)
                  <input type="number" value={offerForm.pro_price ?? 1999} onChange={(e) => setOfferForm((p) => ({ ...p, pro_price: Number(e.target.value) }))} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs" />
                </label>
                <label className="text-[11px] text-slate-600">
                  Expiry Date
                  <input type="date" value={offerForm.expires_at || ''} onChange={(e) => setOfferForm((p) => ({ ...p, expires_at: e.target.value }))} className="mt-1 w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs" />
                </label>
              </div>
              <button type="button" disabled={busyId === 'offer_banner'} onClick={() => saveSetting('offer_banner', offerForm, 'Offer banner')} className="w-full py-2 bg-blue-700 text-white rounded-xl text-xs font-semibold">Save Offer Banner Live</button>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
              <h2 className="text-sm font-bold text-slate-900">Global Announcement / Maintenance</h2>
              <div className="flex flex-wrap gap-4 text-xs font-semibold">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={Boolean(announceForm.enabled)} onChange={(e) => setAnnounceForm((p) => ({ ...p, enabled: e.target.checked }))} />
                  Show Banner
                </label>
                <label className="inline-flex items-center gap-2 text-red-700">
                  <input type="checkbox" checked={Boolean(announceForm.maintenance_mode)} onChange={(e) => setAnnounceForm((p) => ({ ...p, maintenance_mode: e.target.checked }))} />
                  Maintenance Mode
                </label>
              </div>
              <textarea rows={3} value={announceForm.message || ''} onChange={(e) => setAnnounceForm((p) => ({ ...p, message: e.target.value }))} placeholder="e.g. Scheduled update tonight at 11:30 PM IST (5 min downtime)." className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs" />
              <button type="button" disabled={busyId === 'announcement_banner'} onClick={() => saveSetting('announcement_banner', announceForm, 'Announcement banner')} className="w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold">Save Announcement Live</button>
            </div>
          </div>
        )}

        {/* TAB 8: AUDIT LOG */}
        {activeTab === 'audit' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Admin Audit Log ({data.audit_logs.length})</h2>
            {data.audit_logs.length === 0 ? (
              <p className="text-xs text-slate-500">No admin changes recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {data.audit_logs.map((a) => (
                  <div key={a.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-slate-900">{a.action}</span>{' '}
                      <span className="text-slate-500">on {a.target_type} ({a.target_id || '-'}) by <strong>{a.admin_email}</strong></span>
                    </div>
                    <span className="text-slate-400">{fmtDate(a.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 9: LEAD SYNC CONTROL CENTER + WEBHOOK ERROR LOGS (BS SANGNEX & INDIAMART) */}
        {activeTab === 'sync' && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Lead Sync Control Center</h2>
                <p className="text-xs text-slate-500">
                  Check BS SANGNEX, IndiaMART, TradeIndia &amp; WhatsApp status per seller, test webhooks, and view exact failed incoming enquiry reasons.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowErrorGuide((v) => !v)}
                  className="px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold"
                >
                  {showErrorGuide ? 'Hide Error Fix Guide' : 'Error Fix Guide'}
                </button>
                <button
                  type="button"
                  disabled={syncLoading}
                  onClick={() => { loadSyncStatus(); loadWebhookLogs(); }}
                  className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                >
                  {syncLoading ? 'Refreshing...' : 'Refresh All'}
                </button>
              </div>
            </div>

            {/* COLLAPSIBLE ERROR FIX GUIDE */}
            {showErrorGuide && (
              <div className="bg-indigo-50/50 border border-indigo-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Error Fix Guide (BS SANGNEX, IndiaMART &amp; TradeIndia)
                    </h3>
                    <p className="text-[11px] text-slate-600">
                      Jab bhi koi enquiry land na ho ya webhook error aaye, neeche diye gaye fix follow karo.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowErrorGuide(false)}
                    className="text-xs font-bold text-indigo-700 px-2 py-0.5"
                  >
                    Close
                  </button>
                </div>

                <div className="overflow-x-auto bg-white border border-indigo-100 rounded-xl">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3 font-bold">Error Message</th>
                        <th className="py-2 px-3 font-bold">Kya dikkat hai</th>
                        <th className="py-2 px-3 font-bold">Kaise sahi karein</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      <tr>
                        <td className="py-2 px-3 font-mono text-red-700">Invalid webhook token (HTTP 401)</td>
                        <td className="py-2 px-3">Source portal aur CRM ka token alag hai</td>
                        <td className="py-2 px-3">Seller Settings se token copy karke seller.bssangnex.com ya IndiaMART mein bilkul wahi token paste karke Save karo.</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono text-red-700">Integration row not found / Disabled</td>
                        <td className="py-2 px-3">Toggle OFF hai ya setup nahi hua</td>
                        <td className="py-2 px-3">Seller ko bolo Settings mein us source ka toggle ON karke token Save kare.</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono text-amber-800">Missing TradeIndia credentials</td>
                        <td className="py-2 px-3">api_url, user_id, profile_id ya api_key khali hai</td>
                        <td className="py-2 px-3">Error mein likhi field Seller Settings mein bhar kar Save karo.</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono text-red-700">TradeIndia HTTP 401 / 403</td>
                        <td className="py-2 px-3">API key galat ya expire ho chuki hai</td>
                        <td className="py-2 px-3">TradeIndia seller panel se nayi API key / user ID check karke update karo.</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono text-amber-800">Non-JSON response / object instead of array</td>
                        <td className="py-2 px-3">api_url galat hai ya TradeIndia error bhej raha hai</td>
                        <td className="py-2 px-3">Black result bar mein response text padho aur URL / date format check karo.</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-mono text-red-700">table webhook_logs does not exist</td>
                        <td className="py-2 px-3">SQL migration run nahi hua hai</td>
                        <td className="py-2 px-3">Supabase → SQL Editor mein sql/webhook_logs.sql paste karke Run karo.</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-semibold text-slate-900">Koi log hi nahi aa raha</td>
                        <td className="py-2 px-3">Source se request Render tak nahi pahunch rahi</td>
                        <td className="py-2 px-3">Copy BS URL / Copy IM URL karke source portal mein exact URL verify karo.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="text-[11px] text-slate-600 bg-white border border-indigo-100 rounded-xl p-2.5">
                  <strong>Fetch Window:</strong> <strong>TradeIndia</strong> (Sync TI Now) pichhle <strong>7 din</strong> ki enquiries fetch karta hai (max 20 per click). <strong>BS SANGNEX</strong> aur <strong>IndiaMART</strong> real-time webhook hain — connect hone ke baad har nayi enquiry turant land hoti hai.
                </div>
              </div>
            )}

            {/* LIVE INCOMING WEBHOOK LOGS PANEL */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Webhook Error &amp; Event Logs (BS SANGNEX &amp; IndiaMART)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Shows why incoming enquiries failed (invalid token, missing phone, seller not found, etc.).
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <select
                    value={webhookProviderFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWebhookProviderFilter(val);
                      loadWebhookLogs(val, webhookStatusFilter);
                    }}
                    className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px] font-semibold bg-slate-50"
                  >
                    <option value="all">All Sources</option>
                    <option value="bs_sangnex">BS SANGNEX</option>
                    <option value="indiamart">IndiaMART</option>
                  </select>
                  <select
                    value={webhookStatusFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setWebhookStatusFilter(val);
                      loadWebhookLogs(webhookProviderFilter, val);
                    }}
                    className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px] font-semibold bg-slate-50"
                  >
                    <option value="failed">Failed Only</option>
                    <option value="all">All Events</option>
                    <option value="success">Success</option>
                    <option value="skipped">Skipped</option>
                  </select>
                  <button
                    type="button"
                    disabled={webhookLogsLoading}
                    onClick={() => loadWebhookLogs()}
                    className="px-2.5 py-1.5 bg-slate-900 text-white rounded-lg text-[11px] font-semibold disabled:opacity-50"
                  >
                    {webhookLogsLoading ? 'Loading...' : 'Refresh Logs'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === 'clear-wlogs'}
                    onClick={clearWebhookLogs}
                    className="px-2.5 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-[11px] font-semibold disabled:opacity-50"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {webhookLogsMsg ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  {webhookLogsMsg}
                </div>
              ) : webhookLogsLoading && webhookLogs.length === 0 ? (
                <div className="text-xs text-slate-500 py-3 text-center">Loading webhook logs...</div>
              ) : webhookLogs.length === 0 ? (
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-500 text-center">
                  No matching webhook logs yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {webhookLogs.map((lg) => (
                    <div key={lg.id} className="py-2.5 text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            lg.provider === 'indiamart'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}>
                            {lg.provider === 'indiamart' ? 'IndiaMART' : 'BS SANGNEX'}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            lg.status === 'failed'
                              ? 'bg-red-100 text-red-700'
                              : lg.status === 'success'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            {lg.status}
                          </span>
                          {lg.http_status && (
                            <span className="text-[10px] font-mono text-slate-500">HTTP {lg.http_status}</span>
                          )}
                          {lg.token_hint && (
                            <span className="text-[10px] font-mono text-slate-500">token: {lg.token_hint}</span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">{fmtDate(lg.created_at)}</span>
                      </div>
                      <div className={`font-medium ${lg.status === 'failed' ? 'text-red-700' : 'text-slate-700'}`}>
                        {lg.error_message || 'No error message recorded'}
                      </div>
                      {lg.payload_preview && (
                        <div className="font-mono text-[10px] bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1.5 text-slate-600 break-all">
                          {lg.payload_preview}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {syncLoading && syncList.length === 0 ? (
              <div className="bg-white border rounded-2xl p-6 text-center text-xs text-slate-500">
                Loading seller sync status...
              </div>
            ) : syncList.length === 0 ? (
              <div className="bg-white border rounded-2xl p-6 text-center text-xs text-slate-500">
                No sellers found yet. Tap Refresh All.
              </div>
            ) : (
              <div className="space-y-3">
                {syncList.map((s) => (
                  <div key={s.client_id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900">{s.company_name}</span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold uppercase text-slate-700">
                            {s.plan_tier}
                          </span>
                          {!s.is_active && (
                            <span className="px-2 py-0.5 rounded bg-red-50 text-[10px] font-bold text-red-700">Inactive</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {s.email || 'No email'} · Total Leads: <strong>{s.leads.total}</strong> · Last Lead:{' '}
                          <strong>{s.leads.last_source || 'none'}</strong> ({fmtDate(s.leads.last_at)})
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => { navigator.clipboard?.writeText(s.bs_sangnex.webhook_url); showToast('BS SANGNEX webhook URL copied'); }}
                          className="px-2.5 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold"
                        >
                          Copy BS URL
                        </button>
                        <button
                          type="button"
                          onClick={() => { navigator.clipboard?.writeText(s.indiamart.webhook_url); showToast('IndiaMART webhook URL copied'); }}
                          className="px-2.5 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold"
                        >
                          Copy IM URL
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `bs_sangnex-${s.client_id}`}
                          onClick={() => testWebhook(s.client_id, 'bs_sangnex')}
                          className="px-2.5 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-semibold disabled:opacity-50"
                        >
                          {busyId === `bs_sangnex-${s.client_id}` ? 'Testing...' : 'Test BS'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `indiamart-${s.client_id}`}
                          onClick={() => testWebhook(s.client_id, 'indiamart')}
                          className="px-2.5 py-1.5 bg-orange-50 text-orange-700 border border-orange-200 rounded-lg text-[11px] font-semibold disabled:opacity-50"
                        >
                          {busyId === `indiamart-${s.client_id}` ? 'Testing...' : 'Test IM'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `ti-${s.client_id}`}
                          onClick={() => runTradeIndiaSyncNow(s.client_id)}
                          className="px-2.5 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-[11px] font-semibold disabled:opacity-50"
                        >
                          {busyId === `ti-${s.client_id}` ? 'Syncing...' : 'Sync TI Now'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <div className={`rounded-xl border p-2.5 ${s.bs_sangnex.enabled && s.bs_sangnex.has_token ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="font-bold text-slate-800">BS SANGNEX</div>
                        <div className="text-slate-600 mt-0.5">
                          {s.bs_sangnex.enabled ? 'Enabled' : 'Disabled'} · Token: {s.bs_sangnex.token_hint || 'Missing'}
                        </div>
                      </div>
                      <div className={`rounded-xl border p-2.5 ${s.tradeindia.ready ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="font-bold text-slate-800">TradeIndia</div>
                        <div className="text-slate-600 mt-0.5">
                          {s.tradeindia.ready ? 'Ready' : !s.tradeindia.enabled ? 'Disabled' : `Missing: ${s.tradeindia.missing_fields.join(', ')}`}
                        </div>
                      </div>
                      <div className={`rounded-xl border p-2.5 ${s.indiamart.enabled && s.indiamart.has_token ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="font-bold text-slate-800">IndiaMART</div>
                        <div className="text-slate-600 mt-0.5">
                          {s.indiamart.enabled ? `Enabled · ${s.indiamart.token_hint || 'No token'}` : 'Disabled'}
                        </div>
                      </div>
                      <div className={`rounded-xl border p-2.5 ${s.whatsapp.enabled && s.whatsapp.has_phone_id && s.whatsapp.has_token ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="font-bold text-slate-800">WhatsApp API</div>
                        <div className="text-slate-600 mt-0.5">
                          {s.whatsapp.enabled ? (s.whatsapp.has_phone_id && s.whatsapp.has_token ? 'Configured' : 'Missing ID/Token') : 'Disabled'}
                        </div>
                      </div>
                    </div>

                    {Array.isArray(s.recent_webhook_logs) && s.recent_webhook_logs.length > 0 && (
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1 text-[11px]">
                        <div className="font-bold text-slate-700">Recent BS SANGNEX / IndiaMART Logs:</div>
                        {s.recent_webhook_logs.map((lg, idx) => (
                          <div key={idx} className="flex flex-wrap items-center justify-between gap-2">
                            <span className={lg.status === 'failed' ? 'text-red-700 font-medium' : 'text-slate-600'}>
                              [{lg.provider}] <strong>{lg.status.toUpperCase()}</strong>: {lg.error_message || '-'}
                            </span>
                            <span className="text-slate-400">{fmtDate(lg.created_at)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {syncResults[s.client_id] && (
                      <div className="rounded-lg bg-slate-900 text-white px-3 py-2 text-[11px] font-medium">
                        {syncResults[s.client_id]}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 10: UNMODERATED */}
        {activeTab === 'unmoderated' && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Unmoderated Queue</h2>
                <p className="text-xs text-slate-500">
                  Tap any unregistered signup, unverified email enquiry, or pending enquiry below to fill missing details and make it live.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {['all', 'signup', 'enquiry'].map((f) => (
                  <button key={f} type="button" onClick={() => setUnmodFilter(f)} className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize ${unmodFilter === f ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                    {f}
                  </button>
                ))}
                <button type="button" disabled={unmodLoading} onClick={loadUnmoderated} className="px-3 py-1 bg-slate-900 text-white rounded-lg text-[11px] font-semibold disabled:opacity-50">
                  {unmodLoading ? 'Loading...' : 'Refresh'}
                </button>
              </div>
            </div>

            {unmodLoading && unmodItems.length === 0 ? (
              <div className="bg-white border rounded-2xl p-6 text-center text-xs text-slate-500">Loading unmoderated queue...</div>
            ) : (
              <div className="space-y-2">
                {unmodItems.filter((i) => unmodFilter === 'all' || i.item_type === unmodFilter).map((item) => (
                  <button
                    key={`${item.item_type}-${item.id}`}
                    type="button"
                    onClick={() => openUnmodEditor(item)}
                    className="w-full text-left bg-white border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30 rounded-2xl p-4 transition flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${item.item_type === 'signup' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                          {item.item_type === 'signup' ? 'Unregistered Signup' : 'Enquiry'}
                        </span>
                        {!item.email_verified && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700">Unverified Email</span>
                        )}
                        <span className="font-bold text-sm text-slate-900">{item.name}</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.phone || 'No phone'} · {item.email || 'No email'}
                        {item.product_name ? ` · ${item.product_name}` : ''} · {fmtDate(item.created_at)}
                      </div>
                    </div>
                    <span className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-[11px] font-semibold">Fill &amp; Make Live →</span>
                  </button>
                ))}
                {unmodItems.filter((i) => unmodFilter === 'all' || i.item_type === unmodFilter).length === 0 && (
                  <div className="bg-white border rounded-2xl p-6 text-center text-xs text-slate-500">No unmoderated items right now.</div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* UNMODERATED MODAL */}
      {editUnmod && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={saveAndActivateUnmod} className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editUnmod.item_type === 'signup' ? 'Activate Unregistered Seller' : 'Edit & Make Enquiry Live'}
                </h3>
                <p className="text-xs text-slate-500">Fill in missing details and save to make it live immediately.</p>
              </div>
              <button type="button" onClick={() => setEditUnmod(null)} className="text-xs font-bold text-slate-500 px-2 py-1">Close</button>
            </div>

            {editUnmod.item_type === 'signup' ? (
              <div className="space-y-2.5 text-xs">
                <label className="block text-slate-600">
                  Company Name *
                  <input required value={unmodForm.company_name || ''} onChange={(e) => setUnmodForm({ ...unmodForm, company_name: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="block text-slate-600">
                    Email *
                    <input required type="email" value={unmodForm.email || ''} onChange={(e) => setUnmodForm({ ...unmodForm, email: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </label>
                  <label className="block text-slate-600">
                    Phone
                    <input value={unmodForm.phone || ''} onChange={(e) => setUnmodForm({ ...unmodForm, phone: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </label>
                </div>
                <label className="block text-slate-600">
                  Activate Plan
                  <select value={unmodForm.plan_tier || 'trial'} onChange={(e) => setUnmodForm({ ...unmodForm, plan_tier: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg">
                    <option value="trial">7-Day Trial</option>
                    <option value="basic">Basic Plan</option>
                    <option value="pro">Pro Plan</option>
                  </select>
                </label>
                <label className="block text-slate-600">
                  Admin Notes
                  <textarea rows={2} value={unmodForm.notes || ''} onChange={(e) => setUnmodForm({ ...unmodForm, notes: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
                </label>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs">
                <label className="block text-slate-600">
                  Assign to Seller *
                  <select required value={unmodForm.client_id || ''} onChange={(e) => setUnmodForm({ ...unmodForm, client_id: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg">
                    <option value="">Select Seller</option>
                    {unmodClients.map((c) => (
                      <option key={c.id} value={c.id}>{c.company_name || c.email} ({String(c.plan_tier || 'trial').toUpperCase()})</option>
                    ))}
                  </select>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="block text-slate-600">
                    Buyer Name *
                    <input required value={unmodForm.buyer_name || ''} onChange={(e) => setUnmodForm({ ...unmodForm, buyer_name: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </label>
                  <label className="block text-slate-600">
                    Buyer Phone
                    <input value={unmodForm.phone || ''} onChange={(e) => setUnmodForm({ ...unmodForm, phone: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="block text-slate-600">
                    Buyer Email
                    <input type="email" value={unmodForm.email || ''} onChange={(e) => setUnmodForm({ ...unmodForm, email: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </label>
                  <label className="block text-slate-600">
                    Product Name
                    <input value={unmodForm.product_name || ''} onChange={(e) => setUnmodForm({ ...unmodForm, product_name: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
                  </label>
                </div>
                <label className="block text-slate-600">
                  Requirement / Message
                  <textarea rows={2} value={unmodForm.message || ''} onChange={(e) => setUnmodForm({ ...unmodForm, message: e.target.value })} className="mt-1 w-full px-3 py-2 border border-slate-200 rounded-lg" />
                </label>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditUnmod(null)} className="px-3 py-2 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold">Cancel</button>
              <button type="submit" disabled={busyId === 'unmod-save'} className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold disabled:opacity-50">
                {busyId === 'unmod-save' ? 'Saving...' : 'Save & Make Live'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FULL SELLER EDIT, SAVE & DELETE MODAL */}
      {previewSeller && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit Seller: {previewSeller.company_name || 'Seller Details'}</h3>
                <p className="text-xs text-slate-500">ID: {previewSeller.id} · Edit details, save changes, or delete seller.</p>
              </div>
              <button type="button" onClick={() => setPreviewSeller(null)} className="text-xs font-bold text-slate-500 px-2 py-1">Close</button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div>
                <div className="text-slate-500">Leads</div>
                <div className="font-bold text-slate-900 text-base">{previewSeller.leadCount}</div>
              </div>
              <div>
                <div className="text-slate-500">Onboarding</div>
                <div className="font-bold text-blue-700 text-base">{previewSeller.doneSteps}/4</div>
              </div>
              <div>
                <div className="text-slate-500">AI Cost</div>
                <div className="font-bold text-emerald-700 text-base">₹{previewSeller.aiCost}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <label className="text-slate-600 sm:col-span-2">
                Company Name
                <input type="text" value={companyDraft} onChange={(e) => setCompanyDraft(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg" />
              </label>
              <label className="text-slate-600">
                Contact Email
                <input type="email" value={emailDraft} onChange={(e) => setEmailDraft(e.target.value)} placeholder="seller@company.com" className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg" />
              </label>
              <label className="text-slate-600">
                Phone / WhatsApp
                <input type="text" value={phoneDraft} onChange={(e) => setPhoneDraft(e.target.value)} placeholder="+91..." className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg" />
              </label>
              <label className="text-slate-600">
                Plan Tier
                <select value={planDraft} onChange={(e) => setPlanDraft(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg">
                  <option value="trial">Trial</option>
                  <option value="basic">Basic</option>
                  <option value="pro">Pro</option>
                </select>
              </label>
              <label className="flex items-center gap-2 pt-5 text-slate-700 font-semibold cursor-pointer">
                <input type="checkbox" checked={suspendedDraft} onChange={(e) => setSuspendedDraft(e.target.checked)} className="accent-red-600" />
                <span>Account Suspended</span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="text-slate-600">
                Assigned Plivo Number (Phase 3)
                <input type="text" value={plivoDraft} onChange={(e) => setPlivoDraft(e.target.value)} placeholder="+9122..." className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg" />
              </label>
              <label className="text-slate-600">
                Voice Minutes Limit / Mo
                <input type="number" value={minLimitDraft} onChange={(e) => setMinLimitDraft(Number(e.target.value))} className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg" />
              </label>
            </div>

            <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-900">Optional Pro Features (Basic / Trial Override)</div>
                {loadingFlags && <span className="text-[10px] text-slate-500">Loading...</span>}
              </div>
              <p className="text-[11px] text-slate-600">By default, Trial &amp; Basic show only core dashboard. Turn ON any Pro feature below for this seller.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                {OPTIONAL_PRO_FEATURES.map((feat) => {
                  const checked = Boolean(featureFlagsDraft[feat.key]);
                  return (
                    <label key={feat.key} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-800 cursor-pointer hover:bg-slate-50">
                      <input type="checkbox" checked={checked} onChange={(e) => setFeatureFlagsDraft((prev) => ({ ...prev, [feat.key]: e.target.checked }))} className="accent-indigo-600" />
                      <span>{feat.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <label className="block text-xs text-slate-600">
              Private Admin Notes
              <textarea rows={2} value={sellerNoteDraft} onChange={(e) => setSellerNoteDraft(e.target.value)} placeholder="Internal remarks for this seller..." className="mt-1 w-full px-2.5 py-1.5 border border-slate-200 rounded-lg" />
            </label>

            {confirmDelete && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 space-y-2 text-xs">
                <p className="text-red-800 font-semibold">Delete &quot;{previewSeller.company_name}&quot;? Choose Archive (safe) or Permanent Delete.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={busyId === `del-${previewSeller.id}`} onClick={() => deleteSellerNow('soft')} className="px-3 py-1.5 bg-amber-600 text-white rounded-lg font-semibold disabled:opacity-50">Archive / Suspend</button>
                  <button type="button" disabled={busyId === `del-${previewSeller.id}`} onClick={() => deleteSellerNow('hard')} className="px-3 py-1.5 bg-red-700 text-white rounded-lg font-semibold disabled:opacity-50">Permanent Delete</button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg font-semibold">Cancel</button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setConfirmDelete((v) => !v)} className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-semibold">Delete Seller</button>
              <div className="flex gap-2">
                <button type="button" onClick={() => setPreviewSeller(null)} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold">Cancel</button>
                <button type="button" disabled={busyId === `save-${previewSeller.id}`} onClick={saveSellerAllChanges} className="px-4 py-1.5 bg-blue-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50">
                  {busyId === `save-${previewSeller.id}` ? 'Saving...' : 'Save All Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
