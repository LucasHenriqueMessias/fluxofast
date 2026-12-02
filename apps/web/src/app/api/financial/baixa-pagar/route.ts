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
    const { payableId, tenantId, bankAccountId, paidAmount, paymentDate } = body;

    if (!payableId || !tenantId) {
      return NextResponse.json(
        { message: 'Parâmetros payableId e tenantId são obrigatórios.' },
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

    // 4. Busca o título de contas a pagar com bloqueio de concorrência
    const payableRes = await client.query(
      'SELECT * FROM public.accounts_payable WHERE id = $1 AND tenant_id = $2 FOR UPDATE',
      [payableId, tenantId]
    );

    if (payableRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { message: 'Título a pagar não encontrado neste tenant.' },
        { status: 404 }
      );
    }

    const payable = payableRes.rows[0];
    const effectivePaid = Number(paidAmount || payable.original_amount);
    const targetBankId = bankAccountId || payable.bank_account_id;
    const effectiveDate = paymentDate || new Date().toISOString().split('T')[0];

    // 5. Insere lançamento no Fluxo de Caixa Realizado (Conciliação Atômica)
    const cashEntryRes = await client.query(
      `INSERT INTO public.cash_flow_entries (
        id, tenant_id, bank_account_id, chart_of_account_id, 
        cash_date, adjusted_date, competence_date, original_due_date,
        type, amount, is_reconciled, description, origin, payable_id
      ) VALUES (
        gen_random_uuid(), $1, $2, $3,
        $4, $4, $5, $6,
        'SAIDA', $7, true, $8, 'CONTAS_PAGAR', $9
      ) RETURNING id`,
      [
        tenantId,
        targetBankId,
        payable.chart_of_account_id,
        effectiveDate,
        payable.competence_date,
        payable.due_date,
        effectivePaid,
        `Pagamento: ${payable.supplier_name} - ${payable.description || ''}`,
        payableId,
      ]
    );

    const cashEntryId = cashEntryRes.rows[0].id;

    // 6. Atualiza o status do contas a pagar para PAGO
    await client.query(
      `UPDATE public.accounts_payable
       SET status = 'PAGO',
           paid_amount = $1,
           payment_date = $2,
           bank_account_id = $3,
           cash_flow_entry_id = $4,
           updated_at = NOW()
       WHERE id = $5`,
      [effectivePaid, effectiveDate, targetBankId, cashEntryId, payableId]
    );

    // 7. Debita o saldo da conta bancária
    if (targetBankId) {
      await client.query(
        `UPDATE public.bank_accounts
         SET current_balance = current_balance - $1,
             updated_at = NOW()
         WHERE id = $2 AND tenant_id = $3`,
        [effectivePaid, targetBankId, tenantId]
      );
    }

    await client.query('COMMIT');

    return NextResponse.json({
      success: true,
      message: 'Título liquidado e conciliação bancária gerada com sucesso!',
      cashEntryId,
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('Erro na baixa de contas a pagar:', error);
    return NextResponse.json(
      { message: error.message || 'Erro ao efetuar conciliação do contas a pagar.' },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
