# FluxoFast 2026: Manual de Criação e Provisionamento de Usuários

Este manual orienta o **desenvolvedor e administrador** sobre como provisionar novos usuários para acessar a plataforma **FluxoFast**.

---

## 1. Como Funciona a Segurança de Acesso (Whitelist Estrita)

A plataforma opera com **cadastro fechado e controlado**:
- **Nenhum usuário externo consegue se auto-cadastrar.**
- Para acessar o sistema, o e-mail do usuário **precisa obrigatoriamente estar registrado previamente** na tabela `allowed_users` pelo desenvolvedor.
- O Supabase Auth conta com o trigger PostgreSQL `handle_new_user_whitelist`:
  - Se um e-mail não autorizado solicitar acesso, a requisição é **bloqueada imediatamente**.
  - Se o e-mail estiver na Whitelist, o Supabase envia o **Magic Link seguro** (login sem senha) e vincula o perfil ao respectivo papel e empresa (`tenant_id`).

---

## 2. Os Três Perfis de Acesso & Suas Regras

| Papel (`role`) | Escopo de Visão | Permissões | Como Cadastrar |
| :--- | :--- | :--- | :--- |
| **`CLIENTE`** | Dados exclusivos da sua empresa (`tenant_id`). | **Uso Total (CRUD)**: Cadastra, edita, exclui e efetua baixas com conciliação automática. | Criar o `tenant` da empresa e cadastrar o usuário vinculado ao `tenant_id`. |
| **`CONSULTOR`** | Clientes atribuídos à sua carteira (`consultant_clients`). | **Somente Leitura (Read-Only)**: Visualização de relatórios, DFC e extratos. Não possui botões de inclusão/edição. | Cadastrar com role `CONSULTOR` (`tenant_id = NULL`) e inserir os vínculos na tabela `consultant_clients`. |
| **`GESTOR`** | Todos os clientes da base da plataforma. | **Somente Leitura (Read-Only)**: Visão global analítica com switcher de todos os clientes. | Cadastrar com role `GESTOR` (`tenant_id = NULL`). |

---

## 3. Método 1: Provisionamento Rápido via Script CLI (Recomendado)

Disponibilizamos um script TypeScript automatizado em `scripts/provision_user.ts`.

### 3.1 Criar Usuário do Tipo CLIENTE
Cria automaticamente a empresa (se ainda não existir) e autoriza o usuário:
```bash
# Executar a partir da raiz do projeto
pnpm tsx scripts/provision_user.ts \
  --email=financeiro@mci.com.br \
  --name="Carlos Silva" \
  --role=CLIENTE \
  --empresa="MCI Automação & Química Ltda"
```

### 3.2 Criar Usuário do Tipo CONSULTOR
```bash
pnpm tsx scripts/provision_user.ts \
  --email=consultor.joao@assessoria.com.br \
  --name="João Consultor" \
  --role=CONSULTOR
```

### 3.3 Criar Usuário do Tipo GESTOR (Visão Global)
```bash
pnpm tsx scripts/provision_user.ts \
  --email=diretoria@fluxofast.com.br \
  --name="Diretoria Geral" \
  --role=GESTOR
```

---

## 4. Método 2: Provisionamento Direto via SQL (Supabase Studio ou pgAdmin)

Você pode executar os comandos SQL abaixo diretamente no **SQL Editor** do Supabase ou via qualquer cliente PostgreSQL conectado ao banco:

### 4.1 Cenário A: Cadastrar uma Nova Empresa e seu Usuário CLIENTE

```sql
-- 1. Cria a nova empresa (Tenant)
INSERT INTO public.tenants (id, company_name, trade_name, document_cnpj)
VALUES (
    gen_random_uuid(),
    'MCI Automação & Química Ltda',
    'MCI Automação',
    '12.345.678/0001-90'
)
RETURNING id; -- Copie o ID gerado, ex: 'a1b2c3d4-0000-0000-0000-000000000001'

-- 2. Adiciona o usuário na Whitelist vinculado à empresa criada
INSERT INTO public.allowed_users (email, full_name, role, tenant_id)
VALUES (
    'financeiro@mci.com.br',
    'Carlos Silva',
    'CLIENTE',
    'a1b2c3d4-0000-0000-0000-000000000001' -- ID do tenant acima
);
```

