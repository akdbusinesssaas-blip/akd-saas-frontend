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
      reject(new Error('Image read nahi ho payi.'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

// Crisp A4-ready client-side compression (never stretches aspect ratio, accepts any MB input)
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

  // For JPEG output (or letterhead), fill white background so transparent PNGs don't turn black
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
    // Fallback to white-bg high-quality JPEG if transparent PNG still exceeds 2 MB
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
    const lastBlob = await canvasToBlob(bgCanvas, 'image/jpeg', 0.6);
    return { blob: lastBlob, ext: 'jpg', contentType: 'image/jpeg' };
  }

  for (const q of [0.9, 0.85, 0.8, 0.75, 0.68, 0.6]) {
    const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', q);
    if (jpgBlob && jpgBlob.size <= MAX_BYTES) {
      return { blob: jpgBlob, ext: 'jpg', contentType: 'image/jpeg' };
    }
  }
  // Last safety resize if an ultra-huge image still exceeds 2 MB
  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = Math.max(1, Math.round(width * 0.75));
  smallCanvas.height = Math.max(1, Math.round(height * 0.75));
  const sCtx = smallCanvas.getContext('2d');
  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
  sCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
  const finalBlob = await canvasToBlob(smallCanvas, 'image/jpeg', 0.78);
  return { blob: finalBlob, ext: 'jpg', contentType: 'image/jpeg' };
}

export default function PdfBrandingUploader({ client, supplierDetails, setSupplierDetails, onSaved }) {
  const [uploadingField, setUploadingField] = useState('');
  const [msg, setMsg] = useState('');
  const [isErr, setIsErr] = useState(false);

  if (!client) return null;

  const mode = supplierDetails?.letterhead_mode || 'default';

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

  async function handleModeChange(newMode) {
    const nextSupplier = { ...(supplierDetails || {}), letterhead_mode: newMode };
    await saveUpdatedSupplier(nextSupplier, 'PDF Layout Mode updated!');
  }

  async function handleUpload(field, file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setIsErr(true);
      setMsg('Sirf image file (PNG, JPG, WebP) upload karein.');
      return;
    }

    setUploadingField(field);
    setMsg('Image auto-compress ho rahi hai (sharp quality)...');
    setIsErr(false);

    try {
      const originalSize = file.size;
      const { blob, ext, contentType } = await compressImageSmart(file, field);
      if (!blob) throw new Error('Image compress nahi ho payi.');

      const filePath = `${client.id}/${field}-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('brand-assets')
        .upload(filePath, blob, { upsert: true, contentType });

      if (uploadErr) throw uploadErr;

      const { data: pubData } = supabase.storage.from('brand-assets').getPublicUrl(filePath);
      const publicUrl = pubData?.publicUrl || '';
      if (!publicUrl) throw new Error('Public URL nahi mila.');

      const nextSupplier = { ...(supplierDetails || {}), [field]: publicUrl };
      if (field === 'letterhead_url' && (!nextSupplier.letterhead_mode || nextSupplier.letterhead_mode === 'default')) {
        nextSupplier.letterhead_mode = 'header_banner';
      }
      await saveUpdatedSupplier(
        nextSupplier,
        `Saved! (${formatKB(originalSize)} → ${formatKB(blob.size)}, sharp quality)`
      );
    } catch (err) {
      setIsErr(true);
      setMsg(`Upload error: ${err.message}`);
    } finally {
      setUploadingField('');
    }
  }

  async function handleRemove(field) {
    const nextSupplier = { ...(supplierDetails || {}), [field]: '' };
    if (field === 'letterhead_url') nextSupplier.letterhead_mode = 'default';
    await saveUpdatedSupplier(nextSupplier, 'Image remove ho gayi.');
  }

  const assets = [
    {
      field: 'logo_url',
      title: 'Company Logo',
      hint: 'Square PNG/JPG (Auto-compress, transparent PNG safe)',
    },
    {
      field: 'letterhead_url',
      title: 'Custom Letterhead',
      hint: 'Header banner ya full A4 — left-right edge-to-edge fit!',
    },
    {
      field: 'signature_url',
      title: 'Signature / Stamp',
      hint: 'Authorised Signatory line ke upar (Auto-compress)',
    },
  ];

  return (
    <div className="pt-3 mt-3 border-t border-slate-200 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h4 className="font-semibold text-sm text-slate-900">PDF Branding (Logo, Letterhead &amp; Signature)</h4>
          <p className="text-[11px] text-slate-500">Kitni bhi MB ki photo dalein — browser automatically sharp quality me compress karke save karega.</p>
        </div>
        <select
          value={mode}
          onChange={(e) => handleModeChange(e.target.value)}
          className="p-2 border border-slate-300 rounded-lg text-xs bg-white font-medium"
        >
          {MODE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {assets.map((asset) => {
          const currentUrl = supplierDetails?.[asset.field] || '';
          const busy = uploadingField === asset.field;
          return (
            <div key={asset.field} className="p-3 border border-slate-200 rounded-xl bg-slate-50 space-y-2">
              <div className="text-xs font-semibold text-slate-800">{asset.title}</div>
              <div className="text-[10px] text-slate-500 leading-snug">{asset.hint}</div>

              {currentUrl ? (
                <div className="bg-white border border-slate-200 rounded-lg p-2 flex items-center justify-center h-20 overflow-hidden">
                  <img src={currentUrl} alt={asset.title} className="max-h-full max-w-full object-contain" />
                </div>
              ) : (
                <div className="bg-white border border-dashed border-slate-300 rounded-lg h-20 flex items-center justify-center text-[11px] text-slate-400">
                  No image uploaded
                </div>
              )}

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
                      handleUpload(asset.field, f);
                    }}
                  />
                </label>
                {currentUrl && (
                  <button
                    type="button"
                    onClick={() => handleRemove(asset.field)}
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

      {msg && (
        <div className={`text-xs font-medium ${isErr ? 'text-red-600' : 'text-emerald-700'}`}>
          {msg}
        </div>
      )}
    </div>
  );
}
