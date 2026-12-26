export default function HomePage() {
  const stats = [
    { value: '11', label: 'Indian Languages' },
    { value: '1-Click', label: 'WhatsApp & Email Quote' },
    { value: 'GST', label: 'Ready PDF Quotations' },
    { value: 'RLS', label: 'Private Client Security' },
  ];

  const problems = [
    { icon: '⏱️', title: 'Slow Replies Lose Orders', desc: 'Buyers message 5–10 suppliers at once. The first supplier to share a clean, professional quotation wins the call.' },
    { icon: '🗣️', title: 'Language Barriers Stop Deals', desc: 'South and regional buyers speak Tamil, Telugu, Kannada, or Marathi while sales teams use Hindi or English.' },
    { icon: '📊', title: 'Manual Quoting Wastes Hours', desc: 'Stop editing Word and Excel sheets for every enquiry, calculating GST by hand, and losing chats across phones.' },
  ];

  const features = [
    { icon: '📥', title: 'Automated Lead Capture', desc: 'Connect IndiaMART, TradeIndia, and BS SANGNEX Marketplace webhooks so every enquiry lands in real time.' },
    { icon: '📄', title: 'GST-Ready Auto-Quotation PDF', desc: 'Generate multi-product PDF quotations with custom rates, quantities, variable GST %, and full company details.' },
    { icon: '🎤', title: '11-Language 2-Way Voice AI', desc: 'Let buyers speak in Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Bengali, Punjabi, or Hindi — live translation both ways.' },
    { icon: '💬', title: '1-Click WhatsApp Reply & Quote', desc: 'Open pre-filled WhatsApp replies or quotation summaries in one tap with zero copy-pasting of phone numbers.' },
    { icon: '📧', title: 'Direct Email Quotation Delivery', desc: 'Send PDF quotations straight to the buyer inbox while keeping a copy in your own email automatically.' },
    { icon: '🔒', title: 'Private & Secure Workspace', desc: 'Database-level Row Level Security (RLS) keeps every company’s leads, integrations, and logs strictly isolated.' },
  ];

  const steps = [
    { num: '01', title: 'Create Your Account', desc: 'Sign in quickly with your email link — no complicated setup or coding required.' },
    { num: '02', title: 'Add Company & Webhook', desc: 'Save your GST profile, AI product info, and connect your enquiry webhook.' },
    { num: '03', title: 'Quote & Close Faster', desc: 'Send GST PDF quotations via WhatsApp or Email and translate buyer calls live.' },
  ];

  const plans = [
    {
      name: 'Free Trial',
      badge: 'Start Free',
      regular: null,
      price: '₹0',
      suffix: 'for 7 days',
      note: 'No credit card required',
      highlight: false,
      desc: 'Explore the dashboard, capture test leads, and test the Voice AI demo.',
      items: ['Full Leads Dashboard access', 'Test GST PDF quotations', '1-click WhatsApp & Email sharing', 'Live 11-Language Voice AI demo'],
      cta: 'Start 7-Day Free Trial',
      href: '/login/',
    },
    {
      name: 'Basic Plan',
      badge: 'New Year Offer • 33% OFF',
      regular: '₹1,499 + 18% GST',
      price: '₹999',
      suffix: '+ 18% GST / mo',
      note: 'Save ₹500/mo • Total ~₹1,179/mo incl. GST',
      highlight: false,
      desc: 'Ideal for growing suppliers who want fast GST quoting and organized leads.',
      items: ['IndiaMART, TradeIndia & BS SANGNEX leads', 'GST-ready PDF auto-quotations', '1-click WhatsApp & Email delivery', 'Standard AI product replies (1 user)'],
      cta: 'Claim Basic Offer →',
      href: '/login/',
    },
    {
      name: 'Pro Plan',
      badge: 'Best Value • 33% OFF',
      regular: '₹2,999 + 18% GST',
      price: '₹1,999',
      suffix: '+ 18% GST / mo',
      note: 'Save ₹1,000/mo • Total ~₹2,359/mo incl. GST',
      highlight: true,
      desc: 'Built for pan-India wholesalers closing deals across regional languages.',
      items: ['Everything in Basic Plan', 'Unlimited 11-Language Voice AI (/voice/)', '2-Way Live Buyer ↔ Supplier Translator', 'Regional → Hindi/English lead summaries', 'Up to 5 team seats & priority support'],
      cta: 'Claim Pro Offer →',
      href: '/login/',
    },
  ];

  const faqs = [
    { q: 'How long is the New Year 2027 Offer valid?', a: 'The ₹999 + GST (Basic) and ₹1,999 + GST (Pro) offer pricing is valid till 15 January 2027.' },
    { q: 'Can I claim 18% GST Input Tax Credit (ITC)?', a: 'Yes, where GST invoicing applies, registered businesses can claim 18% ITC on their monthly invoice.' },
    { q: 'Which languages does the Voice AI support?', a: 'Hindi, Hinglish, English, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Bengali, and Punjabi.' },
    { q: 'Do I need a laptop to run BS Sangnex AI CRM?', a: 'No. Everything works smoothly on Android mobile Chrome as well as desktop browsers.' },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Offer Announcement Bar */}
      <div className="bg-slate-900 text-white text-center text-xs sm:text-sm py-2.5 px-3 font-medium">
        🎉 New Year 2027 Offer: <span className="text-amber-300 font-semibold">33% OFF</span> on Basic (₹999 + GST) &amp; Pro (₹1,999 + GST) — Valid till 15 Jan 2027
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <a href="/" className="flex items-center gap-2 font-extrabold text-lg text-slate-900 whitespace-nowrap">
            <span className="h-8 w-8 rounded-lg bg-blue-700 text-white text-sm flex items-center justify-center">BS</span>
            <span>Sangnex AI CRM</span>
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-blue-700">Features</a>
            <a href="#voice-ai" className="hover:text-blue-700">Voice AI</a>
            <a href="#pricing" className="hover:text-blue-700">Pricing</a>
            <a href="#faq" className="hover:text-blue-700">FAQ</a>
            <a href="https://bssangnex.com" target="_blank" rel="noopener noreferrer" className="hover:text-blue-700">BS SANGNEX Marketplace ↗</a>
          </nav>
          <div className="flex items-center gap-2">
            <a href="/voice/" className="px-2.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100">🎤 Voice</a>
            <a href="/login/" className="px-3 py-1.5 text-sm font-medium text-slate-700 hover:text-blue-700">Login</a>
            <a href="/login/" className="hidden sm:inline-block px-4 py-1.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800">Free Trial</a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white py-14 sm:py-20 px-4">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <span className="inline-block px-3.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-semibold">
              Built for Indian Suppliers, Wholesalers &amp; Manufacturers
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              <a href="https://bssangnex.com" target="_blank" rel="noopener noreferrer" className="text-blue-300 underline decoration-blue-400/60 underline-offset-4 hover:text-white">
                BS SANGNEX Marketplace
              </a>
              , IndiaMART &amp; TradeIndia Enquiries — Converted into Quotations Automatically
            </h1>
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0">
              Capture every enquiry in real time, send GST-ready PDF quotations via WhatsApp &amp; Email in one click, and talk to buyers across 11 Indian languages.
            </p>
            <div className="flex flex-col sm:flex-row items-center lg:justify-start justify-center gap-3 pt-1">
              <a href="/login/" className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-500 shadow-lg shadow-blue-900/40">
                Start 7-Day Free Trial →
              </a>
              <a href="/voice/" className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-500 shadow-lg">
                🎤 Try Voice AI Demo
              </a>
            </div>
            <p className="text-xs text-slate-400">
              No coding required · Mobile &amp; desktop ready · Powered by{' '}
              <a href="https://bssangnex.com" target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:underline">
                BS SANGNEX Marketplace
              </a>
            </p>
          </div>

          {/* Workflow Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-5 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs font-semibold text-blue-200">LIVE ENQUIRY FLOW</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">● Active</span>
              </div>
              <div className="rounded-xl bg-slate-900/70 p-3.5 space-y-1">
                <p className="text-[11px] text-blue-300 font-semibold">1. Incoming Lead Captured</p>
                <p className="text-sm font-semibold">Tamil Buyer · 500 kg Copper Wire · Chennai</p>
              </div>
              <div className="rounded-xl bg-slate-900/70 p-3.5 space-y-1">
                <p className="text-[11px] text-emerald-300 font-semibold">2. AI Voice &amp; Language Bridge</p>
                <p className="text-sm text-slate-200">Auto-translated Telugu/Tamil ↔ Hindi/English</p>
              </div>
              <div className="rounded-xl bg-slate-900/70 p-3.5 space-y-1">
                <p className="text-[11px] text-amber-300 font-semibold">3. GST Quotation Sent</p>
                <p className="text-sm text-slate-200">PDF emailed + 1-click WhatsApp ready</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="border-b border-slate-200 bg-slate-50 py-8 px-4">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {stats.map((s) => (
            <div key={s.label}>
              <div className="text-2xl sm:text-3xl font-extrabold text-blue-700">{s.value}</div>
              <div className="text-xs sm:text-sm font-medium text-slate-600 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Problems */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Why Suppliers Switch to BS Sangnex AI CRM</h2>
            <p className="mt-2 text-slate-600 text-sm sm:text-base">Faster responses, zero language confusion, and clean GST quotations.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {problems.map((p) => (
              <div key={p.title} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6">
                <div className="text-2xl mb-3">{p.icon}</div>
                <h3 className="font-bold text-slate-900 mb-2">{p.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 px-4 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold">Everything You Need to Close Enquiries Faster</h2>
            <p className="mt-2 text-slate-600 text-sm sm:text-base">Purpose-built tools for Indian sales workflows.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
                <div className="h-11 w-11 rounded-xl bg-blue-50 text-2xl flex items-center justify-center mb-4">{f.icon}</div>
                <h3 className="font-bold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Voice AI Spotlight */}
      <section id="voice-ai" className="py-14 px-4 bg-white">
        <div className="max-w-5xl mx-auto rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-8 sm:p-10 shadow-xl grid md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-3">
            <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-xs font-semibold">NEW FEATURE • INCLUDED IN PRO</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold">Break the North–South Language Barrier</h2>
            <p className="text-sm sm:text-base text-emerald-50">
              Buyer speaks Tamil, Telugu, Kannada, or Malayalam — Supplier hears and reads Hindi or English instantly, and vice versa.
            </p>
          </div>
          <div className="md:text-right">
            <a href="/voice/" className="inline-block w-full md:w-auto px-6 py-3.5 rounded-xl bg-white text-emerald-800 font-bold text-center hover:bg-emerald-50 shadow-md">
              🎤 Open Live Translator
            </a>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-16 px-4 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-10">Start in 3 Simple Steps</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {steps.map((s) => (
              <div key={s.num} className="rounded-2xl border border-slate-200 bg-white p-6">
                <span className="text-sm font-extrabold text-blue-700">{s.num}</span>
                <h3 className="font-bold text-slate-900 mt-2 mb-1.5">{s.title}</h3>
                <p className="text-sm text-slate-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-16 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-block px-3.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold mb-2">
              🎉 New Year 2027 Special Offer — Valid till 15 Jan 2027
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold">Simple, Transparent Pricing</h2>
            <p className="mt-2 text-slate-600 text-sm">Start free for 7 days. GST invoice available for 18% ITC claim where applicable.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan) => (
              <div key={plan.name} className={`rounded-2xl p-7 flex flex-col justify-between bg-white border ${plan.highlight ? 'border-blue-700 ring-4 ring-blue-100 shadow-xl relative' : 'border-slate-200 shadow-sm'}`}>
                <div>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold mb-4 ${plan.highlight ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'}`}>
                    {plan.badge}
                  </span>
                  <h3 className="text-xl font-bold text-slate-900">{plan.name}</h3>
                  <div className="mt-3">
                    {plan.regular && <p className="text-sm text-slate-400 line-through">Regular {plan.regular}/mo</p>}
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-4xl font-extrabold text-slate-900">{plan.price}</span>
                      <span className="text-sm font-medium text-slate-600">{plan.suffix}</span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-emerald-700">{plan.note}</p>
                  </div>
                  <p className="mt-4 text-sm text-slate-600">{plan.desc}</p>
                  <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                    {plan.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="text-emerald-600 font-bold">✓</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <a href={plan.href} className={`mt-7 block w-full py-3 rounded-xl text-center text-sm font-bold transition ${plan.highlight ? 'bg-blue-700 text-white hover:bg-blue-800 shadow-md' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
                  {plan.cta}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 px-4 bg-slate-50">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-8">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map((f) => (
              <div key={f.q} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-slate-900">{f.q}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-blue-700 text-white py-14 px-4 text-center">
        <div className="max-w-3xl mx-auto space-y-4">
          <h2 className="text-2xl sm:text-4xl font-extrabold">Ready to Reply Faster &amp; Win More Orders?</h2>
          <p className="text-blue-100 text-sm sm:text-base">Lock in your New Year 2027 pricing before 15 January 2027.</p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <a href="/login/" className="px-7 py-3 rounded-xl bg-white text-blue-800 font-bold hover:bg-blue-50">Start 7-Day Free Trial</a>
            <a href="/voice/" className="px-7 py-3 rounded-xl bg-blue-900 text-white font-semibold hover:bg-blue-950 border border-blue-500">Try Voice AI Demo</a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 py-8 px-4 text-center text-xs sm:text-sm space-y-2">
        <p className="font-bold text-white">BS Sangnex AI CRM</p>
        <p>
          Powered by{' '}
          <a href="https://bssangnex.com" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
            BS SANGNEX Marketplace
          </a>
          {' '}·{' '}
          <a href="/voice/" className="text-emerald-400 hover:underline">Voice AI</a>
          {' '}·{' '}
          <a href="/login/" className="text-blue-400 hover:underline">Login</a>
        </p>
        <p className="text-slate-600">© 2026–2027 BS Sangnex AI CRM. All rights reserved.</p>
      </footer>
    </div>
  );
}
