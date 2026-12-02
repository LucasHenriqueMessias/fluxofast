import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const sessionUser = await getSessionUser(request);
    if (!sessionUser) {
      return NextResponse.json({ message: 'Não autorizado: Sessão não encontrada.' }, { status: 401 });
    }

    // Consultor é Read-Only
    if (sessionUser.role === 'CONSULTOR') {
      return NextResponse.json(
        { message: 'Acesso negado: Consultores possuem perfil de auditoria e leitura em contas a receber.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { 
      tenantId, 
      customerName, 
      documentNumber, 
      description, 
      expectedAmount, 
      dueDate, 
      competenceDate, 
      chartOfAccountId, 
      bankAccountId 
    } = body;

    if (!tenantId || !customerName || !expectedAmount || !dueDate) {
      return NextResponse.json(
        { message: 'Campos obrigatórios ausentes: tenantId, customerName, expectedAmount, dueDate.' },
        { status: 400 }
      );
    }

    if (sessionUser.role === 'CLIENTE' && tenantId !== sessionUser.tenant_id) {
      return NextResponse.json(
        { message: 'Acesso negado: Você não pode criar títulos para outra empresa.' },
        { status: 403 }
      );
    }

    const pool = getDbPool();

    const insertRes = await pool.query(
      `INSERT INTO public.accounts_receivable (
        tenant_id, customer_name, document_number, description, expected_amount,
        due_date, competence_date, chart_of_account_id, bank_account_id, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'PENDENTE')
      RETURNING id, customer_name, expected_amount, due_date, status, created_at`,
      [
        tenantId,
        customerName.trim(),
        documentNumber?.trim() || '',
        description?.trim() || '',
        Number(expectedAmount),
        dueDate,
        competenceDate || dueDate,
        chartOfAccountId || null,
        bankAccountId || null
      ]
    );

    return NextResponse.json({
      success: true,
      message: 'Novo título a receber cadastrado com sucesso!',
      receivable: insertRes.rows[0],
    }, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao cadastrar novo contas a receber:', error);
    return NextResponse.json(
      { message: error.message || 'Erro interno ao cadastrar título a receber.' },
      { status: 500 }
    );
  }
}
