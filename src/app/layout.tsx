import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AICTE Security Deposit & FDR Portal (SIH26265)',
  description: 'Statutory lifecycle, verification, tracking and release management for institutional FDRs (MoE, Govt. of India)',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-100 text-slate-900 antialiased selection:bg-sky-200">
        {children}
      </body>
    </html>
  );
}
