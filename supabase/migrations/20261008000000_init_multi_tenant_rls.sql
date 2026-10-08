-- ============================================================================
-- FLUXOFAST: MIGRATION INICIAL MULTI-TENANT COM RLS, WHITELIST & CONCILIAÇÃO
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- SHIM DE COMPATIBILIDADE AUTH PARA POSTGRESQL LOCAL E SUPABASE
CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE IF NOT EXISTS auth.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE OR REPLACE FUNCTION auth.uid() RETURNS UUID AS $$
    SELECT '00000000-0000-0000-0000-000000000000'::UUID;
$$ LANGUAGE sql STABLE;

-- 1. WHITELIST DE USUÁRIOS PERMITIDOS (CADASTRADOS PELO DESENVOLVEDOR)
CREATE TABLE IF NOT EXISTS public.allowed_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('CLIENTE', 'CONSULTOR', 'GESTOR')),
    tenant_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TENANTS (EMPRESAS / CLIENTES)
CREATE TABLE IF NOT EXISTS public.tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_name VARCHAR(255) NOT NULL,
    trade_name VARCHAR(255),
    document_cnpj VARCHAR(20) UNIQUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- FK de tenant_id em allowed_users
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_allowed_users_tenant') THEN
        ALTER TABLE public.allowed_users 
        ADD CONSTRAINT fk_allowed_users_tenant 
        FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 3. PERFIS DE USUÁRIOS (SINCRONIZADO COM auth.users DO SUPABASE)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('CLIENTE', 'CONSULTOR', 'GESTOR')),
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. MAPEAMENTO CONSULTOR -> CLIENTES ATRIBUÍDOS
CREATE TABLE IF NOT EXISTS public.consultant_clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    consultant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(consultant_id, tenant_id)
);

-- 5. TRIGGER DE WHITELIST NO SUPABASE AUTH (VALIDAÇÃO DE LOGIN MAGIC LINK)
CREATE OR REPLACE FUNCTION public.handle_new_user_whitelist()
RETURNS TRIGGER AS $$
DECLARE
    allowed_rec RECORD;
BEGIN
    SELECT * INTO allowed_rec 
    FROM public.allowed_users 
    WHERE LOWER(email) = LOWER(NEW.email);

    IF allowed_rec IS NULL THEN
        RAISE EXCEPTION 'Acesso negado: O e-mail % não foi autorizado pelo desenvolvedor.', NEW.email;
    END IF;

    -- Cria ou atualiza o perfil público com o tenant e papel autorizados
    INSERT INTO public.profiles (id, email, full_name, role, tenant_id)
    VALUES (NEW.id, NEW.email, allowed_rec.full_name, allowed_rec.role, allowed_rec.tenant_id)
    ON CONFLICT (id) DO UPDATE SET
        full_name = allowed_rec.full_name,
        role = allowed_rec.role,
        tenant_id = allowed_rec.tenant_id,
        updated_at = NOW();

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created_whitelist ON auth.users;
CREATE TRIGGER on_auth_user_created_whitelist
BEFORE INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_whitelist();

-- 6. CONTAS BANCÁRIAS
CREATE TABLE IF NOT EXISTS public.bank_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    bank_name VARCHAR(100) NOT NULL,
    account_number VARCHAR(50),
    agency VARCHAR(50),
    initial_balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    current_balance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    initial_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. PLANO DE CONTAS
CREATE TABLE IF NOT EXISTS public.chart_of_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(255) NOT NULL,
    flow_type VARCHAR(20) NOT NULL CHECK (flow_type IN ('ENTRADA', 'SAIDA', 'TRANSFERENCIA')),
    dre_group VARCHAR(100) NOT NULL,
    classification VARCHAR(10) NOT NULL DEFAULT 'F' 
        CHECK (classification IN ('F', 'V', 'CMV', 'REC', 'DED', 'RNO', 'INV')),
    is_fixed_cost BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(tenant_id, code)
);

