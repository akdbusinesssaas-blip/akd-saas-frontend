'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

const RESEND_COOLDOWN_SEC = 30;

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');

  // Direct OTP + Magic Link state
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [isError, setIsError] = useState(false);
  const lastCapturedRef = useRef('');

  async function captureSignupLead(overrides = {}) {
    const cleanEmail = (overrides.email ?? email).trim().toLowerCase();
    const cleanPhone = (overrides.phone ?? phone).replace(/\D/g, '').slice(-10);
    const hasValidEmail = cleanEmail.includes('@') && cleanEmail.includes('.');
    const hasValidPhone = cleanPhone.length === 10;
    if (!hasValidEmail && !hasValidPhone) return;

    const payload = {
      p_company_name: (overrides.companyName ?? companyName).trim(),
      p_full_name: (overrides.fullName ?? fullName).trim(),
      p_phone: (overrides.phone ?? phone).trim(),
      p_email: cleanEmail,
      p_website: (overrides.website ?? website).trim(),
      p_status: overrides.status || 'started',
    };
    const sig = JSON.stringify(payload);
    if (sig === lastCapturedRef.current) return;
    lastCapturedRef.current = sig;

    try {
      await supabase.rpc('capture_signup_lead', payload);
    } catch (_) {}
  }

  // Silently capture partial registration details after 1s pause
  useEffect(() => {
    if (mode !== 'register') return;
    const cleanEmail = email.trim().toLowerCase();
    const digits = phone.replace(/\D/g, '');
    if (!(cleanEmail.includes('@') && cleanEmail.includes('.')) && digits.length < 10) return;

    const t = setTimeout(() => {
      captureSignupLead({ status: 'started' });
    }, 1000);
    return () => clearTimeout(t);
  }, [mode, companyName, fullName, phone, email, website]);

  // Resend cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.replace('/dashboard');
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
        router.replace('/dashboard');
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, [router]);

  async function handleGoogleLogin() {
    setLoading(true);
    setMsg('');
    setIsError(false);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });

    setLoading(false);
    if (error) {
      setIsError(true);
      setMsg(`Google login failed: ${error.message}`);
    }
  }

  async function sendEmailOtp() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setIsError(true);
      setMsg('Please enter a valid email address.');
      return;
    }

    const options = {
      shouldCreateUser: true,
      emailRedirectTo: `${window.location.origin}/dashboard`,
    };

    if (mode === 'register') {
      if (!companyName.trim()) {
        setIsError(true);
        setMsg('Please enter your Company Name.');
        return;
      }
      const digits = phone.replace(/\D/g, '');
      if (phone.trim() && digits.length < 10) {
        setIsError(true);
        setMsg('Please enter a valid 10-digit mobile number.');
        return;
      }
      options.data = {
        company_name: companyName.trim(),
        full_name: fullName.trim(),
        phone: phone.trim(),
        website: website.trim(),
      };
      await captureSignupLead({ status: 'link_sent' });
    }

    setLoading(true);
    setMsg('');
    setIsError(false);

    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options,
    });

    setLoading(false);
    if (error) {
      setIsError(true);
      setMsg(`Could not send OTP: ${error.message}`);
      return;
    }

    setOtpSent(true);
    setOtpCode('');
    setCooldown(RESEND_COOLDOWN_SEC);
    setIsError(false);
    setMsg(`6-digit OTP & login link sent to ${cleanEmail}. Check your inbox (and Spam folder).`);
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    await sendEmailOtp();
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = otpCode.replace(/\D/g, '').trim();
    if (!cleanEmail || cleanToken.length < 6) {
      setIsError(true);
      setMsg('Please enter the 6-digit OTP from your email.');
      return;
    }

    setLoading(true);
    setMsg('');
    setIsError(false);

    // Try standard email OTP first; for first-time unconfirmed signups fallback to 'signup'
    let result = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'email',
    });

    if (result.error && mode === 'register') {
      const retry = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'signup',
      });
      if (!retry.error) result = retry;
    }

    setLoading(false);
    if (result.error) {
      setIsError(true);
      setMsg(`Invalid or expired OTP: ${result.error.message}`);
      return;
    }

    if (result.data?.session) {
      router.replace('/dashboard');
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

        {/* Mode Switch */}
        <div className="grid grid-cols-2 bg-gray-100 p-1 rounded-xl text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setMsg('');
              setIsError(false);
              setOtpSent(false);
              setOtpCode('');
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
              setIsError(false);
              setOtpSent(false);
              setOtpCode('');
            }}
            className={`py-2 rounded-lg transition ${
              mode === 'register' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600'
            }`}
          >
            New Registration
          </button>
        </div>

        {/* Primary: Login with Gmail (Google OAuth) */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full py-3 px-4 border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 rounded-xl text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm disabled:opacity-50"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          {mode === 'register' ? 'Sign up with Gmail' : 'Login with Gmail'}
        </button>

        <div className="flex items-center gap-3 text-xs text-gray-400">
          <div className="flex-1 h-px bg-gray-200" />
          <span>OR</span>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        {/* Step 1: Email / Registration Form */}
        {!otpSent ? (
          <form onSubmit={handleFormSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BS Sangnex Enterprises"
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
                    placeholder="Your full name"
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
                Email ID *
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
                ? 'Sending OTP...'
                : mode === 'register'
                ? 'Register & Send OTP'
                : 'Send Login OTP to Email'}
            </button>
          </form>
        ) : (
          /* Step 2: Direct 6-Digit OTP Verification Box */
          <form onSubmit={handleVerifyOtp} className="space-y-4 p-4 rounded-xl bg-blue-50 border border-blue-200">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-blue-900">Enter 6-Digit Email OTP</span>
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtpCode('');
                  setMsg('');
                  setIsError(false);
                }}
                className="text-[11px] font-semibold text-blue-700 hover:underline"
              >
                Change Email
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Sent to <strong>{email.trim().toLowerCase()}</strong>. You can enter the OTP below or click the button in your email.
            </p>

            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              placeholder="------"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full p-3 border border-blue-300 bg-white rounded-xl text-2xl font-bold text-center font-mono tracking-[0.4em] text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <button
              type="submit"
              disabled={loading || otpCode.length < 6}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify OTP & Open Dashboard'}
            </button>

            <button
              type="button"
              onClick={sendEmailOtp}
              disabled={loading || cooldown > 0}
              className="w-full py-2 bg-white border border-blue-200 text-blue-800 rounded-xl text-xs font-semibold hover:bg-blue-100 disabled:opacity-50"
            >
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>
          </form>
        )}

        {msg && (
          <div
            className={`p-3 rounded-xl text-xs font-medium ${
              isError ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-green-50 text-green-700 border border-green-200'
            }`}
          >
            {msg}
          </div>
        )}

        <p className="text-center text-[11px] text-gray-400">
          {mode === 'register'
            ? 'By entering your details, you agree to receive onboarding support on WhatsApp or Email.'
            : 'You will stay logged in on this device until you click Sign Out.'}
        </p>
      </div>
    </div>
  );
}
