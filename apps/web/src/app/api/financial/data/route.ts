import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // 1. Verificação Criptográfica de Sessão (Zero Trust)
    const sessionUser = await getSessionUser(request);

    if (!sessionUser) {
      return NextResponse.json(
        { message: 'Acesso negado: Sessão não encontrada ou expirada. Efetue login novamente.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const requestedTenantId = searchParams.get('tenantId');

    const pool = getDbPool();
    let effectiveTenantId: string;

    // 2. Validação Rigorosa de Autorização por Papel (RBAC)
    if (sessionUser.role === 'CLIENTE') {
      // CLIENTE: É terminantemente proibido acessar qualquer tenant que não seja o seu
      if (requestedTenantId && requestedTenantId !== sessionUser.tenant_id) {
        return NextResponse.json(
          { message: 'Acesso negado: Tentativa de violação de fronteira multi-tenant. Você não pode visualizar dados de outra empresa.' },
          { status: 403 }
        );
      }
      effectiveTenantId = sessionUser.tenant_id!;
    } else if (sessionUser.role === 'CONSULTOR') {
      // CONSULTOR: Pode acessar apenas os clientes expressamente atribuídos a ele
      if (!requestedTenantId) {
        // Busca o primeiro cliente atribuído caso não especificado
        const firstClient = await pool.query(
          'SELECT tenant_id FROM public.consultant_clients WHERE consultant_id = $1 LIMIT 1',
          [sessionUser.id]
        );
        if (firstClient.rows.length === 0) {
          return NextResponse.json(
            { message: 'Nenhuma empresa cliente atribuída à sua consultoria.' },
            { status: 403 }
          );
        }
        effectiveTenantId = firstClient.rows[0].tenant_id;
      } else {
        const checkAssigned = await pool.query(
          'SELECT 1 FROM public.consultant_clients WHERE consultant_id = $1 AND tenant_id = $2',
          [sessionUser.id, requestedTenantId]
        );
        if (checkAssigned.rows.length === 0) {
          return NextResponse.json(
            { message: 'Acesso negado: Esta empresa não está atribuída à sua consultoria.' },
            { status: 403 }
          );
        }
        effectiveTenantId = requestedTenantId;
      }
    } else if (sessionUser.role === 'GESTOR') {
      // GESTOR: Acesso executivo de leitura
      if (!requestedTenantId) {
        const firstTenant = await pool.query(
          'SELECT id FROM public.tenants WHERE is_active = true ORDER BY trade_name ASC LIMIT 1'
        );
        effectiveTenantId = firstTenant.rows[0]?.id;
      } else {
        effectiveTenantId = requestedTenantId;
      }
    } else {
      return NextResponse.json(
        { message: 'Papel de usuário não reconhecido.' },
        { status: 403 }
      );
    }

    if (!effectiveTenantId) {
      return NextResponse.json(
        { message: 'Inquilino não identificado.' },
        { status: 400 }
      );
    }

    // 3. Busca informações do Tenant autorizado
    const tenantRes = await pool.query(
      'SELECT id, company_name, trade_name, document_cnpj FROM public.tenants WHERE id = $1',
      [effectiveTenantId]
    );

    if (tenantRes.rows.length === 0) {
      return NextResponse.json(
        { message: 'Empresa não encontrada no banco de dados.' },
        { status: 404 }
      );
    }

    const tenant = tenantRes.rows[0];

    // 4. Busca Contas Bancárias vinculadas ESTRITAMENTE a este tenant
    const banksRes = await pool.query(
      `SELECT id, bank_name, agency, account_number, current_balance, initial_balance, is_active
       FROM public.bank_accounts
       WHERE tenant_id = $1 AND is_active = true
       ORDER BY bank_name ASC`,
      [effectiveTenantId]
    );

    // 5. Busca Contas a Pagar deste tenant
    const payablesRes = await pool.query(
      `SELECT 
         p.id,
         p.supplier_name,
         p.description,
         p.original_amount,
         p.paid_amount,
         TO_CHAR(p.due_date, 'YYYY-MM-DD') AS due_date,
         TO_CHAR(p.competence_date, 'YYYY-MM-DD') AS competence_date,
         p.status,
         b.bank_name,
         c.name AS category_name
       FROM public.accounts_payable p
       LEFT JOIN public.bank_accounts b ON p.bank_account_id = b.id
       LEFT JOIN public.chart_of_accounts c ON p.chart_of_account_id = c.id
       WHERE p.tenant_id = $1
       ORDER BY p.due_date ASC`,
      [effectiveTenantId]
    );

    // 6. Busca Contas a Receber deste tenant
    const receivablesRes = await pool.query(
      `SELECT 
         r.id,
         r.customer_name,
         r.document_number,
         r.description,
         r.expected_amount,
         r.received_amount,
         TO_CHAR(r.due_date, 'YYYY-MM-DD') AS due_date,
         TO_CHAR(r.competence_date, 'YYYY-MM-DD') AS competence_date,
         r.status,
         b.bank_name,
         c.name AS category_name
       FROM public.accounts_receivable r
       LEFT JOIN public.bank_accounts b ON r.bank_account_id = b.id
       LEFT JOIN public.chart_of_accounts c ON r.chart_of_account_id = c.id
       WHERE r.tenant_id = $1
       ORDER BY r.due_date ASC`,
      [effectiveTenantId]
    );

    // 7. Busca Lançamentos de Fluxo de Caixa Realizado deste tenant
    const cashFlowRes = await pool.query(
      `SELECT 
         cf.id,
         TO_CHAR(cf.cash_date, 'YYYY-MM-DD') AS cash_date,
         cf.type,
         cf.amount,
         cf.description,
         cf.origin,
         cf.is_reconciled,
         b.bank_name,
         c.name AS category_name
       FROM public.cash_flow_entries cf
       LEFT JOIN public.bank_accounts b ON cf.bank_account_id = b.id
       LEFT JOIN public.chart_of_accounts c ON cf.chart_of_account_id = c.id
       WHERE cf.tenant_id = $1
       ORDER BY cf.cash_date DESC`,
      [effectiveTenantId]
    );

    const bankAccounts = banksRes.rows;
    const payables = payablesRes.rows;
    const receivables = receivablesRes.rows;
    const cashFlowEntries = cashFlowRes.rows;

    const totalBankBalance = bankAccounts.reduce((acc, b) => acc + Number(b.current_balance || 0), 0);
    const totalPayablePending = payables
      .filter((p) => p.status === 'PENDENTE' || p.status === 'VENCIDO')
      .reduce((acc, p) => acc + Number(p.original_amount || 0), 0);
    const totalReceivablePending = receivables
      .filter((r) => r.status === 'PENDENTE' || r.status === 'VENCIDO')
      .reduce((acc, r) => acc + Number(r.expected_amount || 0), 0);
    const totalInflow = cashFlowEntries
      .filter((cf) => cf.type === 'ENTRADA')
      .reduce((acc, cf) => acc + Number(cf.amount || 0), 0);
    const totalOutflow = cashFlowEntries
      .filter((cf) => cf.type === 'SAIDA')
      .reduce((acc, cf) => acc + Number(cf.amount || 0), 0);

    return NextResponse.json({
      tenant,
      bankAccounts,
      payables,
      receivables,
      cashFlowEntries,
      metrics: {
        totalBankBalance,
        totalPayablePending,
        totalReceivablePending,
        totalInflow,
        totalOutflow,
        netCashFlow: totalInflow - totalOutflow,
      },
    });
  } catch (error: any) {
    console.error('Erro ao buscar dados financeiros do tenant:', error);
    return NextResponse.json(
      { message: 'Erro interno ao consultar dados financeiros do banco de dados.' },
      { status: 500 }
    );
  }
}
