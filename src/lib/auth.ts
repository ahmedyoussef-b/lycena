import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import GitHub from 'next-auth/providers/github';
import Resend from 'next-auth/providers/resend';
import Credentials from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/lib/db';

const enableTestAuth = process.env.ENABLE_TEST_AUTH === 'true';

// D-15: Google + GitHub. D-16: magic link via Resend.
export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  adapter: PrismaAdapter(prisma),
  // Credentials provider requires JWT sessions; use JWT only for test/CI.
  session: { strategy: enableTestAuth ? 'jwt' : 'database' },
  pages: {
    signIn: '/login',
    verifyRequest: '/verify',
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: false,
    }),
    GitHub({
      clientId: process.env.AUTH_GITHUB_ID,
      clientSecret: process.env.AUTH_GITHUB_SECRET,
      allowDangerousEmailAccountLinking: false,
    }),
    Resend({
      apiKey: process.env.RESEND_API_KEY,
      from: process.env.EMAIL_FROM ?? 'REVIVRE <noreply@lycena.app>',
    }),
    ...(enableTestAuth
      ? [
          Credentials({
            id: 'test-credentials',
            name: 'Test Login',
            credentials: { email: { label: 'Email', type: 'email' } },
            async authorize(credentials) {
              const email = typeof credentials?.email === 'string' ? credentials.email : null;
              if (!email) return null;
              const user = await prisma.user.findUnique({ where: { email } });
              if (!user) return null;
              return { id: user.id, email: user.email, name: user.name, isPlatformAdmin: (user as any).isPlatformAdmin ?? false } as any;
            },
          }),
        ]
      : []),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as any).id;
        token.isPlatformAdmin = Boolean((user as any).isPlatformAdmin);
      }
      return token;
    },
    async session({ session, user, token }) {
      if (session.user) {
        const id = (user as any)?.id ?? (token as any)?.id;
        const isPlatformAdmin = (user as any)?.isPlatformAdmin ?? (token as any)?.isPlatformAdmin;
        if (id) session.user.id = id as string;
        session.user.isPlatformAdmin = Boolean(isPlatformAdmin);
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      // TODO: audit log LOGIN (use service role / bypass RLS)
      console.info('[auth] signIn', { userId: user.id });
    },
  },
});
