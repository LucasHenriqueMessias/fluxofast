import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Por favor, informe seu e-mail e senha cadastrados.' },
        { status: 400 }
      );
    }

    const pool = getDbPool();
    const result = await pool.query(
      'SELECT public.authenticate_user($1, $2) AS result',
      [email.trim().toLowerCase(), password]
    );

    const data = result.rows[0]?.result;

    if (!data || !data.success) {
      return NextResponse.json(
        { success: false, message: 'Credenciais inválidas. Verifique seu e-mail e senha.' },
        { status: 401 }
      );
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Erro na autenticação de login:', error);
    const message = error.message?.includes('Senha incorreta')
      ? 'Senha incorreta. Verifique suas credenciais.'
      : error.message?.includes('Primeiro acesso')
      ? 'Primeiro acesso detectado. Por favor, cadastre sua senha inicial.'
      : error.message || 'Falha ao autenticar usuário.';

    return NextResponse.json(
      { success: false, message },
      { status: 401 }
    );
  }
}
