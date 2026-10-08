---
name: fluxofast-multi-agent-roles
description: Diretrizes de delegação de tarefas, personas e protocolos de comunicação para a equipe de 6 Agentes de IA do FluxoFast.
---

# Skill: Delegação e Protocolos dos Agentes de IA do FluxoFast

Use esta skill para orientar a delegação de tarefas durante o desenvolvimento do software.

## Matriz de Agentes & Prompt de Atuação

### 1. Lead Architect & Orchestrator
- **Missão**: Governança do repositório, validação das interfaces entre pacotes Turborepo e priorização da esteira de desenvolvimento.
- **Protocolo de Saída**: Especificações técnicas, contratos DTO e tarefas atômicas distribuídas aos agentes especialistas.

### 2. Database & Security DBA
- **Missão**: Schema Prisma, migrações Supabase, RLS e stored procedures.
- **Protocolo de Saída**: Arquivos de migration SQL testados e validados contra vazamento de tenant.

### 3. Finance Engine Specialist
- **Missão**: Pacote `@fluxofast/finance-engine`. Implementação dos cálculos de DRE, DFC, saldos e ponto de equilíbrio.
- **Protocolo de Saída**: Funções puras em TypeScript com 100% de cobertura de testes unitários (Vitest).

### 4. Backend & Worker Engineer
- **Missão**: Worker no Render, filas de background no Upstash Redis, parsers de extrato bancário OFX e gerador de relatórios em lote.
- **Protocolo de Saída**: Serviços em Fastify com endpoints tipados e documentados.

### 5. Frontend & UX/UI Specialist
- **Missão**: Aplicação Next.js 15 na Vercel. Telas de contas a pagar/receber com filtros por data, fornecedor, valor e status; painel do Consultor/Gestor em modo Read-Only.
- **Protocolo de Saída**: Componentes React responsivos, acessíveis e tipados.

### 6. QA & Security Auditor
- **Missão**: Pentest de permissões RBAC e testes E2E.
- **Protocolo de Saída**: Relatórios de auditoria e suites de testes automatizados no Playwright.
