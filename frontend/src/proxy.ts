import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export const PUBLIC_PAGE_ROUTES = [
  '/',
  '/marketplace',
  '/consultations',
  '/consultations/nutritionists',
  '/consultations/schedule',
  '/blog',
  '/community',
  '/services',
  '/subscription',
  '/faq',
  '/about',
  '/privacypolicy',
  '/terms',
  '/tos',
  '/support',
  '/contact',
  '/login',
  '/register',
  '/register/nutritionist',
  '/register/pending',
] as const;

export function isPublicPageRoute(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (
    normalized === '/' ||
    normalized === '/marketplace' ||
    normalized.startsWith('/marketplace/') ||
    normalized === '/consultations' ||
    normalized === '/consultations/nutritionists' ||
    normalized.startsWith('/consultations/nutritionists/') ||
    normalized === '/consultations/schedule' ||
    normalized === '/blog' ||
    normalized.startsWith('/blog/') ||
    normalized === '/community' ||
    normalized === '/services' ||
    normalized.startsWith('/services/') ||
    normalized === '/subscription' ||
    normalized === '/faq' ||
    normalized === '/about' ||
    normalized === '/privacypolicy' ||
    normalized === '/terms' ||
    normalized === '/tos' ||
    normalized === '/support' ||
    normalized === '/contact' ||
    normalized === '/login' ||
    normalized === '/register' ||
    normalized.startsWith('/register/')
  ) {
    return true;
  }
  return false;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Extract auth data from cookies
  const token = request.cookies.get('access_token')?.value;
  const role = request.cookies.get('user_role')?.value;

  // 2. Allow unauthenticated access to register route
  if (pathname === '/register') {
    if (token && role) {
      const redirectPath =
        role === 'high_admin' ? '/admin' : role === 'nutritionist' ? '/nutritionist' : '/client';
      return NextResponse.redirect(new URL(redirectPath, request.url));
    }
    return NextResponse.next();
  }

  // 2.5 Public browsing routes (marketplace, plan detail, services, subscription pricing, nutritionist listings, etc.)
  if (isPublicPageRoute(pathname)) {
    return NextResponse.next();
  }

  // 3. Block unauthenticated access to protected routes
  if (!token || !role) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 4. Admin routes
  if (pathname.startsWith('/admin')) {
    if (role !== 'high_admin') {
      const redirectPath =
        role === 'nutritionist' ? '/nutritionist' : '/client';
      return NextResponse.redirect(new URL(redirectPath, request.url));
    }
  }

  // 5. Nutritionist routes
  if (pathname.startsWith('/nutritionist')) {
    if (role === 'client') {
      return NextResponse.redirect(new URL('/client', request.url));
    }
  }

  // 6. Client & payment routes
  if (pathname.startsWith('/client') || pathname.startsWith('/payment')) {
    if (role === 'nutritionist') {
      return NextResponse.redirect(new URL('/nutritionist', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/register',
    '/admin/:path*',
    '/client/:path*',
    '/nutritionist/:path*',
    '/payment/:path*',
  ],
};
