import type { Metadata } from 'next';
import { fontHeading, fontBody } from '@/lib/fonts';
import '../../globals.css';

export const metadata: Metadata = {
  title: 'OMA — لوحة التحكم',
  robots: { index: false, follow: false },
};

export default function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={`${fontHeading.variable} ${fontBody.variable}`}>
      <body className="min-h-dvh bg-surface-muted antialiased">{children}</body>
    </html>
  );
}
