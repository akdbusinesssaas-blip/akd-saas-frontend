export const metadata = {
  title: 'Terms & Conditions | BS Sangnex AI CRM',
  description:
    'Terms and Conditions governing the use of BS Sangnex AI CRM (https://bssangnex.info), including subscriptions, WhatsApp Business Platform compliance, and acceptable use.',
};

const EFFECTIVE_DATE = 'December 30, 2026';
const CONTACT_EMAIL = 'akdbusinesssaas@gmail.com';
const WEBSITE_URL = 'https://bssangnex.info';

export default function TermsPage() {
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
              Terms &amp; Conditions
            </h1>
            <p className="mt-3 text-sm text-slate-600">
              <strong>Effective Date:</strong> {EFFECTIVE_DATE} &nbsp;|&nbsp;{' '}
              <strong>Last Updated:</strong> {EFFECTIVE_DATE}
            </p>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              These Terms &amp; Conditions (&ldquo;Terms&rdquo;) govern your access
              to and use of <strong>BS Sangnex AI CRM</strong> (operated by Ashwani
              Dubey, India; accessible at{' '}
              <a
                href={WEBSITE_URL}
                className="font-medium text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-700"
              >
                {WEBSITE_URL}
              </a>
              ). By creating an account, subscribing to a plan, or using the Service,
              you agree to be bound by these Terms.
            </p>
          </div>

          <div className="mt-8 space-y-8 text-sm leading-7 text-slate-700">
            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                1. Account Registration &amp; Eligibility
              </h2>
              <p className="mt-2">
                BS Sangnex AI CRM is a business-to-business (B2B) software platform.
                You must be at least 18 years old and authorized to act on behalf of
                your business. You are responsible for maintaining accurate account
                details, keeping your login credentials secure, and all activity
                performed under your account or invited team seats.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                2. Scope of Services
              </h2>
              <p className="mt-2">
                Subject to your active plan, the Service provides lead and enquiry
                management, multilingual AI translation, AI-assisted product
                specifications, PDF quotation and invoice generation, voice AI
                tools, follow-up tracking, team seat management, and integrations
                with official third-party APIs such as the Meta WhatsApp Business
                Platform.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                3. Subscription Plans, Pricing &amp; Taxes
              </h2>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>
                  Paid subscriptions (such as Basic and Pro monthly plans) are
                  billed in Indian Rupees (INR) through authorized payment gateways
                  such as Razorpay.
                </li>
                <li>
                  Applicable taxes, including GST where applicable, are added at
                  checkout and shown on your payment receipt or invoice.
                </li>
                <li>
                  Promotional or launch pricing applies only for the stated offer
                  period. We reserve the right to update plan pricing with advance
                  notice prior to your next billing cycle.
                </li>
                <li>
                  Cancellations and refunds are governed by our{' '}
                  <a
                    href="/refund"
                    className="font-medium text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-700"
                  >
                    Refund &amp; Cancellation Policy
                  </a>
                  .
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                4. WhatsApp Business Platform &amp; Acceptable Use
              </h2>
              <p className="mt-2">
                When connecting WhatsApp Business API or sending automated/manual
                messages through the Service, you agree to:
              </p>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  Comply with Meta&rsquo;s WhatsApp Business Messaging Policy,
                  Commerce Policy, and all applicable Indian telecom and data
                  privacy laws.
                </li>
                <li>
                  Obtain valid opt-in consent from recipients before sending
                  marketing or promotional messages.
                </li>
                <li>
                  Pay Meta&rsquo;s per-message WhatsApp Cloud API charges directly
                  to Meta (where applicable via your own Meta payment method), as
                  those charges are separate from your CRM subscription fee.
                </li>
                <li>
                  Never use the Service for spam, phishing, illegal goods, fraud,
                  harassment, or unauthorized scraping.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                5. AI Outputs &amp; Accuracy
              </h2>
              <p className="mt-2">
                AI-generated translations, product specifications, voice responses,
                and quotation drafts are provided as assistive tools. You are
                solely responsible for reviewing all prices, GST rates, HSN/SAC
                codes, technical claims, and legal details before sending any
                message, quotation, or invoice to a buyer.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                6. Intellectual Property &amp; Customer Data
              </h2>
              <p className="mt-2">
                All software, UI designs, branding, and underlying code of BS
                Sangnex AI CRM remain the intellectual property of BS Sangnex AI
                CRM. You retain ownership of your business leads, uploaded logos,
                letterheads, signatures, and quotations, and grant us a limited
                license to process them solely to deliver the Service as described
                in our{' '}
                <a
                  href="/privacy"
                  className="font-medium text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-700"
                >
                  Privacy Policy
                </a>
                .
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                7. Suspension &amp; Termination
              </h2>
              <p className="mt-2">
                We may suspend or terminate access if you breach these Terms,
                misuse WhatsApp/Meta APIs, fail to pay subscription dues, or engage
                in fraudulent activity. You may stop using the Service or request
                account deletion at any time by contacting us.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                8. Limitation of Liability
              </h2>
              <p className="mt-2">
                The Service is provided on an &ldquo;as is&rdquo; and &ldquo;as
                available&rdquo; basis. To the maximum extent permitted by law, BS
                Sangnex AI CRM shall not be liable for indirect, incidental, or
                consequential damages, lost profits, or downtime caused by
                third-party platforms (including Meta, WhatsApp, Supabase, Google,
                Render, or Razorpay). Our total liability for any claim shall not
                exceed the subscription fees paid by you in the three (3) months
                preceding the claim.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                9. Governing Law &amp; Jurisdiction
              </h2>
              <p className="mt-2">
                These Terms are governed by the laws of India. Any disputes arising
                out of or relating to the Service shall be subject to the exclusive
                jurisdiction of the competent courts in India.
              </p>
            </section>

            <section className="border-t border-slate-200 pt-6">
              <h2 className="text-lg font-semibold text-slate-900">
                10. Contact Us
              </h2>
              <div className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
                <p>
                  <strong>Business / Brand:</strong> BS Sangnex AI CRM
                </p>
                <p>
                  <strong>Operator:</strong> Ashwani Dubey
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
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
