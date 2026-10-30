import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AICTE Security Deposit & FDR Portal (SIH26265)',
  description: 'Statutory lifecycle, verification, tracking and release management for institutional FDRs',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="border-b border-slate-200 bg-white shadow-sm">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center space-x-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#0B3B60] text-white font-bold">
                AICTE
              </div>
              <div>
                <h1 className="text-base font-semibold text-slate-900">
                  AICTE Security Deposit & FDR Portal
                </h1>
                <p className="text-xs text-slate-500">Ministry of Education, Government of India (SIH26265)</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                PROTOTYPE / DEMO MODE
              </span>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </body>
    </html>
  );
}

