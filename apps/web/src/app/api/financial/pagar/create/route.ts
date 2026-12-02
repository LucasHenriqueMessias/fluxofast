import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const sessionUser = await getSessionUser(request);
    if (!sessionUser) {
      return NextResponse.json({ message: 'Não autorizado: Sessão não encontrada.' }, { status: 401 });
    }

    // Consultor é Read-Only para movimentações operacionais (apenas Cliente e Gestor criam títulos)
    if (sessionUser.role === 'CONSULTOR') {
      return NextResponse.json(
        { message: 'Acesso negado: Consultores possuem perfil de auditoria e leitura em contas a pagar.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { 
      tenantId, 
      supplierName, 
      description, 
      originalAmount, 
      dueDate, 
      competenceDate, 
      chartOfAccountId, 
      bankAccountId 
    } = body;

    if (!tenantId || !supplierName || !originalAmount || !dueDate) {
      return NextResponse.json(
        { message: 'Campos obrigatórios ausentes: tenantId, supplierName, originalAmount, dueDate.' },
        { status: 400 }
      );
    }

    // Validação multi-tenant para cliente
    if (sessionUser.role === 'CLIENTE' && tenantId !== sessionUser.tenant_id) {
      return NextResponse.json(
        { message: 'Acesso negado: Você não pode criar títulos para outra empresa.' },
        { status: 403 }
      );
    }

    const pool = getDbPool();

    const insertRes = await pool.query(
      `INSERT INTO public.accounts_payable (
        tenant_id, supplier_name, description, original_amount,
        due_date, competence_date, chart_of_account_id, bank_account_id, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'PENDENTE')
      RETURNING id, supplier_name, original_amount, due_date, status, created_at`,
      [
        tenantId,
        supplierName.trim(),
        description?.trim() || '',
        Number(originalAmount),
        dueDate,
        competenceDate || dueDate,
        chartOfAccountId || null,
        bankAccountId || null
      ]
    );

    return NextResponse.json({
      success: true,
      message: 'Novo título a pagar cadastrado com sucesso!',
      payable: insertRes.rows[0],
    }, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao cadastrar novo contas a pagar:', error);
    return NextResponse.json(
      { message: error.message || 'Erro interno ao cadastrar título a pagar.' },
      { status: 500 }
    );
  }
}
