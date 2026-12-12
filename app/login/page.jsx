'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [companyName, setCompanyName] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.push('/dashboard');
    });
  }, [router]);

  function switchMode(newMode) {
    setMode(newMode);
    setMsg('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMsg('');

    const cleanEmail = email.trim();

    if (mode === 'register') {
      if (!companyName.trim() || !fullName.trim() || !phone.trim() || !cleanEmail) {
        setMsg('कृपया सभी जरूरी (*) जानकारी भरें।');
        setLoading(false);
        return;
      }
    }

    const otpOptions = {
      shouldCreateUser: true,
      emailRedirectTo: `${window.location.origin}/dashboard`,
    };

    if (mode === 'register') {
      otpOptions.data = {
        company_name: companyName.trim(),
        full_name: fullName.trim(),
        phone: phone.trim(),
        website: website.trim(),
      };
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: otpOptions,
    });

    if (error) {
      setMsg(`Error: ${error.message}`);
    } else {
      setMsg(
        mode === 'register'
          ? 'Registration सफल! आपके ईमेल पर Login Link भेज दिया गया है। ईमेल खोलकर "Sign in" पर टैप करें (अगर Gmail में खुले तो "Open in Chrome" चुनें)।'
          : 'आपके ईमेल पर Login Link भेज दिया गया है! ईमेल में "Sign in" पर टैप करें।'
      );
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <div className="w-full max-w-md bg-white p-6 rounded-2xl border shadow-sm space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-blue-600">AKD B2B SaaS</h1>
          <p className="text-sm text-gray-500 mt-1">
            IndiaMART &amp; TradeIndia Auto-Reply Platform
          </p>
        </div>

        <div className="grid grid-cols-2 bg-gray-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2 text-sm font-semibold rounded-lg transition ${
              mode === 'login'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-2 text-sm font-semibold rounded-lg transition ${
              mode === 'register'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600'
            }`}
          >
            New Registration
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="जैसे: Jamui Agro Industries"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full p-3 border rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Owner / Contact Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="जैसे: Rahul Sharma"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full p-3 border rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Mobile / WhatsApp Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="जैसे: 9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full p-3 border rounded-xl text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Email ID (Login Link के लिए) *
            </label>
            <input
              type="email"
              required
              placeholder="जैसे: yourname@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 border rounded-xl text-sm"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Company Website (Optional)
              </label>
              <input
                type="text"
                placeholder="जैसे: www.yourcompany.com (जरूरी नहीं)"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full p-3 border rounded-xl text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {loading
              ? 'Sending Link...'
              : mode === 'register'
              ? 'Register करें और Link पाएँ'
              : 'ईमेल पर Login Link भेजें'}
          </button>
        </form>

        {msg && (
          <p className="text-xs text-center text-blue-700 font-medium bg-blue-50 p-3 rounded-lg">
            {msg}
          </p>
        )}
      </div>
    </div>
  );
}
