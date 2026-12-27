'use client';

import { useState } from 'react';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function UpgradeButton({ client, userEmail, planTier = 'pro', onUpgraded }) {
  const [loading, setLoading] = useState(false);

  async function handleUpgrade() {
    setLoading(true);
    const loaded = await loadRazorpayScript();
    if (!loaded) {
      alert('Could not load Razorpay. Please check your internet connection.');
      setLoading(false);
      return;
    }

    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
      const resp = await fetch(`${backendUrl}/api/billing/create-subscription`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: client.id, planTier }),
      });

      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Subscription creation failed');

      const options = {
        key: data.key_id,
        subscription_id: data.subscription_id,
        name: 'BS Sangnex AI CRM',
        description: `${planTier.toUpperCase()} Monthly Plan`,
        prefill: { email: userEmail || '' },
        theme: { color: '#2563eb' },
        handler: function () {
          alert('Payment successful! Your plan will activate in 2–3 seconds.');
          if (onUpgraded) setTimeout(onUpgraded, 2500);
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleUpgrade}
      disabled={loading}
      className="px-4 py-2 bg-emerald-600 text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50"
    >
      {loading ? 'Processing...' : `Upgrade ${planTier.toUpperCase()}`}
    </button>
  );
}
