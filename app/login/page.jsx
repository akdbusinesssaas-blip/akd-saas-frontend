'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.push('/dashboard');
    });
  }, [router]);

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setIsError(true);
      setMsg('कृपया सही Email ID डालें।');
      return;
    }

    setLoading(true);
    setMsg('');
    setIsError(false);

    const options = {
      shouldCreateUser: true,
      emailRedirectTo: `${window.location.origin}/dashboard`
    };

    if (mode === 'register') {
      if (!companyName.trim()) {
        setLoading(false);
        setIsError(true);
        setMsg('कृपया अपनी Company Name भरें।');
        return;
      }
      options.data = {
        company_name: companyName.trim(),
        full_name: fullName.trim(),
        phone: phone.trim(),
        website: website.trim()
      };
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options
    });

    setLoading(false);
    if (error) {
      setIsError(true);
      setMsg(`Error: ${error.message}`);
    } else {
      setIsError(false);
      setMsg('Login link आपके ईमेल पर भेज दिया गया है! कृपया अपना Gmail चेक करें।');
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border rounded-2xl shadow-sm p-6 space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold text-blue-600">BS Sangnex AI CRM</h1>
          <p className="text-sm text-gray-500">
            IndiaMART &amp; TradeIndia Auto-Reply &amp; Quotation Platform
          </p>
        </div>

        <div className="grid grid-cols-2 bg-gray-100 p-1 rounded-xl text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setMsg('');
            }}
            className={`py-2 rounded-lg transition ${
              mode === 'login' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setMsg('');
            }}
            className={`py-2 rounded-lg transition ${
              mode === 'register' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600'
            }`}
          >
            New Registration
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="जैसे: BS Sangnex Enterprises"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full p-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="आपका नाम"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full p-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    placeholder="10-digit mobile"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Website (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="https://example.com"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full p-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-gray-700 mb-1">
              Email ID (Login Link के लिए) *
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {loading
              ? 'कृपया प्रतीक्षा करें...'
              : mode === 'register'
              ? 'रजिस्टर करें व Login Link भेजें'
              : 'ईमेल पर Login Link भेजें'}
          </button>
        </form>

        {msg && (
          <div
            className={`p-3 rounded-xl text-xs font-medium ${
              isError ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-green-50 text-green-700 border border-green-200'
            }`}
          >
            {msg}
          </div>
        )}
      </div>
    </div>
  );
}
