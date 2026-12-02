import { NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { clearSessionCookie } from '@/lib/auth';

export async function POST() {
  try {
    const pool = getDbPool();
    await pool.query(
      'UPDATE auth.users SET password_hash = NULL, first_access_completed = false;'
    );

    const response = NextResponse.json({
      success: true,
      message: 'Todas as senhas foram resetadas. O sistema solicitará nova senha no primeiro acesso com Bcrypt (12 rounds).',
    });

    clearSessionCookie(response);
    return response;
  } catch (error: any) {
    console.error('Erro ao resetar senhas de teste:', error);
    return NextResponse.json(
      { success: false, message: 'Falha ao resetar senhas de teste.' },
      { status: 500 }
    );
  }
}
