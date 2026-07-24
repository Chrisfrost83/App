import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SessionProvider } from '@/hooks/useSession';

export const metadata: Metadata = {
  title: 'Movement Intelligence',
  description: 'A camera-assisted movement observation research prototype.',
};

export const viewport: Viewport = {
  themeColor: '#08090d',
  width: 'device-width',
  initialScale: 1,
  // No maximumScale: pinch-to-zoom must stay available for low-vision users (WCAG 1.4.4).
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-[#08090d] text-slate-100 antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