-- 8. CONTAS A PAGAR
CREATE TABLE IF NOT EXISTS public.accounts_payable (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    supplier_name VARCHAR(255) NOT NULL,
    description TEXT,
    original_amount DECIMAL(15, 2) NOT NULL,
    paid_amount DECIMAL(15, 2) DEFAULT 0.00,
    due_date DATE NOT NULL,
    competence_date DATE NOT NULL,
    payment_date DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDENTE' 
        CHECK (status IN ('PENDENTE', 'VENCIDO', 'PAGO_PARCIAL', 'PAGO', 'CANCELADO')),
    chart_of_account_id UUID REFERENCES public.chart_of_accounts(id) ON DELETE SET NULL,
    bank_account_id UUID REFERENCES public.bank_accounts(id) ON DELETE SET NULL,
    cash_flow_entry_id UUID,
    attachment_url TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. CONTAS A RECEBER FUTURA
CREATE TABLE IF NOT EXISTS public.accounts_receivable (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    customer_name VARCHAR(255) NOT NULL,
    document_number VARCHAR(100),
    description TEXT,
    expected_amount DECIMAL(15, 2) NOT NULL,
    received_amount DECIMAL(15, 2) DEFAULT 0.00,
    due_date DATE NOT NULL,
    competence_date DATE NOT NULL,
    receipt_date DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDENTE' 
        CHECK (status IN ('PENDENTE', 'VENCIDO', 'RECEBIDO_PARCIAL', 'RECEBIDO', 'CANCELADO')),
    chart_of_account_id UUID REFERENCES public.chart_of_accounts(id) ON DELETE SET NULL,
    bank_account_id UUID REFERENCES public.bank_accounts(id) ON DELETE SET NULL,
    cash_flow_entry_id UUID,
    attachment_url TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. FLUXO DE CAIXA REALIZADO
CREATE TABLE IF NOT EXISTS public.cash_flow_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    bank_account_id UUID NOT NULL REFERENCES public.bank_accounts(id) ON DELETE RESTRICT,
    chart_of_account_id UUID REFERENCES public.chart_of_accounts(id) ON DELETE SET NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('ENTRADA', 'SAIDA', 'TRANSFERENCIA')),
    amount DECIMAL(15, 2) NOT NULL,
    cash_date DATE NOT NULL,
    adjusted_date DATE NOT NULL,
    competence_date DATE,
    original_due_date DATE,
    is_reconciled BOOLEAN DEFAULT TRUE,
    description TEXT NOT NULL,
    origin VARCHAR(30) NOT NULL DEFAULT 'MANUAL' 
        CHECK (origin IN ('MANUAL', 'CONTAS_PAGAR', 'CONTAS_RECEBER', 'EXTRATO_OFX', 'TRANSFERENCIA')),
    payable_id UUID REFERENCES public.accounts_payable(id) ON DELETE SET NULL,
    receivable_id UUID REFERENCES public.accounts_receivable(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chaves estrangeiras cruzadas
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_payable_cash_entry') THEN
        ALTER TABLE public.accounts_payable 
        ADD CONSTRAINT fk_payable_cash_entry 
        FOREIGN KEY (cash_flow_entry_id) REFERENCES public.cash_flow_entries(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_receivable_cash_entry') THEN
        ALTER TABLE public.accounts_receivable 
        ADD CONSTRAINT fk_receivable_cash_entry 
        FOREIGN KEY (cash_flow_entry_id) REFERENCES public.cash_flow_entries(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 11. STORED PROCEDURE DE CONCILIAÇÃO BANCÁRIA ATÔMICA (ACID)
CREATE OR REPLACE FUNCTION public.execute_payable_reconciliation(
    p_payable_id UUID,
    p_bank_account_id UUID,
    p_payment_date DATE,
    p_actual_amount DECIMAL(15, 2),
    p_notes TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    v_payable RECORD;
    v_cash_entry_id UUID;
BEGIN
    SELECT * INTO v_payable FROM public.accounts_payable WHERE id = p_payable_id;
    IF v_payable IS NULL THEN
        RAISE EXCEPTION 'Conta a pagar não encontrada.';
    END IF;

    IF v_payable.status = 'PAGO' THEN
        RAISE EXCEPTION 'Este título já foi liquidado previamente.';
    END IF;

    -- Cria o lançamento de saída (negativo)
    INSERT INTO public.cash_flow_entries (
        tenant_id,
        bank_account_id,
        chart_of_account_id,
        type,
        amount,
        cash_date,
        adjusted_date,
        competence_date,
        original_due_date,
        is_reconciled,
        description,
        origin,
        payable_id,
        notes
    ) VALUES (
        v_payable.tenant_id,
        p_bank_account_id,
        v_payable.chart_of_account_id,
        'SAIDA',
        -ABS(p_actual_amount),
        p_payment_date,
        p_payment_date,
        v_payable.competence_date,
        v_payable.due_date,
        TRUE,
        'Pagamento: ' || v_payable.supplier_name || COALESCE(' - ' || v_payable.description, ''),
        'CONTAS_PAGAR',
        p_payable_id,
        p_notes
    ) RETURNING id INTO v_cash_entry_id;

    -- Atualiza a conta a pagar
    UPDATE public.accounts_payable
    SET status = 'PAGO',
        paid_amount = p_actual_amount,
        payment_date = p_payment_date,
        bank_account_id = p_bank_account_id,
        cash_flow_entry_id = v_cash_entry_id,
        notes = COALESCE(p_notes, notes),
        updated_at = NOW()
    WHERE id = p_payable_id;

    -- Atualiza saldo bancário
    UPDATE public.bank_accounts
    SET current_balance = current_balance - ABS(p_actual_amount),
        updated_at = NOW()
    WHERE id = p_bank_account_id;

    RETURN v_cash_entry_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. STORED PROCEDURE DE CONCILIAÇÃO DE CONTAS A RECEBER
CREATE OR REPLACE FUNCTION public.execute_receivable_reconciliation(
    p_receivable_id UUID,
    p_bank_account_id UUID,
    p_receipt_date DATE,
    p_actual_amount DECIMAL(15, 2),
    p_notes TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    v_receivable RECORD;
    v_cash_entry_id UUID;
BEGIN
    SELECT * INTO v_receivable FROM public.accounts_receivable WHERE id = p_receivable_id;
    IF v_receivable IS NULL THEN
        RAISE EXCEPTION 'Conta a receber não encontrada.';
    END IF;

    IF v_receivable.status = 'RECEBIDO' THEN
        RAISE EXCEPTION 'Este título já foi liquidado previamente.';
    END IF;

    -- Cria lançamento de entrada (positivo)
    INSERT INTO public.cash_flow_entries (
        tenant_id,
        bank_account_id,
        chart_of_account_id,
        type,
        amount,
        cash_date,
        adjusted_date,
        competence_date,
        original_due_date,
        is_reconciled,
        description,
        origin,
        receivable_id,
        notes
    ) VALUES (
        v_receivable.tenant_id,
        p_bank_account_id,
        v_receivable.chart_of_account_id,
        'ENTRADA',
        ABS(p_actual_amount),
        p_receipt_date,
        p_receipt_date,
        v_receivable.competence_date,
        v_receivable.due_date,
        TRUE,
        'Recebimento: ' || v_receivable.customer_name || COALESCE(' - ' || v_receivable.description, ''),
        'CONTAS_RECEBER',
        p_receivable_id,
        p_notes
    ) RETURNING id INTO v_cash_entry_id;

    -- Atualiza a conta a receber
    UPDATE public.accounts_receivable
    SET status = 'RECEBIDO',
        received_amount = p_actual_amount,
        receipt_date = p_receipt_date,
        bank_account_id = p_bank_account_id,
        cash_flow_entry_id = v_cash_entry_id,
        notes = COALESCE(p_notes, notes),
        updated_at = NOW()
    WHERE id = p_receivable_id;

    -- Atualiza saldo bancário
    UPDATE public.bank_accounts
    SET current_balance = current_balance + ABS(p_actual_amount),
        updated_at = NOW()
    WHERE id = p_bank_account_id;

    RETURN v_cash_entry_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 13. HABILITAÇÃO DE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chart_of_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts_payable ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts_receivable ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_flow_entries ENABLE ROW LEVEL SECURITY;

-- Funções auxiliares de checagem RLS
CREATE OR REPLACE FUNCTION public.check_user_can_read_tenant(target_tenant_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    u_role VARCHAR(50);
    u_tenant UUID;
BEGIN
    SELECT role, tenant_id INTO u_role, u_tenant
    FROM public.profiles
    WHERE id = auth.uid();

    IF u_role = 'GESTOR' THEN
        RETURN TRUE;
    END IF;

    IF u_role = 'CLIENTE' AND u_tenant = target_tenant_id THEN
        RETURN TRUE;
    END IF;

    IF u_role = 'CONSULTOR' AND EXISTS (
        SELECT 1 FROM public.consultant_clients cc 
        WHERE cc.consultant_id = auth.uid() AND cc.tenant_id = target_tenant_id
    ) THEN
        RETURN TRUE;
    END IF;

    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.check_user_can_write_tenant(target_tenant_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
    u_role VARCHAR(50);
    u_tenant UUID;
BEGIN
    SELECT role, tenant_id INTO u_role, u_tenant
    FROM public.profiles
    WHERE id = auth.uid();

    -- Somente CLIENTE escreve no seu próprio tenant. Consultores e Gestores são 100% Read-Only!
    IF u_role = 'CLIENTE' AND u_tenant = target_tenant_id THEN
        RETURN TRUE;
    END IF;

    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Políticas para Accounts Payable
DROP POLICY IF EXISTS "ap_select" ON public.accounts_payable;
CREATE POLICY "ap_select" ON public.accounts_payable FOR SELECT USING (public.check_user_can_read_tenant(tenant_id));

DROP POLICY IF EXISTS "ap_insert" ON public.accounts_payable;
CREATE POLICY "ap_insert" ON public.accounts_payable FOR INSERT WITH CHECK (public.check_user_can_write_tenant(tenant_id));

DROP POLICY IF EXISTS "ap_update" ON public.accounts_payable;
CREATE POLICY "ap_update" ON public.accounts_payable FOR UPDATE USING (public.check_user_can_write_tenant(tenant_id));

DROP POLICY IF EXISTS "ap_delete" ON public.accounts_payable;
CREATE POLICY "ap_delete" ON public.accounts_payable FOR DELETE USING (public.check_user_can_write_tenant(tenant_id));

-- Políticas para Accounts Receivable
DROP POLICY IF EXISTS "ar_select" ON public.accounts_receivable;
CREATE POLICY "ar_select" ON public.accounts_receivable FOR SELECT USING (public.check_user_can_read_tenant(tenant_id));

DROP POLICY IF EXISTS "ar_insert" ON public.accounts_receivable;
CREATE POLICY "ar_insert" ON public.accounts_receivable FOR INSERT WITH CHECK (public.check_user_can_write_tenant(tenant_id));

DROP POLICY IF EXISTS "ar_update" ON public.accounts_receivable;
CREATE POLICY "ar_update" ON public.accounts_receivable FOR UPDATE USING (public.check_user_can_write_tenant(tenant_id));

DROP POLICY IF EXISTS "ar_delete" ON public.accounts_receivable;
CREATE POLICY "ar_delete" ON public.accounts_receivable FOR DELETE USING (public.check_user_can_write_tenant(tenant_id));

-- Políticas para Cash Flow Entries
DROP POLICY IF EXISTS "cf_select" ON public.cash_flow_entries;
CREATE POLICY "cf_select" ON public.cash_flow_entries FOR SELECT USING (public.check_user_can_read_tenant(tenant_id));

DROP POLICY IF EXISTS "cf_insert" ON public.cash_flow_entries;
CREATE POLICY "cf_insert" ON public.cash_flow_entries FOR INSERT WITH CHECK (public.check_user_can_write_tenant(tenant_id));

DROP POLICY IF EXISTS "cf_update" ON public.cash_flow_entries;
CREATE POLICY "cf_update" ON public.cash_flow_entries FOR UPDATE USING (public.check_user_can_write_tenant(tenant_id));

DROP POLICY IF EXISTS "cf_delete" ON public.cash_flow_entries;
CREATE POLICY "cf_delete" ON public.cash_flow_entries FOR DELETE USING (public.check_user_can_write_tenant(tenant_id));
