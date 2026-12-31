import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'REVIVRE — Retrouve ta classe',
  description: 'Retrouve ta classe. Revois ton prof. Sans jamais trahir personne.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
