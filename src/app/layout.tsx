import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Student consultations | Lite LMS',
  description: 'A local preview of the Lite LMS student consultation portal.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-[#f9faf6] text-[#153c35] antialiased">{children}</body>
    </html>
  );
}
