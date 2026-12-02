import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // 1. Extração da Sessão Criptográfica Segura (Zero Trust: ignora query params de email/role)
    const sessionUser = await getSessionUser(request);

    if (!sessionUser) {
      return NextResponse.json(
        { message: 'Acesso negado: Sessão não encontrada ou expirada. Efetue login novamente.' },
        { status: 401 }
      );
    }

    const pool = getDbPool();
    let tenants: any[] = [];

    if (sessionUser.role === 'CLIENTE') {
      // CLIENTE: Acessa ESTRITAMENTE o seu próprio tenant registrado na credencial
      if (!sessionUser.tenant_id) {
        return NextResponse.json(
          { message: 'Inquilino não associado ao usuário cliente.' },
          { status: 400 }
        );
      }
      const tenantRes = await pool.query(
        'SELECT id, company_name, trade_name, document_cnpj FROM public.tenants WHERE id = $1',
        [sessionUser.tenant_id]
      );
      tenants = tenantRes.rows;
    } else if (sessionUser.role === 'CONSULTOR') {
      // CONSULTOR: Acessa APENAS os clientes atribuídos a ele em consultant_clients
      const consultantTenantsRes = await pool.query(
        `SELECT t.id, t.company_name, t.trade_name, t.document_cnpj
         FROM public.tenants t
         INNER JOIN public.consultant_clients cc ON t.id = cc.tenant_id
         WHERE cc.consultant_id = $1
         ORDER BY t.trade_name ASC`,
        [sessionUser.id]
      );
      tenants = consultantTenantsRes.rows;
    } else if (sessionUser.role === 'GESTOR') {
      // GESTOR: Visão Global executiva de todas as empresas
      const allTenantsRes = await pool.query(
        `SELECT id, company_name, trade_name, document_cnpj
         FROM public.tenants
         WHERE is_active = true
         ORDER BY trade_name ASC`
      );
      tenants = allTenantsRes.rows;
    }

    return NextResponse.json({
      user: sessionUser,
      tenants,
    });
  } catch (error: any) {
    console.error('Erro ao consultar tenants autorizados da sessão:', error);
    return NextResponse.json(
      { message: 'Erro interno ao consultar empresas associadas.' },
      { status: 500 }
    );
  }
}
