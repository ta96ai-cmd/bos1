import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BOS — Business Operating System',
  description: 'Production operations system for print packaging manufacturing',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}