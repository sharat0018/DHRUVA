import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const interfaceFont = localFont({
  src: [
    {
      path: '../../public/fonts/Interface-Regular.ttf',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../public/fonts/Interface-Bold.ttf',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-interface',
  display: 'swap',
});

const displayFont = localFont({
  src: [
    {
      path: '../../public/fonts/Display-Regular.ttf',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../public/fonts/Display-Bold.ttf',
      weight: '700',
      style: 'normal',
    },
  ],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'DHRUVA • AICTE Security Deposit & FDR Management Portal (SIH26265)',
  description: 'Statutory lifecycle, verification, tracking and release management for institutional FDRs (MoE, Govt. of India)',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <html lang="en" className={`${interfaceFont.variable} ${displayFont.variable}`}>
      <body className="min-h-screen bg-[#F8FAFC] text-[#262626] font-sans antialiased selection:bg-amber-100">
        {children}
      </body>
    </html>
  );
}
