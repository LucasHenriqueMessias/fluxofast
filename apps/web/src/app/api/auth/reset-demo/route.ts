import { NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';

export async function POST() {
  try {
    const pool = getDbPool();
    await pool.query(
      'UPDATE auth.users SET password_hash = NULL, first_access_completed = false;'
    );

    return NextResponse.json({
      success: true,
      message: 'Todas as senhas foram resetadas. Todos os usuários agora solicitarão senha no primeiro acesso.',
    });
  } catch (error: any) {
    console.error('Erro ao resetar senhas de teste:', error);
    return NextResponse.json(
      { success: false, message: 'Falha ao resetar senhas de teste.' },
      { status: 500 }
    );
  }
}
