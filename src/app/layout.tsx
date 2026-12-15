import type { Metadata } from 'next';
import { SessionNavigation } from '@/features/auth/components/session-navigation';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Lite LMS', template: '%s | Lite LMS' },
  description: 'Book and manage student consultations with your teachers.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-[#f9faf6] text-foreground antialiased">
        <SessionNavigation />
        {children}
      </body>
    </html>
  );
}
