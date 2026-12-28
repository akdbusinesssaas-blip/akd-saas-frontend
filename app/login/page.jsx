'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

const MAX_ATTEMPTS_BEFORE_OTP = 2;
const MAX_OTP_PER_DAY = 3;

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getLocalAttempts() {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = JSON.parse(localStorage.getItem('bs_login_attempts') || '{}');
    if (raw.day === getTodayKey()) return Number(raw.count || 0);
  } catch (_) {}
  return 0;
}

function saveLocalAttempts(count) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('bs_login_attempts', JSON.stringify({ day: getTodayKey(), count }));
  } catch (_) {}
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');

  // Attempt tracking & OTP state
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [showOtpLogin, setShowOtpLogin] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpRemaining, setOtpRemaining] = useState(MAX_OTP_PER_DAY);
  const [linkSentOnce, setLinkSentOnce] = useState(false);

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

  useEffect(() => {
    const saved = getLocalAttempts();
    setFailedAttempts(saved);
    if (saved >= MAX_ATTEMPTS_BEFORE_OTP) {
      setShowOtpLogin(true);
    }

    // Redirect immediately if already logged in (stays signed in until explicit logout)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.replace('/dashboard');
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
        saveLocalAttempts(0);
        router.replace('/dashboard');
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, [router]);

  function recordFailedAttempt(errorMessage) {
    const next = failedAttempts + 1;
    setFailedAttempts(next);
    saveLocalAttempts(next);
    if (next >= MAX_ATTEMPTS_BEFORE_OTP) {
      setShowOtpLogin(true);
      setIsError(true);
      setMsg(
        `${errorMessage} (${next} failed attempts — Login with Email OTP is now unlocked below.)`
      );
    } else {
      setIsError(true);
      setMsg(`${errorMessage} (Attempt ${next}/${MAX_ATTEMPTS_BEFORE_OTP} before OTP option unlocks.)`);
    }
  }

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
      recordFailedAttempt(`Google login failed: ${error.message}`);
    }
  }

  async function handleMagicLinkOrRegister(e) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setIsError(true);
      setMsg('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setMsg('');
    setIsError(false);

    const options = {
      shouldCreateUser: true,
      emailRedirectTo: `${window.location.origin}/dashboard`,
    };

    if (mode === 'register') {
      if (!companyName.trim()) {
        setLoading(false);
        setIsError(true);
        setMsg('Please enter your Company Name.');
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

    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options,
    });

    setLoading(false);
    if (error) {
      recordFailedAttempt(`Login link error: ${error.message}`);
    } else {
      setIsError(false);
      setLinkSentOnce(true);
      setMsg('Login link sent! Please check your Gmail inbox (and Spam folder).');
    }
  }

  async function handleSendOtp() {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setIsError(true);
      setMsg('Please enter your registered email address first.');
      return;
    }

    setLoading(true);
    setMsg('');
    setIsError(false);

    // Server-side daily limit check (max 3 OTPs per seller per day)
    try {
      const { data: limitData, error: limitErr } = await supabase.rpc('check_and_log_otp', {
        p_email: cleanEmail,
      });

      if (limitErr) {
        // If RPC is not installed yet, show clear setup message instead of bypassing limit
        setLoading(false);
        setIsError(true);
        setMsg('OTP limit service not configured. Please contact support or use Gmail login.');
        return;
      }

      if (!limitData?.allowed) {
        setOtpRemaining(0);
        setLoading(false);
        setIsError(true);
        setMsg(`Daily OTP limit reached (${MAX_OTP_PER_DAY}/${MAX_OTP_PER_DAY}). Please try again tomorrow or use Login with Gmail.`);
        return;
      }

      setOtpRemaining(Number(limitData.remaining ?? 0));
    } catch (_) {
      setLoading(false);
      setIsError(true);
      setMsg('Could not verify daily OTP limit. Please use Login with Gmail.');
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: false,
      },
    });

    setLoading(false);
    if (error) {
      setIsError(true);
      setMsg(`OTP error: ${error.message}`);
    } else {
      setOtpSent(true);
      setIsError(false);
      setMsg('6-digit OTP sent to your email. Please enter it below to sign in.');
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = otpCode.trim();
    if (!cleanEmail || cleanToken.length < 6) {
      setIsError(true);
      setMsg('Please enter the 6-digit OTP from your email.');
      return;
    }

    setLoading(true);
    setMsg('');
    setIsError(false);

    const { data, error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'email',
    });

    setLoading(false);
    if (error) {
      setIsError(true);
      setMsg(`Invalid or expired OTP: ${error.message}`);
      return;
    }

    if (data?.session) {
      saveLocalAttempts(0);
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
              setOtpSent(false);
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
              setOtpSent(false);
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

        {/* Email Login Link / Registration Form */}
        <form onSubmit={handleMagicLinkOrRegister} className="space-y-4">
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
              ? 'Please wait...'
              : mode === 'register'
              ? 'Register & Send Login Link'
              : 'Send Login Link to Email'}
          </button>
        </form>

        {mode === 'login' && linkSentOnce && !showOtpLogin && (
          <button
            type="button"
            onClick={() => {
              const next = failedAttempts + 1;
              setFailedAttempts(next);
              saveLocalAttempts(next);
              if (next >= MAX_ATTEMPTS_BEFORE_OTP) {
                setShowOtpLogin(true);
                setIsError(false);
                setMsg('Email OTP login is now unlocked below.');
              } else {
                setIsError(false);
                setMsg(`Please retry the login link once more (${next}/${MAX_ATTEMPTS_BEFORE_OTP} attempts before OTP unlocks).`);
              }
            }}
            className="w-full text-center text-xs font-medium text-blue-600 hover:underline"
          >
            Didn&apos;t receive the login link?
          </button>
        )}

        {/* OTP Fallback — Unlocked strictly after 2 attempts, max 3 OTPs per day */}
        {mode === 'login' && showOtpLogin && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-900">Login with OTP (Fallback)</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                {otpRemaining}/{MAX_OTP_PER_DAY} left today
              </span>
            </div>

            {!otpSent ? (
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading || otpRemaining <= 0}
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                {otpRemaining <= 0 ? 'Daily OTP Limit Reached (3/3)' : 'Send 6-Digit OTP to Email'}
              </button>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit OTP"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full p-2.5 border border-amber-300 bg-white rounded-xl text-sm text-center font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={loading || otpCode.length < 6}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold disabled:opacity-50"
                  >
                    Verify OTP &amp; Login
                  </button>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={loading || otpRemaining <= 0}
                    className="px-3 py-2.5 bg-white border border-amber-300 text-amber-900 rounded-xl text-xs font-semibold disabled:opacity-50"
                  >
                    Resend
                  </button>
                </div>
              </form>
            )}
          </div>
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
