'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';

const MODE_OPTIONS = [
  { value: 'default', label: 'Default Navy Header + Logo' },
  { value: 'header_banner', label: 'Custom Header Banner (Top Image)' },
  { value: 'full_page', label: 'Full A4 Letterhead Background' },
];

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
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      setIsErr(true);
      setMsg('Sirf PNG ya JPG image upload karein.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setIsErr(true);
      setMsg('Image size maximum 2 MB hona chahiye.');
      return;
    }

    setUploadingField(field);
    setMsg('');
    setIsErr(false);

    try {
      const ext = file.type === 'image/png' ? 'png' : 'jpg';
      const filePath = `${client.id}/${field}-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('brand-assets')
        .upload(filePath, file, { upsert: true, contentType: file.type });

      if (uploadErr) throw uploadErr;

      const { data: pubData } = supabase.storage.from('brand-assets').getPublicUrl(filePath);
      const publicUrl = pubData?.publicUrl || '';
      if (!publicUrl) throw new Error('Public URL nahi mila.');

      const nextSupplier = { ...(supplierDetails || {}), [field]: publicUrl };
      if (field === 'letterhead_url' && (!nextSupplier.letterhead_mode || nextSupplier.letterhead_mode === 'default')) {
        nextSupplier.letterhead_mode = 'header_banner';
      }
      await saveUpdatedSupplier(nextSupplier, 'Image upload & save ho gayi!');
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
      hint: 'Square PNG/JPG (Default header par dikhega)',
    },
    {
      field: 'letterhead_url',
      title: 'Custom Letterhead',
      hint: 'Header banner (1200×220) ya full A4 (1240×1754) PNG/JPG',
    },
    {
      field: 'signature_url',
      title: 'Signature / Stamp',
      hint: 'Authorised Signatory line ke upar dikhega (PNG/JPG)',
    },
  ];

  return (
    <div className="pt-3 mt-3 border-t border-slate-200 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h4 className="font-semibold text-sm text-slate-900">PDF Branding (Logo, Letterhead &amp; Signature)</h4>
          <p className="text-[11px] text-slate-500">Har seller apna alag letterhead, logo aur stamp upload kar sakta hai (PNG/JPG, max 2 MB).</p>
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
                  {busy ? 'Uploading...' : currentUrl ? 'Change' : 'Upload'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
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
