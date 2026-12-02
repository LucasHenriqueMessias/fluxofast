import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET_STRING = process.env.JWT_SECRET || 'fluxofast-super-secure-jwt-secret-key-2026-strict-zero-trust';
const JWT_SECRET = new TextEncoder().encode(JWT_SECRET_STRING);
const SESSION_COOKIE_NAME = 'fluxofast_session';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Intercepta rotas protegidas sob /dashboard
  if (pathname.startsWith('/dashboard')) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

    if (!token) {
      const loginUrl = new URL('/', request.url);
      loginUrl.searchParams.set('error', 'unauthorized');
      return NextResponse.redirect(loginUrl);
    }

    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      const role = payload.role as string;
      const tenantId = (payload.tenant_id as string) || null;

      const url = request.nextUrl.clone();
      let tampered = false;

      // 1. Defesa contra Escalação de Privilégios via URL (role spoofing)
      if (url.searchParams.has('role') && url.searchParams.get('role') !== role) {
        url.searchParams.delete('role');
        tampered = true;
      }

      // 2. Defesa contra Violação Multi-Tenant para CLIENTE via URL
      if (role === 'CLIENTE' && tenantId) {
        if (url.searchParams.has('tenantId') && url.searchParams.get('tenantId') !== tenantId) {
          url.searchParams.set('tenantId', tenantId);
          tampered = true;
        }
      }

      // 3. Se houve tentativa de adulteração na URL, redireciona para a URL higienizada
      if (tampered) {
        return NextResponse.redirect(url);
      }

      // Injeta cabeçalhos verificados para os componentes internos
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set('x-user-id', (payload.id as string) || (payload.sub as string));
      requestHeaders.set('x-user-role', role);
      if (tenantId) requestHeaders.set('x-user-tenant-id', tenantId);

      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
    } catch (err) {
      // Token adulterado, inválido ou expirado
      const loginUrl = new URL('/', request.url);
      loginUrl.searchParams.set('error', 'session_expired');
      const response = NextResponse.redirect(loginUrl);
      response.cookies.delete(SESSION_COOKIE_NAME);
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*'],
};
