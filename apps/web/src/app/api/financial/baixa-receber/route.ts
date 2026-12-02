import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  // 1. Verificação Criptográfica de Sessão (Zero Trust)
  const sessionUser = await getSessionUser(request);
  if (!sessionUser) {
    return NextResponse.json(
      { message: 'Acesso negado: Sessão não encontrada ou expirada.' },
      { status: 401 }
    );
  }

  // 2. Bloqueio de mutação para papéis Read-Only (CONSULTOR)
  if (sessionUser.role === 'CONSULTOR') {
    return NextResponse.json(
      { message: 'Acesso negado: Consultores possuem perfil estritamente de leitura (Read-Only) e não podem liquidar títulos.' },
      { status: 403 }
    );
  }

  const client = await getDbPool().connect();
  try {
    const body = await request.json();
    const { receivableId, tenantId, bankAccountId, receivedAmount, receiptDate } = body;

    if (!receivableId || !tenantId) {
      return NextResponse.json(
        { message: 'Parâmetros receivableId e tenantId são obrigatórios.' },
        { status: 400 }
      );
    }

    // 3. Validação de Fronteira Multi-Tenant para CLIENTE
    if (sessionUser.role === 'CLIENTE' && tenantId !== sessionUser.tenant_id) {
      return NextResponse.json(
        { message: 'Acesso negado: Você não pode realizar baixas em outra empresa.' },
        { status: 403 }
      );
    }

    await client.query('BEGIN');

    // 4. Busca o título de contas a receber com bloqueio de concorrência
    const receivableRes = await client.query(
      'SELECT * FROM public.accounts_receivable WHERE id = $1 AND tenant_id = $2 FOR UPDATE',
      [receivableId, tenantId]
    );

    if (receivableRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { message: 'Título a receber não encontrado neste tenant.' },
        { status: 404 }
      );
    }

    const receivable = receivableRes.rows[0];
    const effectiveReceived = Number(receivedAmount || receivable.expected_amount);
    const targetBankId = bankAccountId || receivable.bank_account_id;
    const effectiveDate = receiptDate || new Date().toISOString().split('T')[0];

    // 5. Insere lançamento no Fluxo de Caixa Realizado (Conciliação Atômica)
    const cashEntryRes = await client.query(
      `INSERT INTO public.cash_flow_entries (
        id, tenant_id, bank_account_id, chart_of_account_id, 
        cash_date, adjusted_date, competence_date, original_due_date,
        type, amount, is_reconciled, description, origin, receivable_id
      ) VALUES (
        gen_random_uuid(), $1, $2, $3,
        $4, $4, $5, $6,
        'ENTRADA', $7, true, $8, 'CONTAS_RECEBER', $9
      ) RETURNING id`,
      [
        tenantId,
        targetBankId,
        receivable.chart_of_account_id,
        effectiveDate,
        receivable.competence_date,
        receivable.due_date,
        effectiveReceived,
        `Recebimento: ${receivable.customer_name} - ${receivable.description || ''}`,
        receivableId,
      ]
    );

    const cashEntryId = cashEntryRes.rows[0].id;

    // 6. Atualiza o status do contas a receber para RECEBIDO
    await client.query(
      `UPDATE public.accounts_receivable
       SET status = 'RECEBIDO',
           received_amount = $1,
           receipt_date = $2,
           bank_account_id = $3,
           cash_flow_entry_id = $4,
           updated_at = NOW()
       WHERE id = $5`,
      [effectiveReceived, effectiveDate, targetBankId, cashEntryId, receivableId]
    );

    // 7. Credita o saldo da conta bancária
    if (targetBankId) {
      await client.query(
        `UPDATE public.bank_accounts
         SET current_balance = current_balance + $1,
             updated_at = NOW()
         WHERE id = $2 AND tenant_id = $3`,
        [effectiveReceived, targetBankId, tenantId]
      );
    }

    await client.query('COMMIT');

    return NextResponse.json({
      success: true,
      message: 'Recebimento liquidado e conciliação bancária gerada com sucesso!',
      cashEntryId,
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('Erro na baixa de contas a receber:', error);
    return NextResponse.json(
      { message: error.message || 'Erro ao efetuar conciliação do contas a receber.' },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
