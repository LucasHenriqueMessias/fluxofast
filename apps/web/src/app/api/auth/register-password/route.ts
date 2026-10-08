import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, confirmPassword } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'E-mail e senha são obrigatórios.' },
        { status: 400 }
      );
    }

    if (confirmPassword && password !== confirmPassword) {
      return NextResponse.json(
        { success: false, message: 'As senhas informadas não coincidem.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, message: 'A senha deve conter no mínimo 6 caracteres.' },
        { status: 400 }
      );
    }

    const pool = getDbPool();
    const result = await pool.query(
      'SELECT public.set_first_access_password($1, $2) AS result',
      [email.trim().toLowerCase(), password]
    );

    const data = result.rows[0]?.result;

    if (!data || !data.success) {
      return NextResponse.json(
        { success: false, message: 'Falha ao registrar senha no banco de dados.' },
        { status: 400 }
      );
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Erro ao cadastrar senha de primeiro acesso:', error);
    const message = error.message || 'Erro ao processar criação de senha.';
    return NextResponse.json(
      { success: false, message },
      { status: 400 }
    );
  }
}
