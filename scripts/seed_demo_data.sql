-- ============================================================================
-- FLUXOFAST: SEED COMPLETO MULTI-TENANT COM DADOS SEPARADOS POR EMPRESA
-- ============================================================================

-- 1. LIMPAR DADOS FINANCEIROS ANTERIORES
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

-- 2. CRIAR OS 3 TENANTS (EMPRESAS ISOLADAS)
INSERT INTO public.tenants (id, company_name, trade_name, document_cnpj, is_active)
VALUES 
    ('11111111-1111-1111-1111-111111111111', 'MCI Automação & Química Ltda', 'MCI Automação', '12.345.678/0001-90', true),
    ('22222222-2222-2222-2222-222222222222', 'Alpha Indústria Metalúrgica SA', 'Alpha Indústria', '98.765.432/0001-10', true),
    ('33333333-3333-3333-3333-333333333333', 'Vanguard Logística & Frota Ltda', 'Vanguard Logística', '45.678.901/0001-23', true);

-- 3. CADASTRAR USUÁRIOS NA WHITELIST
INSERT INTO public.allowed_users (id, email, full_name, role, tenant_id)
VALUES
    -- Carlos pertence ESTRITAMENTE à MCI Automação
    ('00000001-0000-0000-0000-000000000001', 'cliente@mci.com.br', 'Carlos Silva (Cliente MCI)', 'CLIENTE', '11111111-1111-1111-1111-111111111111'),
    -- Fernanda pertence ESTRITAMENTE à Alpha Indústria
    ('00000002-0000-0000-0000-000000000002', 'cliente@alpha.com.br', 'Fernanda Lima (Cliente Alpha)', 'CLIENTE', '22222222-2222-2222-2222-222222222222'),
    -- João é Consultor (atende MCI e Alpha, NÃO atende Vanguard)
    ('00000003-0000-0000-0000-000000000003', 'consultor@assessoria.com.br', 'João Santos (Consultor Financeiro)', 'CONSULTOR', NULL),
    -- Roberta é Gestora (Visão Global executiva de todas as empresas)
    ('00000004-0000-0000-0000-000000000004', 'gestor@fluxofast.com.br', 'Roberta Mendes (Gestora Executiva)', 'GESTOR', NULL);

-- 4. CRIAR REGISTROS EM auth.users (Gatilho cria profiles automaticamente)
INSERT INTO auth.users (id, email, password_hash, first_access_completed, created_at)
VALUES 
    ('00000001-0000-0000-0000-000000000001', 'cliente@mci.com.br', NULL, false, NOW()),
    ('00000002-0000-0000-0000-000000000002', 'cliente@alpha.com.br', NULL, false, NOW()),
    ('00000003-0000-0000-0000-000000000003', 'consultor@assessoria.com.br', NULL, false, NOW()),
    ('00000004-0000-0000-0000-000000000004', 'gestor@fluxofast.com.br', NULL, false, NOW());

-- 5. ATRIBUIÇÃO DE CLIENTES AO CONSULTOR (João só atende MCI e Alpha!)
INSERT INTO public.consultant_clients (id, consultant_id, tenant_id)
VALUES
    (gen_random_uuid(), '00000003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111'),
    (gen_random_uuid(), '00000003-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222');

-- ============================================================================
-- DADOS ESPECÍFICOS DO TENANT 1: MCI AUTOMAÇÃO
-- ============================================================================
INSERT INTO public.bank_accounts (id, tenant_id, bank_name, agency, account_number, initial_balance, current_balance, initial_date, is_active)
VALUES
    ('ba000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Banco Inter', '0001', '109283-4', 10583.87, 10583.87, '2026-01-01', true),
    ('ba000002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'BTG Pactual Empresas', '0001', '482910-1', 4964.08, 4964.08, '2026-01-01', true);

INSERT INTO public.chart_of_accounts (id, tenant_id, code, name, flow_type, dre_group, classification, is_fixed_cost)
VALUES
    ('ca000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '1.1', 'Venda de produtos químicos', 'ENTRADA', 'RECEITA OPERACIONAL', 'REC', false),
    ('ca000002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '1.2', 'Venda de equipamentos dosadores', 'ENTRADA', 'RECEITA OPERACIONAL', 'REC', false),
    ('ca000003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', '4.1', 'Fornecedores de peças p/ compressores', 'SAIDA', 'CMV', 'CMV', false),
    ('ca000004-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', '6.1', 'Aluguel do galpão comercial', 'SAIDA', 'DESPESA ADMINISTRATIVA', 'F', true);

INSERT INTO public.accounts_payable (id, tenant_id, supplier_name, description, original_amount, paid_amount, due_date, competence_date, status, bank_account_id, chart_of_account_id)
VALUES
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'NATIONAL KOOK EQUIPAMENTOS', 'Peças sobressalentes p/ compressores', 736.09, 0.00, '2026-10-15', '2026-09-20', 'PENDENTE', 'ba000001-0000-0000-0000-000000000001', 'ca000003-0000-0000-0000-000000000003'),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'ASSENCO Manutenção Industrial', 'Filtro e kit de vedação especial', 195.00, 0.00, '2026-10-12', '2026-09-18', 'PENDENTE', 'ba000001-0000-0000-0000-000000000001', 'ca000003-0000-0000-0000-000000000003'),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'Posto de Combustíveis Rota 101', 'Abastecimento da frota de suporte', 252.39, 0.00, '2026-10-05', '2026-09-30', 'VENCIDO', 'ba000001-0000-0000-0000-000000000001', 'ca000003-0000-0000-0000-000000000003'),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'Imobiliária Central do Vale', 'Aluguel do galpão comercial - Mês Ref', 4500.00, 4500.00, '2026-10-01', '2026-09-01', 'PAGO', 'ba000001-0000-0000-0000-000000000001', 'ca000004-0000-0000-0000-000000000004');

