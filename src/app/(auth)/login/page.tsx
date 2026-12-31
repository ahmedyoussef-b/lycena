import { signIn } from '@/lib/auth';

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="rounded-xl border bg-card p-8">
        <h1 className="text-2xl font-semibold">Se connecter</h1>
        <p className="mt-2 text-sm text-muted-foreground">Retrouve ta classe en toute confiance.</p>

        <div className="mt-6 space-y-3">
          <form action={async () => { 'use server'; await signIn('google', { redirectTo: '/dashboard' }); }}>
            <button className="w-full rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted" type="submit">Continuer avec Google</button>
          </form>
          <form action={async () => { 'use server'; await signIn('github', { redirectTo: '/dashboard' }); }}>
            <button className="w-full rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted" type="submit">Continuer avec GitHub</button>
          </form>
        </div>

        <div className="my-6 border-t" />

        <form action={async (formData) => {
          'use server';
          const email = String(formData.get('email') ?? '');
          await signIn('resend', { email, redirectTo: '/dashboard' });
        }} className="space-y-3">
          <label className="block text-sm font-medium" htmlFor="email">Email (lien magique)</label>
          <input id="email" name="email" type="email" required placeholder="vous@exemple.fr" className="w-full rounded-md border px-3 py-2 text-sm" />
          <button className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" type="submit">Recevoir un lien de connexion</button>
        </form>

        <p className="mt-6 text-xs text-muted-foreground">
          En continuant, vous acceptez la charte éthique REVIVRE (consentement, respect, pas de deepfake).
        </p>
      </div>
    </main>
  );
}
