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

  const client = await getDbPool().connect();
  try {
    const body = await request.json();
    const { 
      tenantId, 
      fromBankAccountId, 
      toBankAccountId, 
      amount, 
      transferDate, 
      description 
    } = body;

    if (!tenantId || !fromBankAccountId || !toBankAccountId || !amount) {
      return NextResponse.json(
        { message: 'Campos obrigatórios ausentes: tenantId, fromBankAccountId, toBankAccountId e amount.' },
        { status: 400 }
      );
    }

    if (fromBankAccountId === toBankAccountId) {
      return NextResponse.json(
        { message: 'A conta de origem e a conta de destino não podem ser as mesmas.' },
        { status: 400 }
      );
    }

    const transferAmount = Number(amount);
    if (isNaN(transferAmount) || transferAmount <= 0) {
      return NextResponse.json(
        { message: 'O valor da transferência deve ser um número positivo maior que zero.' },
        { status: 400 }
      );
    }

    // 2. Validação Multi-Tenant por Perfil
    if (sessionUser.role === 'CLIENTE') {
      if (tenantId !== sessionUser.tenant_id) {
        return NextResponse.json(
          { message: 'Acesso negado: Você só pode realizar transferências na sua própria empresa.' },
          { status: 403 }
        );
      }
    } else if (sessionUser.role === 'CONSULTOR') {
      const check = await client.query(
        'SELECT 1 FROM public.consultant_clients WHERE consultant_id = $1 AND tenant_id = $2',
        [sessionUser.id, tenantId]
      );
      if (check.rows.length === 0) {
        return NextResponse.json(
          { message: 'Acesso negado: Esta empresa não está atribuída à sua consultoria.' },
          { status: 403 }
        );
      }
    }

    await client.query('BEGIN');

    // 3. Bloqueio e Validação das Contas Bancárias (ACID com FOR UPDATE)
    const fromBankRes = await client.query(
      'SELECT id, bank_name, current_balance FROM public.bank_accounts WHERE id = $1 AND tenant_id = $2 FOR UPDATE',
      [fromBankAccountId, tenantId]
    );

    const toBankRes = await client.query(
      'SELECT id, bank_name, current_balance FROM public.bank_accounts WHERE id = $1 AND tenant_id = $2 FOR UPDATE',
      [toBankAccountId, tenantId]
    );

    if (fromBankRes.rows.length === 0 || toBankRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { message: 'Uma ou ambas as contas bancárias não foram encontradas nesta empresa.' },
        { status: 404 }
      );
    }

    const fromBank = fromBankRes.rows[0];
    const toBank = toBankRes.rows[0];
    const effectiveDate = transferDate || new Date().toISOString().split('T')[0];

    // 4. Identificar as Categorias Padrões de Transferência no Plano de Contas
    const catSaidaRes = await client.query(
      `SELECT id FROM public.chart_of_accounts 
       WHERE tenant_id = $1 AND (name ILIKE '%Transferencia entre contas (saída)%' OR code = 'DESP-44')
       LIMIT 1`,
      [tenantId]
    );

    const catEntradaRes = await client.query(
      `SELECT id FROM public.chart_of_accounts 
       WHERE tenant_id = $1 AND (name ILIKE '%Transferencia entre contas (entrada)%' OR code = 'REC-05')
       LIMIT 1`,
      [tenantId]
    );

    const catSaidaId = catSaidaRes.rows[0]?.id || null;
    const catEntradaId = catEntradaRes.rows[0]?.id || null;

    const baseNote = description?.trim() ? `Ref: ${description.trim()}` : 'Transferência entre contas';
    const txId = `tx_${Date.now()}`;

    // 5. Debitar Conta de Origem
    await client.query(
      `UPDATE public.bank_accounts
       SET current_balance = current_balance - $1,
           updated_at = NOW()
       WHERE id = $2 AND tenant_id = $3`,
      [transferAmount, fromBankAccountId, tenantId]
    );

    // 6. Creditar Conta de Destino
    await client.query(
      `UPDATE public.bank_accounts
       SET current_balance = current_balance + $1,
           updated_at = NOW()
       WHERE id = $2 AND tenant_id = $3`,
      [transferAmount, toBankAccountId, tenantId]
    );

    // 7. Inserir Lançamento de Saída no Fluxo de Caixa (Extrato Origem)
    const saidaRes = await client.query(
      `INSERT INTO public.cash_flow_entries (
        id, tenant_id, bank_account_id, chart_of_account_id,
        cash_date, adjusted_date, competence_date,
        type, amount, is_reconciled, description, origin, notes
      ) VALUES (
        gen_random_uuid(), $1, $2, $3,
        $4, $4, $4,
        'SAIDA', $5, true, $6, 'TRANSFERENCIA', $7
      ) RETURNING id`,
      [
        tenantId,
        fromBankAccountId,
        catSaidaId,
        effectiveDate,
        transferAmount,
        `Transferência: Saída para ${toBank.bank_name}`,
        `${baseNote} [TX: ${txId}]`,
      ]
    );

    // 8. Inserir Lançamento de Entrada no Fluxo de Caixa (Extrato Destino)
    const entradaRes = await client.query(
      `INSERT INTO public.cash_flow_entries (
        id, tenant_id, bank_account_id, chart_of_account_id,
        cash_date, adjusted_date, competence_date,
        type, amount, is_reconciled, description, origin, notes
      ) VALUES (
        gen_random_uuid(), $1, $2, $3,
        $4, $4, $4,
        'ENTRADA', $5, true, $6, 'TRANSFERENCIA', $7
      ) RETURNING id`,
      [
        tenantId,
        toBankAccountId,
        catEntradaId,
        effectiveDate,
        transferAmount,
        `Transferência: Entrada de ${fromBank.bank_name}`,
        `${baseNote} [TX: ${txId}]`,
      ]
    );

    await client.query('COMMIT');

    return NextResponse.json({
      success: true,
      message: `Transferência de R$ ${transferAmount.toFixed(2)} de "${fromBank.bank_name}" para "${toBank.bank_name}" realizada com sucesso!`,
      details: {
        amount: transferAmount,
        fromBank: fromBank.bank_name,
        toBank: toBank.bank_name,
        transferDate: effectiveDate,
        outflowEntryId: saidaRes.rows[0].id,
        inflowEntryId: entradaRes.rows[0].id,
      }
    }, { status: 201 });
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error('Erro ao efetuar transferência entre contas:', error);
    return NextResponse.json(
      { message: error.message || 'Erro interno ao processar transferência entre contas.' },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
