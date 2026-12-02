# FluxoFast: Diretrizes de Governança e Regras dos Agentes de IA

Este repositório adota uma **Arquitetura de Desenvolvimento Orientada a Multi-Agentes de IA**.
Cada agente possui especialidade e responsabilidades bem delineadas:

## 1. Princípios Inegociáveis do Projeto
1. **Segurança Multi-Tenant Absoluta & Zero Trust de URL**:
   - Nenhum dado de um `tenant_id` pode vazar ou ser acessado por outro tenant.
   - **Parâmetros de URL (`?role=...`, `?tenantId=...`, `?email=...`) NUNCA podem ser usados para concessão de permissões.**
   - Toda identidade, papel e tenant autorizado devem ser verificados via **Token de Sessão Criptográfico (JWT / Cookie HttpOnly)**.
   - Qualquer tentativa de manipular a URL para alterar o papel de `CLIENTE` para `GESTOR` é sumariamente anulada pelo sistema, forçando a identidade legítima do token.
2. **Criptografia de Senhas com Hashes, Salts e Cost Rounds**:
   - Utilização mandante de Bcrypt com **12 cost rounds** e salt criptográfico individual único por usuário.
   - Proibição de armazenamento ou tráfego de senhas em texto puro.
3. **Controle de Acesso Restritivo (RBAC)**:
   - **CLIENTE**: Acesso total ao seu respectivo tenant (CRUD). Não possui seletor para trocar de empresa.
   - **CONSULTOR**: Modo **Somente Leitura (Read-Only)** nos tenants aos quais foi associado em `consultant_clients`. NUNCA permitir inclusão, edição, exclusão ou baixa.
   - **GESTOR**: Modo **Somente Leitura (Read-Only)** em todas as empresas.
   - **WHITELIST**: Somente usuários pré-cadastrados na tabela `allowed_users` pelo desenvolvedor/administrador podem acessar.
4. **Conciliação Bancária Atômica**:
   - A liquidação de títulos no Contas a Pagar ou Contas a Receber deve acionar atomicamente o lançamento no Fluxo de Caixa (`is_reconciled = true`) e atualizar o saldo da conta bancária de forma transacional (ACID).
5. **Precisão Matemática Financeira**:
   - Os cálculos da DRE de Caixa (DFC), Margem de Contribuição, Análise Vertical (AV%), Análise Horizontal (AH%) e Ponto de Equilíbrio devem seguir com exatidão o motor contábil formalizado em `@fluxofast/finance-engine`.

## 2. Divisão de Papéis dos Multi-Agentes
- **Agente 1: Lead Architect & Orchestrator**: Gerencia pipelines Turborepo, pacotes compartilhados e contratos de interface.
- **Agente 2: Security Sentinel (Especialista em Segurança & Criptografia)**:
  - Responsável por garantir que nenhuma validação dependa de parâmetros de URL.
  - Implementa tokens de sessão assinados (JWT) com Cookies HttpOnly.
  - Gerencia rotinas de hashing com salts dinâmicos e 12 rounds de custo (Bcrypt).
  - Bloqueia tentativas de escalação de privilégios (Bypass de URL) e acesso cruzado entre empresas.
- **Agente 3: Database & Security DBA**: Gerencia schema Prisma, migrations SQL no Supabase, triggers de whitelist e políticas RLS.
- **Agente 4: Finance Engine Specialist**: Desenvolve e testa os cálculos financeiros e lógica de conciliação atômica no pacote `@fluxofast/finance-engine`.
- **Agente 5: Backend & Worker Engineer**: Desenvolve o worker no Render, rotinas de importação de extratos bancários (OFX/CSV) e cache com Upstash Redis.
- **Agente 6: Frontend & UX/UI Specialist**: Desenvolve a aplicação web no Vercel (Next.js 15, Tailwind, Data Tables com múltiplos filtros, bloqueio visual para consultores/gestores).
- **Agente 7: QA & Security Auditor**: Realiza auditorias de RLS, testes E2E de permissões e validação cruzada dos demonstrativos financeiros.
