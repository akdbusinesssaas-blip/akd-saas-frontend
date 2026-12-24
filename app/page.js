export default function HomePage() {
  const features = [
    {
      title: 'Automated Lead Capture',
      desc: 'Connect your IndiaMART and TradeIndia enquiry webhooks so every new lead lands directly in your Leads Dashboard in real time.',
      icon: '📥',
    },
    {
      title: 'GST-Ready Auto-Quotation PDF',
      desc: 'Create multi-product quotations with custom quantities, rates, variable GST %, supplier details, and buyer details as a clean PDF.',
      icon: '📄',
    },
    {
      title: '1-Click WhatsApp Reply & Quote',
      desc: 'Message any buyer directly on WhatsApp Business with pre-filled enquiry replies or full quotation summaries — no copy-pasting numbers.',
      icon: '💬',
    },
    {
      title: 'Direct Email Quotation Delivery',
      desc: 'Send professional PDF quotations straight to the buyer’s inbox while automatically receiving a copy in your own email.',
      icon: '✉️',
    },
    {
      title: 'Private & Secure Workspace',
      desc: 'Protected by database-level Row Level Security (RLS) so every business’s leads, integrations, and logs remain strictly isolated.',
      icon: '🔒',
    },
    {
      title: 'Mobile-First Control',
      desc: 'Manage leads, generate quotations, and track enquiry activity right from your Android phone browser or desktop.',
      icon: '📱',
    },
  ];

  const problems = [
    {
      title: 'Slow Replies Lose Deals',
      desc: 'Buyers contact 5–10 suppliers at once. The first supplier to send a clean, professional quotation gets the call.',
    },
    {
      title: 'Manual Quoting Wastes Hours',
      desc: 'Stop editing Word and Excel sheets for every enquiry, calculating GST by hand, and saving PDFs one by one.',
    },
    {
      title: 'Scattered Lead Tracking',
      desc: 'Keep all your IndiaMART and TradeIndia enquiries organized in one dashboard instead of losing them in chats and emails.',
    },
  ];

  const steps = [
    {
      num: '1',
      title: 'Create Your Account',
      desc: 'Sign in with your email using a secure magic link — no password headaches.',
    },
    {
      num: '2',
      title: 'Add Business & Webhook',
      desc: 'Enter your company details, GST settings, and connect your IndiaMART or TradeIndia webhook.',
    },
    {
      num: '3',
      title: 'Send Quotes & Close Deals',
      desc: 'Open incoming leads, generate a PDF quotation in seconds, and share on WhatsApp or Email in one tap.',
    },
  ];

  const plans = [
    {
      name: 'Free Trial',
      price: '₹0',
      period: 'for 7 days',
      badge: 'Start Here',
      desc: 'Explore the dashboard, capture test leads, and create GST-ready quotations.',
      items: [
        'Full Leads Dashboard access',
        'Multi-product GST PDF quotations',
        '1-click WhatsApp & Email sharing',
        'Mobile & desktop access',
      ],
      cta: 'Start Free Trial',
      highlight: false,
    },
    {
      name: 'Basic Plan',
      price: '₹799',
      period: '/ month',
      badge: 'Most Popular',
      desc: 'Ideal for growing suppliers and wholesalers handling daily enquiries and quotations.',
      items: [
        'IndiaMART & TradeIndia webhook capture',
        'Unlimited GST PDF quotation creation',
        '1-click WhatsApp Business replies',
        'Automatic Email quotation delivery',
      ],
      cta: 'Get Started',
      highlight: true,
    },
    {
      name: 'Pro Plan',
      price: '₹1,499',
      period: '/ month',
      badge: 'For Active Teams',
      desc: 'Built for active businesses wanting full automation and higher workflow capacity.',
      items: [
        'Everything in Basic Plan',
        'Team member lead visibility',
        'Higher enquiry automation capacity',
        'Priority workflow support',
      ],
      cta: 'Choose Pro',
      highlight: false,
    },
  ];

  const faqs = [
    {
      q: 'Do I need a laptop to use BS Sangnex AI CRM?',
      a: 'No. The entire dashboard is mobile-friendly and works smoothly on Android Chrome as well as desktop browsers.',
    },
    {
      q: 'Do I need the paid Meta WhatsApp API to start?',
      a: 'No. You can send replies and quotations immediately using the built-in 1-click WhatsApp Business buttons — no lengthy business verification required to get started.',
    },
    {
      q: 'Is my customer and lead data private?',
      a: 'Yes. Every database table is protected by strict Row Level Security (RLS) so only you and authorized team members can view your business data.',
    },
    {
      q: 'Can I customize GST % and add multiple products in one quotation?',
      a: 'Yes. You can add multiple line items, apply variable GST rates, and include both supplier and buyer details on every PDF quotation.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="/" className="text-lg font-extrabold tracking-tight text-blue-600 sm:text-xl">
            BS Sangnex AI CRM
          </a>
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-blue-600">Features</a>
            <a href="#how-it-works" className="hover:text-blue-600">How It Works</a>
            <a href="#pricing" className="hover:text-blue-600">Pricing</a>
            <a href="#faq" className="hover:text-blue-600">FAQ</a>
            <a
              href="https://bssangnex.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-600 hover:underline"
            >
              BS SANGNEX Marketplace ↗
            </a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="/login/"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Login
            </a>
            <a
              href="/login/"
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              Free Trial
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-white to-slate-50 px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-block rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700 sm:text-sm">
            Built for Indian Suppliers &amp; Wholesalers
          </span>
          <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            <a
              href="https://bssangnex.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 underline decoration-blue-300 underline-offset-4 hover:text-blue-700"
            >
              BS SANGNEX Marketplace
            </a>
            , IndiaMART &amp; TradeIndia Enquiries — Automatically Converted into Quotations
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            <strong>BS Sangnex AI CRM</strong> captures your enquiries automatically, generates GST-ready PDF quotations, and lets you send replies via <strong>WhatsApp</strong> and <strong>Email</strong> in one click.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="/login/"
              className="w-full rounded-xl bg-blue-600 px-7 py-3.5 text-center text-base font-semibold text-white shadow-md hover:bg-blue-700 sm:w-auto"
            >
              Start 7-Day Free Trial →
            </a>
            <a
              href="/login/"
              className="w-full rounded-xl border border-slate-300 bg-white px-7 py-3.5 text-center text-base font-semibold text-slate-700 hover:bg-slate-50 sm:w-auto"
            >
              Login to Dashboard
            </a>
          </div>
          <p className="mt-4 text-xs font-medium text-slate-500 sm:text-sm">
            No coding required · Works on mobile &amp; desktop · Powered by{' '}
            <a
              href="https://bssangnex.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-600 hover:underline"
            >
              BS SANGNEX Marketplace
            </a>
          </p>
        </div>
      </section>

      {/* Why Suppliers Switch */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Why Suppliers Switch to BS Sangnex AI CRM
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            Respond faster, look more professional, and keep every enquiry under control.
          </p>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {problems.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-white px-4 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Everything You Need to Close Enquiries Faster
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
              Simple tools designed specifically for Indian sales workflows.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-6 transition hover:border-blue-300 hover:bg-white hover:shadow-sm"
              >
                <div className="text-2xl">{f.icon}</div>
                <h3 className="mt-3 text-lg font-bold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Get Started in 3 Simple Steps
          </h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.num}
              className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm"
            >
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-lg font-bold text-white">
                {step.num}
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="bg-white px-4 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Simple, Transparent Pricing
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Start free for 7 days. Simple monthly billing — cancel anytime.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col rounded-2xl border p-6 shadow-sm ${
                  plan.highlight
                    ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      plan.highlight
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {plan.badge}
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">{plan.price}</span>
                  <span className="text-sm text-slate-500">{plan.period}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{plan.desc}</p>
                <ul className="mt-5 flex-1 space-y-2.5 text-sm text-slate-700">
                  {plan.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-0.5 text-green-600">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <a
                  href="/login/"
                  className={`mt-6 block w-full rounded-xl py-3 text-center text-sm font-semibold ${
                    plan.highlight
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {plan.cta}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="mt-8 space-y-3">
          {faqs.map((faq) => (
            <details
              key={faq.q}
              className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900">
                <span>{faq.q}</span>
                <span className="text-xl leading-none text-slate-400 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-blue-600 px-4 py-14 text-center text-white sm:px-6 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
            Ready to Reply Faster &amp; Win More Orders?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-blue-100 sm:text-base">
            Set up your workspace in minutes and start sending GST-ready quotations straight from your phone.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="/login/"
              className="w-full rounded-xl bg-white px-8 py-3.5 text-base font-bold text-blue-700 shadow-md hover:bg-blue-50 sm:w-auto"
            >
              Start Your 7-Day Free Trial →
            </a>
            <a
              href="https://bssangnex.com"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full rounded-xl border border-blue-200 px-8 py-3.5 text-base font-semibold text-white hover:bg-blue-700 sm:w-auto"
            >
              Visit BS SANGNEX Marketplace ↗
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center text-sm text-slate-500 sm:flex-row sm:text-left">
          <div>
            <p className="font-bold text-slate-800">BS Sangnex AI CRM</p>
            <p className="mt-0.5 text-xs">
              Automated Lead &amp; Quotation Platform for Indian Businesses
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm">
            <a
              href="https://bssangnex.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-600 hover:underline"
            >
              BS SANGNEX Marketplace
            </a>
            <a href="/login/" className="hover:text-blue-600">Login</a>
            <a href="#pricing" className="hover:text-blue-600">Pricing</a>
            <a href="#faq" className="hover:text-blue-600">FAQ</a>
            <a href="mailto:akdbusinesssaas@gmail.com" className="hover:text-blue-600">
              akdbusinesssaas@gmail.com
            </a>
          </div>
        </div>
        <div className="mx-auto mt-6 max-w-6xl border-t border-slate-100 pt-4 text-center text-xs text-slate-400">
          © 2026 BS Sangnex AI CRM ·{' '}
          <a
            href="https://bssangnex.com"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-blue-600"
          >
            BS SANGNEX Marketplace
          </a>
          . All rights reserved.
        </div>
      </footer>
    </div>
  );
}
