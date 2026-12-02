import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@fluxofast/types';

// Cost rounds padrão da indústria (OWASP) para proteção contra GPU cracking
export const BCRYPT_SALT_ROUNDS = 12;

// Segredo criptográfico de assinatura HMAC-SHA256
const JWT_SECRET_STRING = process.env.JWT_SECRET || 'fluxofast-super-secure-jwt-secret-key-2026-strict-zero-trust';
const JWT_SECRET = new TextEncoder().encode(JWT_SECRET_STRING);

export const SESSION_COOKIE_NAME = 'fluxofast_session';

export interface SessionUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  tenant_id: string | null;
}

/**
 * Gera um hash seguro com salt criptográfico único e 12 cost rounds.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(BCRYPT_SALT_ROUNDS);
  return await bcrypt.hash(password, salt);
}

/**
 * Valida a senha contra o hash bcrypt salvo no banco.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!password || !hash) return false;
  return await bcrypt.compare(password, hash);
}

/**
 * Cria um token JWT assinado criptograficamente com HMAC-SHA256.
 */
export async function createSessionToken(user: SessionUser): Promise<string> {
  return await new SignJWT({
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    tenant_id: user.tenant_id,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);
}

/**
 * Decodifica e verifica a assinatura do token JWT.
 * Retorna null se o token for inválido, expirado ou adulterado.
 */
export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return {
      id: (payload.id as string) || (payload.sub as string),
      email: payload.email as string,
      full_name: payload.full_name as string,
      role: payload.role as UserRole,
      tenant_id: (payload.tenant_id as string) || null,
    };
  } catch (err) {
    return null;
  }
}

/**
 * Extrai e valida a sessão a partir dos cookies da requisição.
 */
export async function getSessionUser(request: NextRequest): Promise<SessionUser | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return await verifySessionToken(token);
}

// Em ambientes de produção com HTTPS ativa, cookies devem ter a flag secure
const isSecureCookie = process.env.ENABLE_SECURE_COOKIE === 'true' || Boolean(process.env.VERCEL);

/**
 * Define o Cookie de Sessão HttpOnly seguro na resposta.
 */
export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 dias
  });
}

/**
 * Remove o Cookie de Sessão no Logout.
 */
export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
