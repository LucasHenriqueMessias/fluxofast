import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { hashPassword, createSessionToken, setSessionCookie } from '@/lib/auth';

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
    const normalizedEmail = email.trim().toLowerCase();

    // 1. Verifica Whitelist
    const allowedRes = await pool.query(
      'SELECT id, email, full_name, role, tenant_id FROM public.allowed_users WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    if (allowedRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Acesso negado: Este e-mail não foi autorizado na Whitelist.' },
        { status: 403 }
      );
    }

    const allowed = allowedRes.rows[0];

    // 2. Gera hash criptográfico com Salt único e 12 rounds de custo (Bcrypt)
    const secureHash = await hashPassword(password);

    // 3. Atualiza ou cria em auth.users com o hash bcrypt
    const userRes = await pool.query(
      'SELECT id FROM auth.users WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    let userId: string;

    if (userRes.rows.length > 0) {
      userId = userRes.rows[0].id;
      await pool.query(
        `UPDATE auth.users
         SET password_hash = $1,
             first_access_completed = true,
             last_login_at = NOW()
         WHERE id = $2`,
        [secureHash, userId]
      );
    } else {
      userId = allowed.id;
      await pool.query(
        `INSERT INTO auth.users (id, email, password_hash, first_access_completed, last_login_at)
         VALUES ($1, $2, $3, true, NOW())`,
        [userId, allowed.email, secureHash]
      );
    }

    // 4. Carrega o perfil definitivo
    const profileRes = await pool.query(
      'SELECT id, email, full_name, role, tenant_id FROM public.profiles WHERE id = $1',
      [userId]
    );

    const userProfile = profileRes.rows[0] || allowed;

    const sessionUser = {
      id: userProfile.id,
      email: userProfile.email,
      full_name: userProfile.full_name,
      role: userProfile.role,
      tenant_id: userProfile.tenant_id,
    };

    // 5. Gera token de sessão assinado (JWT)
    const token = await createSessionToken(sessionUser);

    const response = NextResponse.json({
      success: true,
      user: sessionUser,
      message: 'Senha cadastrada com sucesso e sessão criptográfica iniciada.',
    });

    // 6. Define cookie HttpOnly imune a adulteração de URL
    setSessionCookie(response, token);

    return response;
  } catch (error: any) {
    console.error('Erro ao cadastrar senha de primeiro acesso:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Erro ao processar criação de senha.' },
      { status: 400 }
    );
  }
}
