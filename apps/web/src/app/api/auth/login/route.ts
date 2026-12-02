import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { verifyPassword, createSessionToken, setSessionCookie } from '@/lib/auth';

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
    const normalizedEmail = email.trim().toLowerCase();

    // 1. Verificação de Whitelist (Zero Trust: somente usuários autorizados)
    const allowedRes = await pool.query(
      'SELECT id, email, full_name, role, tenant_id FROM public.allowed_users WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    if (allowedRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Acesso negado: Este e-mail não consta na Whitelist autorizada.' },
        { status: 403 }
      );
    }

    const allowed = allowedRes.rows[0];

    // 2. Busca registro de credenciais em auth.users
    const userRes = await pool.query(
      'SELECT id, email, password_hash, first_access_completed FROM auth.users WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    if (userRes.rows.length === 0 || !userRes.rows[0].password_hash || !userRes.rows[0].first_access_completed) {
      return NextResponse.json(
        {
          success: false,
          first_access: true,
          message: 'Primeiro acesso detectado. Por favor, cadastre sua senha inicial.',
        },
        { status: 401 }
      );
    }

    const user = userRes.rows[0];

    // 3. Validação Criptográfica do Hash Bcrypt (com Salt dinâmico e 12 rounds)
    const isValid = await verifyPassword(password, user.password_hash);
    if (!isValid) {
      return NextResponse.json(
        { success: false, message: 'Senha incorreta. Verifique suas credenciais.' },
        { status: 401 }
      );
    }

    // 4. Atualiza timestamp do último login auditado
    await pool.query('UPDATE auth.users SET last_login_at = NOW() WHERE id = $1', [user.id]);

    // 5. Carrega o perfil definitivo
    const profileRes = await pool.query(
      'SELECT id, email, full_name, role, tenant_id FROM public.profiles WHERE id = $1',
      [user.id]
    );

    const userProfile = profileRes.rows[0] || allowed;

    const sessionUser = {
      id: userProfile.id,
      email: userProfile.email,
      full_name: userProfile.full_name,
      role: userProfile.role,
      tenant_id: userProfile.tenant_id,
    };

    // 6. Emite o Token de Sessão Criptográfico (JWT assinado com HMAC-SHA256)
    const token = await createSessionToken(sessionUser);

    const response = NextResponse.json({
      success: true,
      user: sessionUser,
      message: 'Autenticado com sucesso. Sessão criptográfica ativa.',
    });

    // 7. Define Cookie HttpOnly inviolável
    setSessionCookie(response, token);

    return response;
  } catch (error: any) {
    console.error('Erro na autenticação de login:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Falha ao autenticar usuário.' },
      { status: 500 }
    );
  }
}
