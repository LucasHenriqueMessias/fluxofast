import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email')?.trim().toLowerCase();

    if (!email) {
      return NextResponse.json(
        { message: 'Parâmetro email é obrigatório.' },
        { status: 400 }
      );
    }

    const pool = getDbPool();

    // 1. Busca o perfil do usuário
    const profileRes = await pool.query(
      'SELECT id, email, full_name, role, tenant_id FROM public.profiles WHERE LOWER(email) = $1',
      [email]
    );

    if (profileRes.rows.length === 0) {
      // Se não estiver em profiles, busca em allowed_users
      const allowedRes = await pool.query(
        'SELECT id, email, full_name, role, tenant_id FROM public.allowed_users WHERE LOWER(email) = $1',
        [email]
      );
      if (allowedRes.rows.length === 0) {
        return NextResponse.json(
          { message: 'Usuário não encontrado na Whitelist.' },
          { status: 404 }
        );
      }
      profileRes.rows.push(allowedRes.rows[0]);
    }

    const user = profileRes.rows[0];
    let tenants: any[] = [];

    if (user.role === 'CLIENTE') {
      // CLIENTE: Acessa ESTRITAMENTE o seu próprio tenant
      const tenantRes = await pool.query(
        'SELECT id, company_name, trade_name, document_cnpj FROM public.tenants WHERE id = $1',
        [user.tenant_id]
      );
      tenants = tenantRes.rows;
    } else if (user.role === 'CONSULTOR') {
      // CONSULTOR: Acessa APENAS os clientes atribuídos a ele em consultant_clients
      const consultantTenantsRes = await pool.query(
        `SELECT t.id, t.company_name, t.trade_name, t.document_cnpj
         FROM public.tenants t
         INNER JOIN public.consultant_clients cc ON t.id = cc.tenant_id
         WHERE cc.consultant_id = $1
         ORDER BY t.trade_name ASC`,
        [user.id]
      );
      tenants = consultantTenantsRes.rows;
    } else if (user.role === 'GESTOR') {
      // GESTOR: Visão Global executiva de todas as empresas
      const allTenantsRes = await pool.query(
        `SELECT id, company_name, trade_name, document_cnpj
         FROM public.tenants
         WHERE is_active = true
         ORDER BY t.trade_name ASC`
      ).catch(async () => {
        return await pool.query(
          `SELECT id, company_name, trade_name, document_cnpj
           FROM public.tenants
           WHERE is_active = true
           ORDER BY trade_name ASC`
        );
      });
      tenants = allTenantsRes.rows;
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        tenant_id: user.tenant_id,
      },
      tenants,
    });
  } catch (error: any) {
    console.error('Erro ao buscar tenants do usuário:', error);
    return NextResponse.json(
      { message: 'Erro interno ao consultar empresas associadas.' },
      { status: 500 }
    );
  }
}
