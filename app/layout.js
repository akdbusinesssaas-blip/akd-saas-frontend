import './globals.css';

export const metadata = {
  title: 'BS Sangnex AI CRM — B2B Lead & Quotation Automation',
  description: 'IndiaMART & TradeIndia AI Auto-Reply, Quotation & WhatsApp CRM',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Sangnex AI'
  }
};

export const viewport = {
  themeColor: '#2563eb'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">{children}</body>
    </html>
  );
}
