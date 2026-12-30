export const metadata = {
  title: 'Privacy Policy | BS Sangnex AI CRM',
  description:
    'Privacy Policy and Data Deletion instructions for BS Sangnex AI CRM (https://bssangnex.info), including WhatsApp Business Platform and Meta API data handling.',
};

const EFFECTIVE_DATE = 'December 28, 2026';
const CONTACT_EMAIL = 'akdbusinesssaas@gmail.com';
const WEBSITE_URL = 'https://bssangnex.info';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4 sm:px-8">
          <a
            href="/"
            className="text-base font-semibold tracking-tight text-slate-900 hover:text-indigo-600"
          >
            BS Sangnex AI CRM
          </a>
          <a
            href="/login"
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
          >
            Back to Login
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <div className="border-b border-slate-200 pb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Legal &amp; Compliance
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="mt-3 text-sm text-slate-600">
              <strong>Effective Date:</strong> {EFFECTIVE_DATE} &nbsp;|&nbsp;{' '}
              <strong>Last Updated:</strong> {EFFECTIVE_DATE}
            </p>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              This Privacy Policy explains how <strong>BS Sangnex AI CRM</strong>{' '}
              (operated by Ashwani Dubey, India; accessible at{' '}
              <a
                href={WEBSITE_URL}
                className="font-medium text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-700"
              >
                {WEBSITE_URL}
              </a>
              ) collects, uses, stores, protects, and deletes information when you
              use our B2B enquiry management, quotation generation, AI translation,
              voice assistant, and official WhatsApp Business Platform integrations
              (collectively, the &ldquo;Service&rdquo;).
            </p>
          </div>

          <div className="mt-8 space-y-8 text-sm leading-7 text-slate-700">
            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                1. Information We Collect
              </h2>
              <p className="mt-2">
                Depending on how you use the Service, we collect the following
                categories of information:
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  <strong>Account &amp; Authentication Information:</strong> Your
                  name, email address, phone number, login credentials, or Google
                  OAuth profile identifiers when you register or sign in.
                </li>
                <li>
                  <strong>Business Profile &amp; Branding Assets:</strong> Company
                  name, business address, GSTIN (optional), contact numbers, email,
                  and any logo, letterhead, or signature/stamp images you choose to
                  upload for PDF quotations.
                </li>
                <li>
                  <strong>Leads &amp; Enquiry Records:</strong> Buyer names, phone
                  numbers, email addresses, cities, product requirements, quotation
                  details, follow-up dates, and lead sources imported or synced by
                  you (such as manual entry, IndiaMART, TradeIndia, BS SANGNEX
                  Marketplace, Email, or WhatsApp).
                </li>
                <li>
                  <strong>WhatsApp Business Platform &amp; Meta Data:</strong> When
                  you connect a WhatsApp Business Account via Meta Embedded Signup
                  or Cloud API, we process your WhatsApp Business Account ID, phone
                  number ID, message templates, message delivery statuses, webhook
                  events, and incoming/outgoing message content strictly as
                  authorized by your business.
                </li>
                <li>
                  <strong>AI Translation &amp; Voice Inputs:</strong> Text messages,
                  product descriptions, or voice queries submitted to generate
                  technical specifications, translations across supported Indian
                  languages, or AI voice replies.
                </li>
                <li>
                  <strong>Subscription &amp; Billing Metadata:</strong> Plan type,
                  subscription status, transaction IDs, and payment confirmation
                  details processed through Razorpay. We do <strong>not</strong>{' '}
                  store your full credit/debit card numbers, CVV, or UPI PINs on
                  our servers.
                </li>
                <li>
                  <strong>Technical &amp; Usage Data:</strong> Browser type, device
                  information, request timestamps, and diagnostic logs required for
                  security, debugging, and service reliability.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                2. How We Use Information
              </h2>
              <p className="mt-2">We use collected information solely to:</p>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  Create and manage your BS Sangnex AI CRM account, dashboard, and
                  authentication flows (including email OTP verification and
                  password resets).
                </li>
                <li>
                  Sync, organize, deduplicate, and track your business enquiries,
                  replies, quotations, and follow-up reminders.
                </li>
                <li>
                  Send and receive official WhatsApp Business messages, manage
                  approved WhatsApp message templates, and deliver webhook updates
                  on your behalf.
                </li>
                <li>
                  Generate GST-ready PDF quotations using your optional branding
                  settings and provide AI-assisted product specifications and
                  multilingual translations.
                </li>
                <li>
                  Process subscription billing, send payment confirmation emails,
                  and provide customer support.
                </li>
                <li>
                  Detect fraud, prevent abuse, enforce our terms, and comply with
                  applicable laws.
                </li>
              </ul>
            </section>

            <section className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-5">
              <h2 className="text-lg font-semibold text-slate-900">
                3. Meta &amp; WhatsApp Business Platform Data Usage
              </h2>
              <p className="mt-2">
                BS Sangnex AI CRM uses Meta&rsquo;s official WhatsApp Business
                Platform (Cloud API) and Embedded Signup. In accordance with Meta
                Platform Terms and Developer Policies:
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  We act as a service provider/tech provider processing WhatsApp
                  Business data strictly on behalf of the connected client business.
                </li>
                <li>
                  We do <strong>not</strong> sell, rent, or trade WhatsApp messages,
                  contact lists, or Meta Platform Data to third parties or data
                  brokers.
                </li>
                <li>
                  We do <strong>not</strong> use one client&rsquo;s Meta or WhatsApp
                  data to target ads, train unrelated advertising profiles, or share
                  data across separate client accounts.
                </li>
                <li>
                  Client WhatsApp access/business tokens are isolated per business
                  account and used only for authorized messaging, template
                  management, and webhook delivery.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                4. Third-Party Service Providers
              </h2>
              <p className="mt-2">
                We rely on trusted infrastructure and API providers strictly as
                needed to operate the Service:
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  <strong>Meta Platforms, Inc.:</strong> Official WhatsApp Business
                  Cloud API, Embedded Signup, and webhooks.
                </li>
                <li>
                  <strong>Supabase:</strong> Authentication, database hosting, Row-Level
                  Security, and private/public brand asset storage.
                </li>
                <li>
                  <strong>Render &amp; Cloudflare / Vercel:</strong> Cloud backend,
                  frontend hosting, and SSL/HTTPS delivery.
                </li>
                <li>
                  <strong>Google LLC:</strong> Google OAuth sign-in and Gemini API
                  for requested AI translations, voice assistance, and product
                  specification generation.
                </li>
                <li>
                  <strong>Razorpay:</strong> Subscription billing and payment
                  processing.
                </li>
              </ul>
              <p className="mt-3">
                We may also disclose information if required to comply with a valid
                legal obligation, court order, or government request, or to protect
                the rights, safety, and security of our users and platform.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                5. Data Security
              </h2>
              <p className="mt-2">
                We implement reasonable administrative, technical, and
                organizational safeguards to protect your data, including HTTPS/TLS
                encryption in transit, database access controls with Row-Level
                Security (RLS), authenticated API endpoints, and isolated per-client
                API credentials. However, no internet transmission or electronic
                storage method can be guaranteed to be 100% secure.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                6. Data Retention
              </h2>
              <p className="mt-2">
                We retain your account data, leads, uploaded branding assets, and
                messaging logs only for as long as your account remains active or as
                necessary to deliver the Service, resolve disputes, maintain billing
                records, and comply with applicable Indian tax and legal
                obligations. When data is no longer required, it is deleted or
                anonymized.
              </p>
            </section>

            <section className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="text-lg font-semibold text-slate-900">
                7. User Data Deletion Instructions
              </h2>
              <p className="mt-2">
                You may request deletion of your BS Sangnex AI CRM account and
                associated personal or Meta/WhatsApp platform data at any time:
              </p>
              <ol className="mt-3 list-decimal space-y-2 pl-5">
                <li>
                  Send an email from your registered email address to{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=Data%20Deletion%20Request%20-%20BS%20Sangnex%20AI%20CRM`}
                    className="font-medium text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-700"
                  >
                    {CONTACT_EMAIL}
                  </a>{' '}
                  with the subject line{' '}
                  <strong>&ldquo;Data Deletion Request&rdquo;</strong>.
                </li>
                <li>
                  Include your registered account email, business name, and
                  (if applicable) the connected WhatsApp Business phone number you
                  wish to disconnect and delete.
                </li>
                <li>
                  You may also revoke our app&rsquo;s permissions directly from your{' '}
                  <strong>Meta Business Suite / Facebook Business Integrations</strong>{' '}
                  settings.
                </li>
              </ol>
              <p className="mt-3">
                Once your identity is verified, we will permanently delete your
                active account data, uploaded branding assets, and stored Meta /
                WhatsApp tokens within <strong>30 calendar days</strong> (excluding
                records that must be retained for statutory tax, invoicing, or legal
                compliance) and confirm completion by email.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                8. Your Privacy Rights
              </h2>
              <p className="mt-2">
                In accordance with applicable Indian law, including the Digital
                Personal Data Protection Act, 2023 (DPDP Act), you may have the
                right to access information about your personal data, request
                correction of inaccurate details, withdraw consent where processing
                is consent-based, request erasure of personal data, and raise
                grievances with our contact below.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                9. Cookies &amp; Local Storage
              </h2>
              <p className="mt-2">
                We use essential cookies and browser local storage solely to keep
                you signed in, preserve dashboard filter/language preferences, and
                maintain secure session state. We do not use third-party
                cross-site advertising trackers.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                10. Children&rsquo;s Privacy
              </h2>
              <p className="mt-2">
                BS Sangnex AI CRM is a business-to-business (B2B) software platform
                and is not intended for individuals under the age of 18. We do not
                knowingly collect personal information from children.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                11. Changes to This Privacy Policy
              </h2>
              <p className="mt-2">
                We may update this Privacy Policy periodically to reflect new
                features, Meta/WhatsApp platform updates, or legal requirements. Any
                revisions will be posted on this page with an updated effective
                date.
              </p>
            </section>

            <section className="border-t border-slate-200 pt-6">
              <h2 className="text-lg font-semibold text-slate-900">
                12. Contact &amp; Grievance Redressal
              </h2>
              <p className="mt-2">
                If you have questions, privacy requests, or grievances regarding
                this Privacy Policy or our data practices, please contact:
              </p>
              <div className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
                <p>
                  <strong>Business / Brand:</strong> BS Sangnex AI CRM
                </p>
                <p>
                  <strong>Operator / Grievance Contact:</strong> Ashwani Dubey
                </p>
                <p>
                  <strong>Email:</strong>{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="font-medium text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-700"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </p>
                <p>
                  <strong>Website:</strong>{' '}
                  <a
                    href={WEBSITE_URL}
                    className="font-medium text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-700"
                  >
                    {WEBSITE_URL}
                  </a>
                </p>
                <p>
                  <strong>Jurisdiction:</strong> Mumbai, Maharashtra, India
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