INSERT INTO public.accounts_receivable (id, tenant_id, customer_name, document_number, description, expected_amount, received_amount, due_date, competence_date, status, bank_account_id, chart_of_account_id)
VALUES
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'GPACI - Grupo de Pesquisa', 'PROPOSTA Nº 328', 'Venda de peças para equipamentos', 1798.79, 0.00, '2026-10-20', '2026-09-25', 'PENDENTE', 'ba000001-0000-0000-0000-000000000001', 'ca000002-0000-0000-0000-000000000002'),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'SUPERMERCADO PARAÍSO', 'PROPOSTA Nº 306/336', 'Prestação de serviços técnicos', 338.33, 0.00, '2026-10-14', '2026-09-22', 'PENDENTE', 'ba000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000001'),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'Hospital Regional Central', 'NF-e 4482', 'Venda de químicos p/ tratamento de água', 4419.54, 4419.54, '2026-10-02', '2026-09-10', 'RECEBIDO', 'ba000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000001');

INSERT INTO public.cash_flow_entries (id, tenant_id, bank_account_id, chart_of_account_id, cash_date, adjusted_date, type, amount, description, origin, is_reconciled)
VALUES
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'ba000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000001', '2026-10-02', '2026-10-02', 'ENTRADA', 4419.54, 'Recebimento NF-e 4482 - Hospital Regional Central (MCI)', 'CONTAS_RECEBER', true),
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'ba000001-0000-0000-0000-000000000001', 'ca000004-0000-0000-0000-000000000004', '2026-10-01', '2026-10-01', 'SAIDA', 4500.00, 'Pagamento Aluguel galpão comercial - Imobiliária Central (MCI)', 'CONTAS_PAGAR', true);

