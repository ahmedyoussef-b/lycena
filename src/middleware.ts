import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';

const PROTECTED_PREFIXES = ['/dashboard', '/classes', '/schools', '/admin', '/settings', '/search', '/global'];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (!isProtected) return NextResponse.next();

  if (!req.auth?.user) {
    const url = new URL('/login', req.nextUrl);
    url.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(url);
  }

  // Admin général routes (UI guard; API must also enforce server-side).
  if (pathname.startsWith('/admin') && !(req.auth.user as any).isPlatformAdmin) {
    // Allow /admin/role-requests? No: only general admin in MVP. Adjust as needed.
    // For now, let server pages enforce fine-grained role checks.
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!api/auth|_next/static|_next/image|favicon.ico|images).*)'],
};
