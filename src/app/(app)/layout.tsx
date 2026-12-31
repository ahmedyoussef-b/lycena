import Link from 'next/link';
import { auth, signOut } from '@/lib/auth';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <div className="min-h-screen">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link href="/dashboard" className="font-semibold">REVIVRE</Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/search">Rechercher</Link>
            <Link href="/dashboard">Tableau de bord</Link>
            <Link href="/settings/consents">Mes consentements</Link>
            {session?.user && (
              <form action={async () => { 'use server'; await signOut({ redirectTo: '/' }); }}>
                <button className="text-muted-foreground hover:text-foreground" type="submit">Se déconnecter</button>
              </form>
            )}
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-6 py-8">{children}</div>
    </div>
  );
}
