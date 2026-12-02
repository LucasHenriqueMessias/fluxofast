import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

// 1. GET: Listar Contas Bancárias da Empresa
export async function GET(request: NextRequest) {
  try {
    const sessionUser = await getSessionUser(request);
    if (!sessionUser) {
      return NextResponse.json(
        { message: 'Não autorizado: Sessão não encontrada ou expirada.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const requestedTenantId = searchParams.get('tenantId');

    const pool = getDbPool();
    let effectiveTenantId: string;

    if (sessionUser.role === 'CLIENTE') {
      effectiveTenantId = sessionUser.tenant_id!;
    } else if (sessionUser.role === 'CONSULTOR') {
      if (!requestedTenantId) {
        const firstClient = await pool.query(
          'SELECT tenant_id FROM public.consultant_clients WHERE consultant_id = $1 LIMIT 1',
          [sessionUser.id]
        );
        effectiveTenantId = firstClient.rows[0]?.tenant_id;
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
      effectiveTenantId = requestedTenantId || (
        await pool.query('SELECT id FROM public.tenants WHERE is_active = true ORDER BY trade_name ASC LIMIT 1')
      ).rows[0]?.id;
    } else {
      return NextResponse.json({ message: 'Papel não autorizado.' }, { status: 403 });
    }

    if (!effectiveTenantId) {
      return NextResponse.json({ message: 'Inquilino não identificado.' }, { status: 400 });
    }

    const result = await pool.query(
      `SELECT 
        b.id,
        b.tenant_id,
        b.bank_name,
        b.account_number,
        b.agency,
        b.initial_balance,
        b.current_balance,
        b.initial_date,
        b.is_active,
        b.created_at,
        b.updated_at,
        (SELECT COUNT(*) FROM public.accounts_payable WHERE bank_account_id = b.id) AS payable_count,
        (SELECT COUNT(*) FROM public.accounts_receivable WHERE bank_account_id = b.id) AS receivable_count,
        (SELECT COUNT(*) FROM public.cash_flow_entries WHERE bank_account_id = b.id) AS movement_count
       FROM public.bank_accounts b
       WHERE b.tenant_id = $1
       ORDER BY b.is_active DESC, b.bank_name ASC`,
      [effectiveTenantId]
    );

    // Carrega dados da empresa para exibição
    const tenantRes = await pool.query(
      'SELECT id, trade_name, company_name, document_cnpj FROM public.tenants WHERE id = $1',
      [effectiveTenantId]
    );

    return NextResponse.json({
      tenantId: effectiveTenantId,
      tenant: tenantRes.rows[0] || null,
      bankAccounts: result.rows,
      canManage: true,
    });
  } catch (error: any) {
    console.error('Erro ao listar contas bancárias:', error);
    return NextResponse.json(
      { message: 'Erro interno ao consultar contas bancárias.' },
      { status: 500 }
    );
  }
}

// 2. POST: Criar Nova Conta Bancária (Consultor, Gestor ou Cliente para sua própria empresa)
export async function POST(request: NextRequest) {
  try {
    const sessionUser = await getSessionUser(request);
    if (!sessionUser) {
      return NextResponse.json({ message: 'Não autorizado.' }, { status: 401 });
    }

    const body = await request.json();
    const { 
      tenantId, 
      bankName, 
      agency, 
      accountNumber, 
      initialBalance, 
      initialDate 
    } = body;

    if (!tenantId || !bankName?.trim()) {
      return NextResponse.json(
        { message: 'Campos obrigatórios ausentes: tenantId e bankName.' },
        { status: 400 }
      );
    }

    const pool = getDbPool();

    // Validação multi-tenant
    if (sessionUser.role === 'CLIENTE') {
      if (tenantId !== sessionUser.tenant_id) {
        return NextResponse.json(
          { message: 'Acesso negado: Você só pode cadastrar contas para a sua empresa.' },
          { status: 403 }
        );
      }
    } else if (sessionUser.role === 'CONSULTOR') {
      const check = await pool.query(
        'SELECT 1 FROM public.consultant_clients WHERE consultant_id = $1 AND tenant_id = $2',
        [sessionUser.id, tenantId]
      );
      if (check.rows.length === 0) {
        return NextResponse.json(
          { message: 'Acesso negado: Você não possui permissão de consultoria sobre esta empresa.' },
          { status: 403 }
        );
      }
    }

    const numericInitial = Number(initialBalance || 0);
    const effectiveDate = initialDate || new Date().toISOString().split('T')[0];

    const insertRes = await pool.query(
      `INSERT INTO public.bank_accounts (
        tenant_id, bank_name, agency, account_number, 
        initial_balance, current_balance, initial_date, is_active
      ) VALUES ($1, $2, $3, $4, $5, $5, $6, true)
      RETURNING id, tenant_id, bank_name, agency, account_number, initial_balance, current_balance, initial_date, is_active, created_at`,
      [
        tenantId,
        bankName.trim(),
        agency?.trim() || '',
        accountNumber?.trim() || '',
        numericInitial,
        effectiveDate
      ]
    );

    return NextResponse.json({
      success: true,
      message: `Conta bancária "${bankName.trim()}" cadastrada com sucesso!`,
      bankAccount: insertRes.rows[0],
    }, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao cadastrar conta bancária:', error);
    return NextResponse.json(
      { message: error.message || 'Erro interno ao cadastrar conta bancária.' },
      { status: 500 }
    );
  }
}

// 3. PUT: Atualizar Conta Bancária Existente
export async function PUT(request: NextRequest) {
  try {
    const sessionUser = await getSessionUser(request);
    if (!sessionUser) {
      return NextResponse.json({ message: 'Não autorizado.' }, { status: 401 });
    }

    const body = await request.json();
    const { 
      id, 
      tenantId, 
      bankName, 
      agency, 
      accountNumber, 
      initialBalance, 
      initialDate,
      isActive 
    } = body;

    if (!id || !tenantId) {
      return NextResponse.json({ message: 'id e tenantId são obrigatórios.' }, { status: 400 });
    }

    const pool = getDbPool();

    if (sessionUser.role === 'CLIENTE') {
      if (tenantId !== sessionUser.tenant_id) {
        return NextResponse.json({ message: 'Acesso negado.' }, { status: 403 });
      }
    } else if (sessionUser.role === 'CONSULTOR') {
      const check = await pool.query(
        'SELECT 1 FROM public.consultant_clients WHERE consultant_id = $1 AND tenant_id = $2',
        [sessionUser.id, tenantId]
      );
      if (check.rows.length === 0) {
        return NextResponse.json({ message: 'Acesso negado a este cliente.' }, { status: 403 });
      }
    }

    const updateRes = await pool.query(
      `UPDATE public.bank_accounts
       SET bank_name = COALESCE($1, bank_name),
           agency = COALESCE($2, agency),
           account_number = COALESCE($3, account_number),
           initial_balance = COALESCE($4, initial_balance),
           initial_date = COALESCE($5, initial_date),
           is_active = COALESCE($6, is_active),
           updated_at = NOW()
       WHERE id = $7 AND tenant_id = $8
       RETURNING id, tenant_id, bank_name, agency, account_number, initial_balance, current_balance, initial_date, is_active, updated_at`,
      [
        bankName?.trim() || null,
        agency !== undefined ? agency?.trim() : null,
        accountNumber !== undefined ? accountNumber?.trim() : null,
        initialBalance !== undefined ? Number(initialBalance) : null,
        initialDate || null,
        isActive !== undefined ? Boolean(isActive) : null,
        id,
        tenantId
      ]
    );

    if (updateRes.rows.length === 0) {
      return NextResponse.json({ message: 'Conta bancária não encontrada nesta empresa.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Conta bancária atualizada com sucesso!',
      bankAccount: updateRes.rows[0],
    });
  } catch (error: any) {
    console.error('Erro ao atualizar conta bancária:', error);
    return NextResponse.json(
      { message: error.message || 'Erro interno ao atualizar conta bancária.' },
      { status: 500 }
    );
  }
}

// 4. DELETE: Inativar ou Excluir Conta Bancária
export async function DELETE(request: NextRequest) {
  try {
    const sessionUser = await getSessionUser(request);
    if (!sessionUser) {
      return NextResponse.json({ message: 'Não autorizado.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const tenantId = searchParams.get('tenantId');

    if (!id || !tenantId) {
      return NextResponse.json({ message: 'id e tenantId são obrigatórios.' }, { status: 400 });
    }

    const pool = getDbPool();

    if (sessionUser.role === 'CLIENTE') {
      if (tenantId !== sessionUser.tenant_id) {
        return NextResponse.json({ message: 'Acesso negado.' }, { status: 403 });
      }
    } else if (sessionUser.role === 'CONSULTOR') {
      const check = await pool.query(
        'SELECT 1 FROM public.consultant_clients WHERE consultant_id = $1 AND tenant_id = $2',
        [sessionUser.id, tenantId]
      );
      if (check.rows.length === 0) {
        return NextResponse.json({ message: 'Acesso negado.' }, { status: 403 });
      }
    }

    // Verifica se possui movimentações ou títulos vinculados
    const usageCheck = await pool.query(
      `SELECT 
        (SELECT COUNT(*) FROM public.accounts_payable WHERE bank_account_id = $1) +
        (SELECT COUNT(*) FROM public.accounts_receivable WHERE bank_account_id = $1) +
        (SELECT COUNT(*) FROM public.cash_flow_entries WHERE bank_account_id = $1) AS total_usage`,
      [id]
    );

    const totalUsage = Number(usageCheck.rows[0]?.total_usage || 0);

    if (totalUsage > 0) {
      // Inativa com segurança para preservar histórico contábil
      await pool.query(
        'UPDATE public.bank_accounts SET is_active = false, updated_at = NOW() WHERE id = $1 AND tenant_id = $2',
        [id, tenantId]
      );
      return NextResponse.json({
        success: true,
        message: `Esta conta bancária possui ${totalUsage} registro(s) vinculado(s). Foi inativada com segurança para preservar a integridade histórica.`,
        softDeleted: true,
      });
    } else {
      // Exclui fisicamente
      await pool.query(
        'DELETE FROM public.bank_accounts WHERE id = $1 AND tenant_id = $2',
        [id, tenantId]
      );
      return NextResponse.json({
        success: true,
        message: 'Conta bancária excluída com sucesso!',
        softDeleted: false,
      });
    }
  } catch (error: any) {
    console.error('Erro ao excluir conta bancária:', error);
    return NextResponse.json(
      { message: error.message || 'Erro interno ao processar exclusão.' },
      { status: 500 }
    );
  }
}
