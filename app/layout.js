import './globals.css';

export const metadata = {
  title: 'AKD — B2B Lead Auto-Reply',
  description: 'IndiaMART & TradeIndia Auto-Reply SaaS',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'AKD'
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
