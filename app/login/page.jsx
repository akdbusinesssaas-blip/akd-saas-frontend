'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.push('/dashboard');
    });
  }, [router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMsg('');

    const options = {
      shouldCreateUser: true,
      emailRedirectTo: `${window.location.origin}/dashboard`
    };

    if (mode === 'register' && companyName.trim()) {
      options.data = { company_name: companyName.trim() };
    }

    const { error } = await supabase.auth.signInWithOtp({ email, options });

    if (error) {
      setMsg(`Error: ${error.message}`);
    } else {
      setMsg('आपके ईमेल पर Login / Verification Link भेज दिया गया है! ईमेल खोलकर लिंक पर टैप करें।');
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <div className="w-full max-w-md bg-white p-6 rounded-2xl border shadow-sm space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-blue-600">AKD B2B SaaS</h1>
          <p className="text-sm text-gray-500 mt-1">
            IndiaMART & TradeIndia Auto-Reply Platform
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-xl">
          <button
            type="button"
            onClick={() => { setMode('login'); setMsg(''); }}
            className={`py-2 rounded-lg text-sm font-medium ${
              mode === 'login' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setMsg(''); }}
            className={`py-2 rounded-lg text-sm font-medium ${
              mode === 'register' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600'
            }`}
          >
            New Registration
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <input
              type="text"
              required
              placeholder="अपनी कंपनी का नाम लिखें (जैसे: Sharma Packaging)"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full p-3 border rounded-xl text-sm"
            />
          )}
          <input
            type="email"
            required
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-3 border rounded-xl text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {loading
              ? 'Sending Link...'
              : mode === 'register'
              ? 'Register & Get Login Link'
              : 'ईमेल पर Login Link भेजें'}
          </button>
        </form>

        {msg && <p className="text-xs text-center text-blue-700 font-medium bg-blue-50 p-3 rounded-lg">{msg}</p>}
      </div>
    </div>
  );
}