-- ============================================================================
-- DADOS ESPECÍFICOS DO TENANT 2: ALPHA INDÚSTRIA METALÚRGICA
-- ============================================================================
INSERT INTO public.bank_accounts (id, tenant_id, bank_name, agency, account_number, initial_balance, current_balance, initial_date, is_active)
VALUES
    ('ba000003-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'Itaú Unibanco PJ', '1234', '56789-0', 42850.00, 42850.00, '2026-01-01', true),
    ('ba000004-0000-0000-0000-000000000004', '22222222-2222-2222-2222-222222222222', 'Bradesco Prime', '0540', '19283-9', 18230.00, 18230.00, '2026-01-01', true);

INSERT INTO public.chart_of_accounts (id, tenant_id, code, name, flow_type, dre_group, classification, is_fixed_cost)
VALUES
    ('ca000005-0000-0000-0000-000000000005', '22222222-2222-2222-2222-222222222222', '1.1', 'Venda de chapas e vigas de aço', 'ENTRADA', 'RECEITA OPERACIONAL', 'REC', false),
    ('ca000006-0000-0000-0000-000000000006', '22222222-2222-2222-2222-222222222222', '4.1', 'Matéria-prima: Bobinas laminadas', 'SAIDA', 'CMV', 'CMV', false),
    ('ca000007-0000-0000-0000-000000000007', '22222222-2222-2222-2222-222222222222', '6.1', 'Energia elétrica fornos industriais', 'SAIDA', 'DESPESA ADMINISTRATIVA', 'F', true);

INSERT INTO public.accounts_payable (id, tenant_id, supplier_name, description, original_amount, paid_amount, due_date, competence_date, status, bank_account_id, chart_of_account_id)
VALUES
    (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'Siderúrgica Gerdau Aços Longos', 'Bobinas laminadas a quente 10mm', 14850.00, 0.00, '2026-10-18', '2026-09-22', 'PENDENTE', 'ba000003-0000-0000-0000-000000000003', 'ca000006-0000-0000-0000-000000000006'),
    (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'Usiminas Chapas & Perfilados', 'Lote de chapas galvanizadas', 22400.00, 0.00, '2026-10-25', '2026-09-28', 'PENDENTE', 'ba000003-0000-0000-0000-000000000003', 'ca000006-0000-0000-0000-000000000006'),
    (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'Transportadora Sudeste Pesados', 'Frete industrial de entrega interestadual', 3120.00, 0.00, '2026-10-04', '2026-09-20', 'VENCIDO', 'ba000003-0000-0000-0000-000000000003', 'ca000006-0000-0000-0000-000000000006'),
    (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'Enel Distribuição Energia SP', 'Fatura de energia alta tensão industrial', 8950.00, 8950.00, '2026-10-02', '2026-09-01', 'PAGO', 'ba000003-0000-0000-0000-000000000003', 'ca000007-0000-0000-0000-000000000007');

INSERT INTO public.accounts_receivable (id, tenant_id, customer_name, document_number, description, expected_amount, received_amount, due_date, competence_date, status, bank_account_id, chart_of_account_id)
VALUES
    (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'Metalúrgica Estrela do Sul', 'PEDIDO #8942', 'Fornecimento de vigas estruturais W200', 38600.00, 0.00, '2026-10-22', '2026-09-25', 'PENDENTE', 'ba000003-0000-0000-0000-000000000003', 'ca000005-0000-0000-0000-000000000005'),
    (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'Caldeiraria São Paulo Ltda', 'NF-e 8812', 'Perfis de aço carbono sob medida', 17400.00, 0.00, '2026-10-28', '2026-09-30', 'PENDENTE', 'ba000003-0000-0000-0000-000000000003', 'ca000005-0000-0000-0000-000000000005'),
    (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'Embraer Aviação Agrícola', 'CONTRATO FORN-2026', 'Lote de componentes metálicos usinados', 55000.00, 55000.00, '2026-10-03', '2026-09-12', 'RECEBIDO', 'ba000003-0000-0000-0000-000000000003', 'ca000005-0000-0000-0000-000000000005');

INSERT INTO public.cash_flow_entries (id, tenant_id, bank_account_id, chart_of_account_id, cash_date, adjusted_date, type, amount, description, origin, is_reconciled)
VALUES
    (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'ba000003-0000-0000-0000-000000000003', 'ca000005-0000-0000-0000-000000000005', '2026-10-03', '2026-10-03', 'ENTRADA', 55000.00, 'Recebimento Embraer Aviação Agrícola (Alpha)', 'CONTAS_RECEBER', true),
    (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'ba000003-0000-0000-0000-000000000003', 'ca000007-0000-0000-0000-000000000007', '2026-10-02', '2026-10-02', 'SAIDA', 8950.00, 'Pagamento Enel Alta Tensão (Alpha)', 'CONTAS_PAGAR', true);

-- ============================================================================
-- DADOS ESPECÍFICOS DO TENANT 3: VANGUARD LOGÍSTICA & FROTA
-- ============================================================================
INSERT INTO public.bank_accounts (id, tenant_id, bank_name, agency, account_number, initial_balance, current_balance, initial_date, is_active)
VALUES
    ('ba000005-0000-0000-0000-000000000005', '33333333-3333-3333-3333-333333333333', 'Banco Santander Empresas', '4321', '89102-3', 85400.00, 85400.00, '2026-01-01', true);

INSERT INTO public.chart_of_accounts (id, tenant_id, code, name, flow_type, dre_group, classification, is_fixed_cost)
VALUES
    ('ca000008-0000-0000-0000-000000000008', '33333333-3333-3333-3333-333333333333', '1.1', 'Prestação de frete rodoviário de cargas', 'ENTRADA', 'RECEITA OPERACIONAL', 'REC', false),
    ('ca000009-0000-0000-0000-000000000009', '33333333-3333-3333-3333-333333333333', '4.1', 'Manutenção pesada cavalos mecânicos', 'SAIDA', 'CMV', 'CMV', false);

INSERT INTO public.accounts_payable (id, tenant_id, supplier_name, description, original_amount, paid_amount, due_date, competence_date, status, bank_account_id, chart_of_account_id)
VALUES
    (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', 'Scania Brasil Caminhões', 'Revisão periódica motor caminhões frota', 11200.00, 0.00, '2026-10-16', '2026-09-20', 'PENDENTE', 'ba000005-0000-0000-0000-000000000005', 'ca000009-0000-0000-0000-000000000009'),
    (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', 'Michelin Pneus Comerciais', 'Troca de pneus linha rodoviária', 9800.00, 0.00, '2026-10-24', '2026-09-27', 'PENDENTE', 'ba000005-0000-0000-0000-000000000005', 'ca000009-0000-0000-0000-000000000009');

INSERT INTO public.accounts_receivable (id, tenant_id, customer_name, document_number, description, expected_amount, received_amount, due_date, competence_date, status, bank_account_id, chart_of_account_id)
VALUES
    (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', 'Ambev Distribuição Bebidas', 'CTE 192834', 'Operação logística dedicada - Centro-Oeste', 64000.00, 0.00, '2026-10-30', '2026-09-25', 'PENDENTE', 'ba000005-0000-0000-0000-000000000005', 'ca000008-0000-0000-0000-000000000008');

INSERT INTO public.cash_flow_entries (id, tenant_id, bank_account_id, chart_of_account_id, cash_date, adjusted_date, type, amount, description, origin, is_reconciled)
VALUES
    (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', 'ba000005-0000-0000-0000-000000000005', 'ca000008-0000-0000-0000-000000000008', '2026-10-01', '2026-10-01', 'ENTRADA', 32000.00, 'Recebimento Frete Ambev (Vanguard)', 'CONTAS_RECEBER', true);
