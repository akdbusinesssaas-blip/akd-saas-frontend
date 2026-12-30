export const metadata = {
  title: 'Refund & Cancellation Policy | BS Sangnex AI CRM',
  description:
    'Refund and Subscription Cancellation Policy for BS Sangnex AI CRM (https://bssangnex.info), covering trials, monthly subscriptions, and duplicate payment refunds.',
};

const EFFECTIVE_DATE = 'December 30, 2026';
const CONTACT_EMAIL = 'akdbusinesssaas@gmail.com';
const WEBSITE_URL = 'https://bssangnex.info';

export default function RefundPolicyPage() {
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
              Billing &amp; Compliance
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Refund &amp; Cancellation Policy
            </h1>
            <p className="mt-3 text-sm text-slate-600">
              <strong>Effective Date:</strong> {EFFECTIVE_DATE} &nbsp;|&nbsp;{' '}
              <strong>Last Updated:</strong> {EFFECTIVE_DATE}
            </p>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              This Refund &amp; Cancellation Policy applies to all subscriptions
              and payments made for <strong>BS Sangnex AI CRM</strong> (
              <a
                href={WEBSITE_URL}
                className="font-medium text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-700"
              >
                {WEBSITE_URL}
              </a>
              ).
            </p>
          </div>

          <div className="mt-8 space-y-8 text-sm leading-7 text-slate-700">
            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                1. Free Trial Period
              </h2>
              <p className="mt-2">
                New accounts may receive a <strong>7-day free trial</strong> to
                evaluate the platform features before purchasing a paid plan. No
                subscription fee is charged if you do not upgrade after the trial.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                2. Subscription Cancellation
              </h2>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>
                  You may cancel your monthly subscription at any time before the
                  next billing renewal date by emailing{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=Subscription%20Cancellation%20-%20BS%20Sangnex%20AI%20CRM`}
                    className="font-medium text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-700"
                  >
                    {CONTACT_EMAIL}
                  </a>{' '}
                  or cancelling directly from your payment/UPI autopay mandate.
                </li>
                <li>
                  Once cancelled, your account will remain active until the end of
                  your current paid billing cycle, and no further recurring charge
                  will be initiated.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                3. Refund Eligibility
              </h2>
              <ul className="mt-2 list-disc space-y-2 pl-5">
                <li>
                  <strong>Subscription Fees:</strong> Because BS Sangnex AI CRM is
                  a digital SaaS product with instant activation and a free trial
                  period, subscription payments already billed for an active cycle
                  are generally <strong>non-refundable</strong> once the billing
                  period has started.
                </li>
                <li>
                  <strong>Duplicate or Failed Payments:</strong> If your account is
                  debited twice for the same cycle, or a payment is debited without
                  activating your plan due to a technical issue, you are eligible
                  for a <strong>100% refund</strong> of the excess/failed amount.
                </li>
                <li>
                  <strong>Third-Party Charges:</strong> WhatsApp Cloud API message
                  charges billed directly by Meta Platforms, Inc. or third-party
                  services are outside our billing system and are non-refundable by
                  BS Sangnex AI CRM.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">
                4. Refund Processing Timeline
              </h2>
              <p className="mt-2">
                Approved refunds are initiated within{' '}
                <strong>2 business days</strong> and credited back to the original
                payment method (UPI, card, or bank account via Razorpay) within{' '}
                <strong>5 to 7 working days</strong>, depending on your bank or
                payment provider.
              </p>
            </section>

            <section className="border-t border-slate-200 pt-6">
              <h2 className="text-lg font-semibold text-slate-900">
                5. How to Request a Cancellation or Refund
              </h2>
              <p className="mt-2">
                Send an email from your registered email address with your{' '}
                <strong>Payment ID</strong>, registered phone number, and reason
                for the request:
              </p>
              <div className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
                <p>
                  <strong>Email:</strong>{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=Refund%20Request%20-%20BS%20Sangnex%20AI%20CRM`}
                    className="font-medium text-indigo-600 underline decoration-indigo-200 underline-offset-2 hover:text-indigo-700"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </p>
                <p>
                  <strong>Support Response Time:</strong> Within 1–2 business days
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
