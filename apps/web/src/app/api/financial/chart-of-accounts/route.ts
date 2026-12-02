import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

// 1. GET: Listar Plano de Contas da Empresa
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
      // Cliente acessa estritamente seu plano de contas
      effectiveTenantId = sessionUser.tenant_id!;
    } else if (sessionUser.role === 'CONSULTOR') {
      // Consultor acessa plano de contas dos seus clientes atribuídos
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
        id, 
        tenant_id, 
        code, 
        name, 
        flow_type, 
        dre_group, 
        classification, 
        is_fixed_cost, 
        is_active,
        created_at,
        updated_at
       FROM public.chart_of_accounts
       WHERE tenant_id = $1
       ORDER BY flow_type DESC, code ASC`,
      [effectiveTenantId]
    );

    return NextResponse.json({
      tenantId: effectiveTenantId,
      categories: result.rows,
      canEdit: sessionUser.role === 'CONSULTOR' || sessionUser.role === 'GESTOR',
    });
  } catch (error: any) {
    console.error('Erro ao listar plano de contas:', error);
    return NextResponse.json(
      { message: 'Erro interno ao consultar categorias do plano de contas.' },
      { status: 500 }
    );
  }
}

// 2. POST: Criar Nova Categoria no Plano de Contas (EXCLUSIVO CONSULTOR/GESTOR)
export async function POST(request: NextRequest) {
  try {
    const sessionUser = await getSessionUser(request);
    if (!sessionUser) {
      return NextResponse.json(
        { message: 'Não autorizado: Sessão não encontrada ou expirada.' },
        { status: 401 }
      );
    }

    // REGRA DE NEGÓCIO MANDATÓRIA: Apenas Consultores (e Gestores) podem criar/alterar o plano de contas!
    if (sessionUser.role === 'CLIENTE') {
      return NextResponse.json(
        { message: 'Acesso negado: O plano de contas pode ser alterado apenas pelo usuário Consultor.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { tenantId, code, name, flowType, dreGroup, classification, isFixedCost } = body;

    if (!tenantId || !name || !flowType || !dreGroup) {
      return NextResponse.json(
        { message: 'Campos obrigatórios ausentes: tenantId, name, flowType e dreGroup.' },
        { status: 400 }
      );
    }

    const pool = getDbPool();

    // Se for Consultor, valida se ele tem autorização sobre este tenant
    if (sessionUser.role === 'CONSULTOR') {
      const check = await pool.query(
        'SELECT 1 FROM public.consultant_clients WHERE consultant_id = $1 AND tenant_id = $2',
        [sessionUser.id, tenantId]
      );
      if (check.rows.length === 0) {
        return NextResponse.json(
          { message: 'Acesso negado: Você não possui permissão sobre este cliente.' },
          { status: 403 }
        );
      }
    }

    // Se o código não for fornecido, gera o próximo código sequencial
    let finalCode = code?.trim();
    if (!finalCode) {
      const prefix = flowType === 'ENTRADA' ? 'REC' : 'DESP';
      const countRes = await pool.query(
        `SELECT COUNT(*) as total FROM public.chart_of_accounts WHERE tenant_id = $1 AND code LIKE $2`,
        [tenantId, `${prefix}-%`]
      );
      const nextNum = Number(countRes.rows[0].total || 0) + 1;
      finalCode = `${prefix}-${String(nextNum).padStart(2, '0')}`;
    }

    // Validação da classificação no Ponto de Equilíbrio
    const effectiveClassification = classification || (
      flowType === 'ENTRADA' ? 'REC' : (isFixedCost === false ? 'V' : 'F')
    );

    const insertRes = await pool.query(
      `INSERT INTO public.chart_of_accounts (
        tenant_id, code, name, flow_type, dre_group, classification, is_fixed_cost, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, true)
      RETURNING id, tenant_id, code, name, flow_type, dre_group, classification, is_fixed_cost, is_active, created_at`,
      [
        tenantId,
        finalCode,
        name.trim(),
        flowType,
        dreGroup.trim(),
        effectiveClassification,
        Boolean(isFixedCost !== false)
      ]
    );

    return NextResponse.json({
      success: true,
      message: 'Categoria criada com sucesso no plano de contas pelo consultor.',
      category: insertRes.rows[0],
    }, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao cadastrar categoria no plano de contas:', error);
    if (error.code === '23505') {
      return NextResponse.json(
        { message: 'Já existe uma categoria cadastrada com este mesmo código para esta empresa.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { message: error.message || 'Erro interno ao criar categoria.' },
      { status: 500 }
    );
  }
}

// 3. PUT: Atualizar Categoria Existente no Plano de Contas (EXCLUSIVO CONSULTOR/GESTOR)
export async function PUT(request: NextRequest) {
  try {
    const sessionUser = await getSessionUser(request);
    if (!sessionUser) {
      return NextResponse.json({ message: 'Não autorizado.' }, { status: 401 });
    }

    // REGRA DE NEGÓCIO MANDATÓRIA: Apenas Consultores podem alterar
    if (sessionUser.role === 'CLIENTE') {
      return NextResponse.json(
        { message: 'Acesso negado: O plano de contas pode ser alterado apenas pelo usuário Consultor.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id, tenantId, code, name, flowType, dreGroup, classification, isFixedCost, isActive } = body;

    if (!id || !tenantId) {
      return NextResponse.json({ message: 'id e tenantId são obrigatórios.' }, { status: 400 });
    }

    const pool = getDbPool();

    if (sessionUser.role === 'CONSULTOR') {
      const check = await pool.query(
        'SELECT 1 FROM public.consultant_clients WHERE consultant_id = $1 AND tenant_id = $2',
        [sessionUser.id, tenantId]
      );
      if (check.rows.length === 0) {
        return NextResponse.json(
          { message: 'Acesso negado: Consultor não associado a esta empresa.' },
          { status: 403 }
        );
      }
    }

    const updateRes = await pool.query(
      `UPDATE public.chart_of_accounts
       SET code = COALESCE($1, code),
           name = COALESCE($2, name),
           flow_type = COALESCE($3, flow_type),
           dre_group = COALESCE($4, dre_group),
           classification = COALESCE($5, classification),
           is_fixed_cost = COALESCE($6, is_fixed_cost),
           is_active = COALESCE($7, is_active),
           updated_at = NOW()
       WHERE id = $8 AND tenant_id = $9
       RETURNING id, tenant_id, code, name, flow_type, dre_group, classification, is_fixed_cost, is_active, updated_at`,
      [
        code?.trim(),
        name?.trim(),
        flowType,
        dreGroup?.trim(),
        classification,
        isFixedCost !== undefined ? Boolean(isFixedCost) : null,
        isActive !== undefined ? Boolean(isActive) : null,
        id,
        tenantId
      ]
    );

    if (updateRes.rows.length === 0) {
      return NextResponse.json({ message: 'Categoria não encontrada neste cliente.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Categoria do plano de contas atualizada com sucesso pelo consultor.',
      category: updateRes.rows[0],
    });
  } catch (error: any) {
    console.error('Erro ao atualizar categoria do plano de contas:', error);
    return NextResponse.json(
      { message: error.message || 'Erro interno ao atualizar categoria.' },
      { status: 500 }
    );
  }
}

// 4. DELETE: Inativar ou Remover Categoria (EXCLUSIVO CONSULTOR/GESTOR)
export async function DELETE(request: NextRequest) {
  try {
    const sessionUser = await getSessionUser(request);
    if (!sessionUser) {
      return NextResponse.json({ message: 'Não autorizado.' }, { status: 401 });
    }

    // REGRA MANDATÓRIA: Bloqueio para clientes
    if (sessionUser.role === 'CLIENTE') {
      return NextResponse.json(
        { message: 'Acesso negado: O plano de contas pode ser alterado apenas pelo usuário Consultor.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const tenantId = searchParams.get('tenantId');

    if (!id || !tenantId) {
      return NextResponse.json({ message: 'id e tenantId são obrigatórios.' }, { status: 400 });
    }

    const pool = getDbPool();

    if (sessionUser.role === 'CONSULTOR') {
      const check = await pool.query(
        'SELECT 1 FROM public.consultant_clients WHERE consultant_id = $1 AND tenant_id = $2',
        [sessionUser.id, tenantId]
      );
      if (check.rows.length === 0) {
        return NextResponse.json({ message: 'Acesso negado a este cliente.' }, { status: 403 });
      }
    }

    // Verifica se há lançamentos vinculados a esta categoria
    const usageCheck = await pool.query(
      `SELECT 
        (SELECT COUNT(*) FROM public.accounts_payable WHERE chart_of_account_id = $1) +
        (SELECT COUNT(*) FROM public.accounts_receivable WHERE chart_of_account_id = $1) +
        (SELECT COUNT(*) FROM public.cash_flow_entries WHERE chart_of_account_id = $1) AS usage_count`,
      [id]
    );

    const usageCount = Number(usageCheck.rows[0]?.usage_count || 0);

    if (usageCount > 0) {
      // Se possui títulos vinculados, desativa com segurança (Soft-Delete)
      await pool.query(
        'UPDATE public.chart_of_accounts SET is_active = false, updated_at = NOW() WHERE id = $1 AND tenant_id = $2',
        [id, tenantId]
      );
      return NextResponse.json({
        success: true,
        message: `Esta categoria possui ${usageCount} movimentação(ões) vinculada(s). Foi inativada com sucesso para preservar a integridade histórica.`,
        softDeleted: true,
      });
    } else {
      // Se não possui movimentações, remove o registro
      await pool.query(
        'DELETE FROM public.chart_of_accounts WHERE id = $1 AND tenant_id = $2',
        [id, tenantId]
      );
      return NextResponse.json({
        success: true,
        message: 'Categoria excluída com sucesso do plano de contas.',
        softDeleted: false,
      });
    }
  } catch (error: any) {
    console.error('Erro ao excluir/inativar categoria:', error);
    return NextResponse.json(
      { message: error.message || 'Erro interno ao processar exclusão.' },
      { status: 500 }
    );
  }
}
