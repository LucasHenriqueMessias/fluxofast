---
name: fluxofast-rls-security
description: Regras de segurança de dados no Supabase, políticas de Row Level Security (RLS), Whitelist de e-mails para Magic Link e Stored Procedures atômicas para o FluxoFast.
---

# Skill: Segurança de Dados & Row Level Security (Supabase / PostgreSQL)

Use esta skill para gerenciar a segurança e isolamento multi-tenant da plataforma.

## 1. Whitelist Estrita no Supabase Auth
- Nenhum usuário pode se registrar ou logar por Magic Link a menos que seu e-mail conste em `public.allowed_users`.
- Um Trigger `BEFORE INSERT ON auth.users` valida o e-mail contra `allowed_users`. Se não existir, emite exceção que aborta o envio do token/magic link.

## 2. Regras de Políticas RLS
1. **CLIENTE**:
   - `SELECT`, `INSERT`, `UPDATE`, `DELETE` restritos a `tenant_id = auth.user_tenant_id()`.
2. **CONSULTOR**:
   - `SELECT` permitido apenas para tenants mapeados em `consultant_clients` para o seu `auth.uid()`.
   - `INSERT`, `UPDATE`, `DELETE` **bloqueados** (retorna false nas políticas RLS).
3. **GESTOR**:
   - `SELECT` irrestrito sobre qualquer tenant.
   - `INSERT`, `UPDATE`, `DELETE` **bloqueados** (retorna false nas políticas RLS).

## 3. Conciliação Bancária Atômica (Stored Procedure)
Ao liquidar contas a pagar ou contas a receber:
- A operação DEVE ser executada via transação atômica ou função PostgreSQL (`execute_payable_reconciliation`).
- O lançamento correspondente no fluxo de caixa deve ser criado com `is_reconciled = true`.
- O saldo bancário atual (`current_balance`) em `bank_accounts` deve ser debitado/creditado de forma atômica no banco.
