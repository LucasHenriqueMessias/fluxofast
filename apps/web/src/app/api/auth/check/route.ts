import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { allowed: false, message: 'Por favor, informe um endereço de e-mail corporativo válido.' },
        { status: 400 }
      );
    }

    const pool = getDbPool();
    const result = await pool.query(
      'SELECT public.check_user_auth_status($1) AS status',
      [email.trim().toLowerCase()]
    );

    const status = result.rows[0]?.status;

    if (!status || !status.allowed) {
      return NextResponse.json(
        {
          allowed: false,
          message: status?.message || 'Acesso negado: Este e-mail não foi autorizado na Whitelist pelo administrador.',
        },
        { status: 403 }
      );
    }

    return NextResponse.json(status);
  } catch (error: any) {
    console.error('Erro na verificação de autenticação:', error);
    return NextResponse.json(
      { allowed: false, message: 'Erro interno ao consultar credenciais de acesso no banco de dados.' },
      { status: 500 }
    );
  }
}