---

### 4.2 Cenário B: Cadastrar um CONSULTOR e Associar suas Empresas

O Consultor atende múltiplos clientes. Seu cadastro possui duas etapas:

```sql
-- 1. Adiciona o Consultor na Whitelist
INSERT INTO public.allowed_users (email, full_name, role, tenant_id)
VALUES (
    'consultor@assessoria.com.br',
    'Mariana Consultora',
    'CONSULTOR',
    NULL -- Consultor não tem tenant fixo
);

-- 2. Após o primeiro login da Consultora (ou informando seu ID em public.profiles),
-- vincule os clientes autorizados na tabela consultant_clients:
INSERT INTO public.consultant_clients (consultant_id, tenant_id)
VALUES 
    -- Substitua pelos UUIDs do perfil da consultora e dos clientes
    ('UUID_DA_CONSULTORA', 'UUID_CLIENTE_1'),
    ('UUID_DA_CONSULTORA', 'UUID_CLIENTE_2');
```

---

### 4.3 Cenário C: Cadastrar um GESTOR (Acesso a Todos os Clientes)

O Gestor não necessita de vínculo manual com clientes, pois o RLS libera a leitura de todos os tenants automaticamente:

```sql
INSERT INTO public.allowed_users (email, full_name, role, tenant_id)
VALUES (
    'gestor@holding.com.br',
    'Roberto Gestor',
    'GESTOR',
    NULL
);
```

---

### 4.4 Consultas Úteis de Administração

```sql
-- Listar todos os usuários permitidos e suas respectivas empresas
SELECT 
    au.email,
    au.full_name,
    au.role,
    t.company_name AS empresa_vinculada,
    au.created_at
FROM public.allowed_users au
LEFT JOIN public.tenants t ON au.tenant_id = t.id
ORDER BY au.created_at DESC;

-- Revogar acesso de um usuário (basta remover da whitelist)
DELETE FROM public.allowed_users WHERE email = 'usuario@antigo.com.br';
```

---

## 5. Como o Usuário Acessa a Plataforma (Fluxo do Usuário Final)

1. **Acesso ao Sistema**:
   - Em ambiente local Docker: `http://localhost:3002`
   - Em produção: `https://seu-dominio.vercel.app`
2. **Solicitação do Magic Link**:
   - O usuário digita seu e-mail cadastrado no campo **"E-mail Corporativo Autorizado"**.
   - Clica no botão **"Receber Magic Link de Acesso"**.
3. **Validação & E-mail**:
   - O sistema valida a presença do e-mail na tabela `allowed_users`.
   - Se autorizado, um link seguro de uso único é enviado para a caixa postal do usuário.
4. **Entrada no Dashboard**:
   - O usuário clica no link e é redirecionado diretamente para `/dashboard`.
   - A interface carrega automaticamente o papel (`Cliente`, `Consultor` ou `Gestor`), aplicando as permissões correspondentes:
     - **Clientes**: Acesso total para criar contas a pagar, receber, baixar títulos e consultar a DRE.
     - **Consultores**: Modo Somente Leitura ativo, telas de inclusão bloqueadas e barra superior com switcher para alternar entre os seus clientes.
     - **Gestores**: Modo Somente Leitura ativo com switcher global de todos os clientes.

---

## 6. Atalhos Rápidos para Demonstração e Homologação Local

Para testar visualmente o comportamento da interface de cada um dos três perfis no container local (`http://localhost:3002`), utilize os parâmetros diretos de visualização:

- **Visão do Cliente (Uso Total)**:
  `http://localhost:3002/dashboard?role=CLIENTE`
- **Visão do Consultor (Somente Leitura + Switcher de Clientes Atribuídos)**:
  `http://localhost:3002/dashboard?role=CONSULTOR`
- **Visão do Gestor (Somente Leitura + Switcher Global)**:
  `http://localhost:3002/dashboard?role=GESTOR`
