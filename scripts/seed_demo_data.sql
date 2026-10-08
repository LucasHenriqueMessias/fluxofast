-- ============================================================================
-- FLUXOFAST: SEED DE DADOS DE TESTE E DEMONSTRAÇÃO
-- Cria Tenants, Usuários (Whitelist, Auth, Profiles, Consultoria),
-- Contas Bancárias, Plano de Contas, Contas a Pagar e Contas a Receber
-- ============================================================================

-- 1. LIMPAR DADOS ANTERIORES PARA SEED LIMPO E IDEMPOTENTE
TRUNCATE TABLE public.cash_flow_entries CASCADE;
TRUNCATE TABLE public.accounts_payable CASCADE;
TRUNCATE TABLE public.accounts_receivable CASCADE;
TRUNCATE TABLE public.chart_of_accounts CASCADE;
TRUNCATE TABLE public.bank_accounts CASCADE;
TRUNCATE TABLE public.consultant_clients CASCADE;
TRUNCATE TABLE public.profiles CASCADE;
TRUNCATE TABLE public.allowed_users CASCADE;
TRUNCATE TABLE public.tenants CASCADE;
DELETE FROM auth.users WHERE email IN (
    'cliente@mci.com.br',
    'cliente@alpha.com.br',
    'consultor@assessoria.com.br',
    'gestor@fluxofast.com.br'
);

-- 2. CRIAR TENANTS (EMPRESAS CLIENTES)
INSERT INTO public.tenants (id, company_name, trade_name, document_cnpj, is_active)
VALUES 
    ('11111111-1111-1111-1111-111111111111', 'MCI Automação & Química Ltda', 'MCI Automação', '12.345.678/0001-90', true),
    ('22222222-2222-2222-2222-222222222222', 'Alpha Indústria e Comércio', 'Alpha Indústria', '98.765.432/0001-10', true),
    ('33333333-3333-3333-3333-333333333333', 'Vanguard Logística & Frota', 'Vanguard Logística', '45.678.901/0001-23', true);

-- 3. CADASTRAR USUÁRIOS NA WHITELIST (public.allowed_users)
-- Apenas usuários cadastrados aqui conseguem efetuar login ou receber Magic Link
INSERT INTO public.allowed_users (id, email, full_name, role, tenant_id)
VALUES
    -- A) Usuário CLIENTE (Empresa MCI Automação - Full CRUD na sua empresa)
    ('00000001-0000-0000-0000-000000000001', 'cliente@mci.com.br', 'Carlos Silva (Cliente MCI)', 'CLIENTE', '11111111-1111-1111-1111-111111111111'),
    -- B) Usuário CLIENTE (Empresa Alpha Indústria - Full CRUD na sua empresa)
    ('00000002-0000-0000-0000-000000000002', 'cliente@alpha.com.br', 'Fernanda Lima (Cliente Alpha)', 'CLIENTE', '22222222-2222-2222-2222-222222222222'),
    -- C) Usuário CONSULTOR (Multi-Cliente: atende MCI e Alpha - Somente Leitura)
    ('00000003-0000-0000-0000-000000000003', 'consultor@assessoria.com.br', 'João Santos (Consultor Financeiro)', 'CONSULTOR', NULL),
    -- D) Usuário GESTOR (Visão Executiva Global de todas as empresas - Somente Leitura)
    ('00000004-0000-0000-0000-000000000004', 'gestor@fluxofast.com.br', 'Roberta Mendes (Gestora Executiva)', 'GESTOR', NULL);

-- 4. CRIAR OS USUÁRIOS EM auth.users
-- O gatilho on_auth_user_created_whitelist AFTER INSERT popula public.profiles automaticamente
INSERT INTO auth.users (id, email, created_at)
VALUES 
    ('00000001-0000-0000-0000-000000000001', 'cliente@mci.com.br', NOW()),
    ('00000002-0000-0000-0000-000000000002', 'cliente@alpha.com.br', NOW()),
    ('00000003-0000-0000-0000-000000000003', 'consultor@assessoria.com.br', NOW()),
    ('00000004-0000-0000-0000-000000000004', 'gestor@fluxofast.com.br', NOW());

-- 5. ATRIBUIR CLIENTES AO CONSULTOR (public.consultant_clients)
-- Permite que João visualize MCI e Alpha através do Tenant Switcher
INSERT INTO public.consultant_clients (id, consultant_id, tenant_id)
VALUES
    (gen_random_uuid(), '00000003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111'),
    (gen_random_uuid(), '00000003-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222');

