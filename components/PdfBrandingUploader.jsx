'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';

const MODE_OPTIONS = [
  { value: 'default', label: 'Default Navy Header + Logo' },
  { value: 'header_banner', label: 'Custom Header Banner (Full Width)' },
  { value: 'full_page', label: 'Full A4 Letterhead Background' },
];

const MAX_BYTES = 2 * 1024 * 1024;

function formatKB(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read the selected image.'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

async function compressImageSmart(file, field) {
  const img = await loadImage(file);
  const isPng = file.type === 'image/png';
  const keepTransparency = isPng && (field === 'logo_url' || field === 'signature_url');

  const maxW = field === 'letterhead_url' ? 2200 : field === 'logo_url' ? 1000 : 900;
  const maxH = field === 'letterhead_url' ? 3100 : field === 'logo_url' ? 1000 : 450;

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  const ratio = Math.min(1, maxW / width, maxH / height);
  width = Math.max(1, Math.round(width * ratio));
  height = Math.max(1, Math.round(height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (!keepTransparency) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  if (keepTransparency) {
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    if (pngBlob && pngBlob.size <= MAX_BYTES) {
      return { blob: pngBlob, ext: 'png', contentType: 'image/png' };
    }
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = width;
    bgCanvas.height = height;
    const bgCtx = bgCanvas.getContext('2d');
    bgCtx.fillStyle = '#ffffff';
    bgCtx.fillRect(0, 0, width, height);
    bgCtx.drawImage(img, 0, 0, width, height);
    for (const q of [0.9, 0.84, 0.78, 0.72, 0.65]) {
      const jpgBlob = await canvasToBlob(bgCanvas, 'image/jpeg', q);
      if (jpgBlob && jpgBlob.size <= MAX_BYTES) {
        return { blob: jpgBlob, ext: 'jpg', contentType: 'image/jpeg' };
      }
    }
    return { blob: await canvasToBlob(bgCanvas, 'image/jpeg', 0.6), ext: 'jpg', contentType: 'image/jpeg' };
  }

  for (const q of [0.9, 0.85, 0.8, 0.75, 0.68, 0.6]) {
    const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', q);
    if (jpgBlob && jpgBlob.size <= MAX_BYTES) {
      return { blob: jpgBlob, ext: 'jpg', contentType: 'image/jpeg' };
    }
  }
  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = Math.max(1, Math.round(width * 0.75));
  smallCanvas.height = Math.max(1, Math.round(height * 0.75));
  const sCtx = smallCanvas.getContext('2d');
  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
  sCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
  return { blob: await canvasToBlob(smallCanvas, 'image/jpeg', 0.78), ext: 'jpg', contentType: 'image/jpeg' };
}

export default function PdfBrandingUploader({ client, supplierDetails, setSupplierDetails, onSaved }) {
  const [uploadingField, setUploadingField] = useState('');
  const [savingAll, setSavingAll] = useState(false);
  const [msg, setMsg] = useState('');
  const [isErr, setIsErr] = useState(false);

  if (!client) return null;

  const sup = supplierDetails || {};
  const mode = sup.letterhead_mode || 'default';
  const useBranding = sup.use_branding !== false;
  const showLogo = sup.show_logo !== false;
  const showLetterhead = sup.show_letterhead !== false;
  const showSignature = sup.show_signature !== false;

  async function saveUpdatedSupplier(nextSupplier, successText) {
    const { error } = await supabase
      .from('clients')
      .update({ supplier_details: nextSupplier })
      .eq('id', client.id);
    if (error) {
      setIsErr(true);
      setMsg(`Save failed: ${error.message}`);
      return false;
    }
    setSupplierDetails(nextSupplier);
    setIsErr(false);
    setMsg(successText);
    if (typeof onSaved === 'function') onSaved(nextSupplier);
    return true;
  }

  function updateLocalField(key, value) {
    setSupplierDetails({ ...sup, [key]: value });
    setMsg('');
  }

  async function handleSaveAll() {
    setSavingAll(true);
    setMsg('');
    const nextSupplier = {
      ...sup,
      use_branding: useBranding,
      show_logo: showLogo,
      show_letterhead: showLetterhead,
      show_signature: showSignature,
      letterhead_mode: mode,
    };
    await saveUpdatedSupplier(nextSupplier, 'PDF Branding saved! Enabled items will appear automatically on all quotations.');
    setSavingAll(false);
  }

  async function handleUpload(field, toggleKey, file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setIsErr(true);
      setMsg('Please upload an image file (PNG, JPG, or WebP).');
      return;
    }

    setUploadingField(field);
    setMsg('Compressing image in sharp quality...');
    setIsErr(false);

    try {
      const originalSize = file.size;
      const { blob, ext, contentType } = await compressImageSmart(file, field);
      if (!blob) throw new Error('Image compression failed.');

      const filePath = `${client.id}/${field}-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('brand-assets')
        .upload(filePath, blob, { upsert: true, contentType });

      if (uploadErr) throw uploadErr;

      const { data: pubData } = supabase.storage.from('brand-assets').getPublicUrl(filePath);
      const publicUrl = pubData?.publicUrl || '';
      if (!publicUrl) throw new Error('Could not get public image URL.');

      const nextSupplier = {
        ...sup,
        [field]: publicUrl,
        [toggleKey]: true,
        use_branding: true,
      };
      if (field === 'letterhead_url' && (!nextSupplier.letterhead_mode || nextSupplier.letterhead_mode === 'default')) {
        nextSupplier.letterhead_mode = 'header_banner';
      }
      await saveUpdatedSupplier(
        nextSupplier,
        `Uploaded & enabled! (${formatKB(originalSize)} → ${formatKB(blob.size)}, sharp quality)`
      );
    } catch (err) {
      setIsErr(true);
      setMsg(`Upload error: ${err.message}`);
    } finally {
      setUploadingField('');
    }
  }

  async function handleRemove(field, toggleKey) {
    const nextSupplier = { ...sup, [field]: '', [toggleKey]: false };
    if (field === 'letterhead_url') nextSupplier.letterhead_mode = 'default';
    await saveUpdatedSupplier(nextSupplier, 'Image removed.');
  }

  const assets = [
    {
      field: 'logo_url',
      toggleKey: 'show_logo',
      enabled: showLogo,
      title: 'Company Logo',
      hint: 'Square PNG/JPG (auto-compressed, keeps transparency)',
    },
    {
      field: 'letterhead_url',
      toggleKey: 'show_letterhead',
      enabled: showLetterhead,
      title: 'Custom Letterhead',
      hint: 'Header banner or full A4 — fits left-to-right edge-to-edge',
    },
    {
      field: 'signature_url',
      toggleKey: 'show_signature',
      enabled: showSignature,
      title: 'Signature / Stamp',
      hint: 'Shown above Authorised Signatory line (auto-compressed)',
    },
  ];

  return (
    <div className="pt-3 mt-3 border-t border-slate-200 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h4 className="font-semibold text-sm text-slate-900">PDF Branding (Logo, Letterhead &amp; Signature)</h4>
          <p className="text-[11px] text-slate-500">Upload any image size — auto-compressed to sharp A4 quality. Enabled items appear automatically on every quotation PDF.</p>
        </div>
        <select
          value={mode}
          onChange={(e) => updateLocalField('letterhead_mode', e.target.value)}
          className="p-2 border border-slate-300 rounded-lg text-xs bg-white font-medium"
        >
          {MODE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Master Enable Switch */}
      <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-blue-50 border border-blue-200 cursor-pointer">
        <div>
          <div className="text-xs font-bold text-blue-950">Enable Custom Branding on All Quotations</div>
          <div className="text-[10px] text-blue-700">When enabled, your selected Logo, Letterhead &amp; Signature auto-attach to every generated PDF.</div>
        </div>
        <input
          type="checkbox"
          checked={useBranding}
          onChange={(e) => updateLocalField('use_branding', e.target.checked)}
          className="w-5 h-5 accent-blue-600 shrink-0"
        />
      </label>

      <div className={`grid grid-cols-1 sm:grid-cols-3 gap-3 transition ${useBranding ? 'opacity-100' : 'opacity-60'}`}>
        {assets.map((asset) => {
          const currentUrl = sup[asset.field] || '';
          const busy = uploadingField === asset.field;
          return (
            <div key={asset.field} className="p-3 border border-slate-200 rounded-xl bg-slate-50 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-slate-800">{asset.title}</div>
                <label className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={asset.enabled}
                    onChange={(e) => updateLocalField(asset.toggleKey, e.target.checked)}
                    className="w-3.5 h-3.5 accent-emerald-600"
                  />
                  <span>{asset.enabled ? 'On' : 'Off'}</span>
                </label>
              </div>
              <div className="text-[10px] text-slate-500 leading-snug">{asset.hint}</div>

              <label className="block cursor-pointer">
                {currentUrl ? (
                  <div className="bg-white border border-slate-200 rounded-lg p-2 flex items-center justify-center h-20 overflow-hidden hover:border-blue-400">
                    <img src={currentUrl} alt={asset.title} className="max-h-full max-w-full object-contain" />
                  </div>
                ) : (
                  <div className="bg-white border border-dashed border-slate-300 rounded-lg h-20 flex flex-col items-center justify-center text-[11px] text-slate-500 hover:border-blue-500 hover:text-blue-600">
                    <span>Tap to Upload</span>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={busy}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    handleUpload(asset.field, asset.toggleKey, f);
                  }}
                />
              </label>

              <div className="flex items-center gap-2">
                <label className="flex-1 text-center px-2.5 py-1.5 bg-blue-600 text-white rounded-lg text-[11px] font-semibold cursor-pointer hover:bg-blue-700">
                  {busy ? 'Compressing...' : currentUrl ? 'Change' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={busy}
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      handleUpload(asset.field, asset.toggleKey, f);
                    }}
                  />
                </label>
                {currentUrl && (
                  <button
                    type="button"
                    onClick={() => handleRemove(asset.field, asset.toggleKey)}
                    className="px-2.5 py-1.5 border border-red-200 text-red-600 rounded-lg text-[11px] font-semibold hover:bg-red-50"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        disabled={savingAll || Boolean(uploadingField)}
        onClick={handleSaveAll}
        className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 disabled:opacity-50"
      >
        {savingAll ? 'Saving...' : 'Save PDF Branding Settings'}
      </button>

      {msg && (
        <div className={`text-xs font-medium ${isErr ? 'text-red-600' : 'text-emerald-700'}`}>
          {msg}
        </div>
      )}
    </div>
  );
}
