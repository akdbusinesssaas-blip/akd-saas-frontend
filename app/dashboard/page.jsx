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
      const gstAmount = (baseTotal