-- 6. CONTAS BANCÁRIAS (MCI e ALPHA)
INSERT INTO public.bank_accounts (id, tenant_id, bank_name, agency, account_number, initial_balance, current_balance, initial_date, is_active)
VALUES
    ('ba000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Banco Inter', '0001', '109283-4', 10583.87, 10583.87, '2026-01-01', true),
    ('ba000002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'BTG Pactual Empresas', '0001', '482910-1', 4964.08, 4964.08, '2026-01-01', true),
    ('ba000003-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'Itaú Unibanco', '1234', '56789-0', 25000.00, 25000.00, '2026-01-01', true);

-- 7. PLANO DE CONTAS DA MCI (Baseado na estrutura da Planilha 2026)
INSERT INTO public.chart_of_accounts (id, tenant_id, code, name, flow_type, dre_group, classification, is_fixed_cost)
VALUES
    ('ca000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '1.1', 'Venda de produtos químicos', 'ENTRADA', 'RECEITA OPERACIONAL', 'REC', false),
    ('ca000002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '1.2', 'Venda de equipamentos', 'ENTRADA', 'RECEITA OPERACIONAL', 'REC', false),
    ('ca000003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', '1.4', 'Prestação de serviços técnicos', 'ENTRADA', 'RECEITA OPERACIONAL', 'REC', false),
    ('ca000004-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', '2.1', 'DAS - Simples Nacional', 'SAIDA', 'DEDUÇÃO DE RECEITA BRUTA', 'DED', false),
    ('ca000005-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', '4.1', 'Fornecedores de peças e matérias-primas', 'SAIDA', 'CMV', 'CMV', false),
    ('ca000006-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', '4.2', 'Combustível da frota técnica', 'SAIDA', 'CMV', 'CMV', false),
    ('ca000007-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111', '6.1', 'Aluguel do galpão comercial', 'SAIDA', 'DESPESA ADMINISTRATIVA', 'F', true),
    ('ca000008-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111', '6.2', 'Energia elétrica e água', 'SAIDA', 'DESPESA ADMINISTRATIVA', 'F', true),
    ('ca000009-0000-0000-0000-000000000009', '11111111-1111-1111-1111-111111111111', '7.1', 'RH - Salários e Pró-labore', 'SAIDA', 'DESPESA RH', 'F', true),
    ('ca000010-0000-0000-0000-000000000010', '11111111-1111-1111-1111-111111111111', '18.1', 'Retirada de sócios e lucros', 'SAIDA', 'RETIRADA SÓCIOS', 'F', false);

-- 8. CONTAS A PAGAR PARA MCI (PENDENTES, VENCIDAS E PAGAS)
INSERT INTO public.accounts_payable (id, tenant_id, supplier_name, description, original_amount, paid_amount, due_date, competence_date, status, bank_account_id, chart_of_account_id)
VALUES
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'NATIONAL KOOK EQUIPAMENTOS', 'Peças sobressalentes p/ compressores', 736.09, 0.00, '2026-10-15', '2026-09-20', 'PENDENTE', 'ba000001-0000-0000-0000-000000000001', 'ca000005-0000-0000-0000-000000000005'),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'ASSENCO Manutenção Industrial', 'Filtro e kit de vedação especial', 195.00, 0.00, '2026-10-12', '2026-09-18', 'PENDENTE', 'ba000001-0000-0000-0000-000000000001', 'ca000005-0000-0000-0000-000000000005'),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'Posto de Combustíveis Rota 101', 'Abastecimento da van de suporte técnico', 252.39, 0.00, '2026-10-05', '2026-09-30', 'VENCIDO', 'ba000001-0000-0000-0000-000000000001', 'ca000006-0000-0000-0000-000000000006'),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'Imobiliária Central do Vale', 'Aluguel do galpão comercial - Mês Ref', 4500.00, 4500.00, '2026-10-01', '2026-09-01', 'PAGO', 'ba000001-0000-0000-0000-000000000001', 'ca000007-0000-0000-0000-000000000007');

-- 9. CONTAS A RECEBER FUTURA PARA MCI
INSERT INTO public.accounts_receivable (id, tenant_id, customer_name, document_number, description, expected_amount, received_amount, due_date, competence_date, status, bank_account_id, chart_of_account_id)
VALUES
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'GPACI - Grupo de Pesquisa e Apoio', 'PROPOSTA Nº 328', 'Venda e instalação de dosadores químicos', 1798.79, 0.00, '2026-10-20', '2026-09-25', 'PENDENTE', 'ba000001-0000-0000-0000-000000000001', 'ca000002-0000-0000-0000-000000000002'),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'SUPERMERCADO PARAÍSO', 'PROPOSTA Nº 306/336', 'Manutenção preventiva em sistema de água', 338.33, 0.00, '2026-10-14', '2026-09-22', 'PENDENTE', 'ba000001-0000-0000-0000-000000000001', 'ca000003-0000-0000-0000-000000000003'),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'Hospital Regional Central', 'NF-e 4482', 'Fornecimento mensal de sanitizantes grau hospitalar', 4419.54, 4419.54, '2026-10-02', '2026-09-10', 'RECEBIDO', 'ba000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000001');

-- 10. ENTRADAS E SAÍDAS CONCILIADAS NO FLUXO DE CAIXA (Exemplo de DFC / DRE Realizado)
INSERT INTO public.cash_flow_entries (id, tenant_id, bank_account_id, chart_of_account_id, cash_date, adjusted_date, type, amount, description, origin, is_reconciled)
VALUES
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'ba000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000001', '2026-10-02', '2026-10-02', 'ENTRADA', 4419.54, 'Recebimento NF-e 4482 - Hospital Regional Central (Conciliado)', 'CONTAS_RECEBER', true),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'ba000001-0000-0000-0000-000000000001', 'ca000007-0000-0000-0000-000000000007', '2026-10-01', '2026-10-01', 'SAIDA', 4500.00, 'Pagamento Aluguel galpão comercial - Imobiliária Central (Conciliado)', 'CONTAS_PAGAR', true);
