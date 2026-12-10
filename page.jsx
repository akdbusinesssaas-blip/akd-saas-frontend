'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.push('/dashboard');
    });
  }, [router]);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setMsg('');

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${window.location.origin}/dashboard`
      }
    });

    if (error) {
      setMsg(`Error: ${error.message}`);
    } else {
      setMsg('आपके ईमेल पर Login Link भेज दिया गया है! ईमेल में "Sign in" पर टैप करें।');
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <div className="w-full max-w-md bg-white p-6 rounded-2xl border shadow-sm space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-blue-600">AKD</h1>
          <p className="text-sm text-gray-500 mt-1">
            IndiaMART & TradeIndia Auto-Reply SaaS — अपने ईमेल से लॉगिन करें
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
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
            {loading ? 'Sending Link...' : 'ईमेल पर Login Link भेजें'}
          </button>
        </form>

        {msg && <p className="text-xs text-center text-blue-700 font-medium bg-blue-50 p-3 rounded-lg">{msg}</p>}
      </div>
    </div>
  );
}
