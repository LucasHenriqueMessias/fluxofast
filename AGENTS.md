# FluxoFast: Diretrizes de Governança e Regras dos Agentes de IA

Este repositório adota uma **Arquitetura de Desenvolvimento Orientada a Multi-Agentes de IA**.
Cada agente possui especialidade e responsabilidades bem delineadas:

## 1. Princípios Inegociáveis do Projeto
1. **Segurança Multi-Tenant Absoluta**:
   - Nenhum dado de um `tenant_id` pode vazar ou ser acessado por outro tenant.
   - Toda consulta no banco deve obrigatoriamente respeitar as políticas de Row Level Security (RLS) do Supabase ou incluir o filtro explícito do tenant ativo.
2. **Controle de Acesso Restritivo (RBAC)**:
   - **CLIENTE**: Acesso total ao seu respectivo tenant (CRUD).
   - **CONSULTOR**: Modo **Somente Leitura (Read-Only)** nos tenants aos quais foi associado. NUNCA exibir botões ou permitir chamadas de inclusão, edição ou exclusão.
   - **GESTOR**: Modo **Somente Leitura (Read-Only)** em **todos** os tenants da plataforma.
   - **WHITELIST**: Somente usuários com e-mail presente na tabela `allowed_users` podem autenticar via Magic Link. Novos usuários são criados unicamente pelo desenvolvedor/administrador.
3. **Conciliação Bancária Atômica**:
   - A liquidação de títulos no Contas a Pagar ou Contas a Receber deve acionar atomicamente o lançamento no Fluxo de Caixa (`is_reconciled = true`) e atualizar o saldo da conta bancária de forma transacional (ACID).
4. **Precisão Matemática Financeira**:
   - Os cálculos da DRE de Caixa (DFC), Margem de Contribuição, Análise Vertical (AV%), Análise Horizontal (AH%) e Ponto de Equilíbrio devem seguir com exatidão o motor contábil formalizado em `@fluxofast/finance-engine`.

## 2. Divisão de Papéis dos Multi-Agentes
- **Agente 1: Lead Architect & Orchestrator**: Gerencia pipelines Turborepo, pacotes compartilhados e contratos de interface.
- **Agente 2: Database & Security DBA**: Gerencia schema Prisma, migrations SQL no Supabase, triggers de whitelist e políticas RLS.
- **Agente 3: Finance Engine Specialist**: Desenvolve e testa os cálculos financeiros e lógica de conciliação atômica no pacote `@fluxofast/finance-engine`.
- **Agente 4: Backend & Worker Engineer**: Desenvolve o worker no Render, rotinas de importação de extratos bancários (OFX/CSV) e cache com Upstash Redis.
- **Agente 5: Frontend & UX/UI Specialist**: Desenvolve a aplicação web no Vercel (Next.js 15, Tailwind, Data Tables com múltiplos filtros, bloqueio visual para consultores/gestores).
- **Agente 6: QA & Security Auditor**: Realiza auditorias de RLS, testes E2E de permissões e validação cruzada dos demonstrativos financeiros.
