---
name: fluxofast-security-sentinel
description: Especialista em Arquitetura de Segurança, Criptografia de Senhas, Prevenção de Escalação de Privilégios (Bypass de URL) e Validação de Sessão Criptográfica (Zero Trust).
---

# FluxoFast Security Sentinel: Diretrizes de Segurança Inviolável

Esta skill define as regras obrigatórias de segurança cibernética e controle de acesso no FluxoFast:

## 1. Princípio Zero Trust para Parâmetros de URL
- **NUNCA confiar em parâmetros de consulta (`?role=...`, `?tenantId=...`, `?email=...`)** para autorizar privilégios, alterar papéis de usuário ou alternar dados de empresa.
- Parâmetros de URL são manipuláveis por qualquer cliente e representam um vetor crítico de **Escalação de Privilégios (OWASP Broken Access Control - A01)**.
- O papel (`role`), identidade do usuário (`id`, `email`) e empresa primária (`tenant_id`) **DEVEM ser extraídos exclusivamente de um Token de Sessão Criptográfico (JWT assinado com HMAC-SHA256)** armazenado em Cookie `httpOnly`, `secure`, `sameSite=lax`.
- Se um usuário `CLIENTE` tentar passar `?role=GESTOR` na URL, o sistema backend e o middleware devem **ignorar solenemente o parâmetro**, forçando o papel legítimo `CLIENTE` do token criptográfico.
- Se um usuário tentar passar um `tenantId` que não lhe pertence, o backend deve responder imediatamente com **HTTP 403 Forbidden**.

## 2. Padrão de Criptografia de Senhas (Hashes, Salts e Cost Rounds)
- **Algoritmo**: Bcrypt (`$2b$` ou `$2a$`).
- **Cost Rounds**: Mínimo de **12 rounds** (padrão OWASP para resistência a ataques de força bruta e GPU cluster cracking).
- **Salt**: Geração de salt criptográfico aleatório único por senha via gerador CSPRNG (`bcrypt.genSalt(12)`).
- **Nunca salvar texto plano**: Nenhuma senha em texto puro pode trafegar além do payload de entrada da requisição inicial ou ser registrada em logs (`console.log`, traces, etc.).

## 3. Gestão de Sessão & Cookies Seguros
- **Cookie Name**: `fluxofast_session`
- **Atributos Mandatórios**:
  - `httpOnly: true` (impede leitura via JavaScript/XSS).
  - `secure: true` em ambiente de produção (transmissão somente via HTTPS).
  - `sameSite: 'lax'` (proteção contra Cross-Site Request Forgery - CSRF).
  - `path: '/'`
  - `maxAge: 7 dias`
- **Validação de Integridade**:
  - Assinatura com chave secreta (`JWT_SECRET` / `SESSION_SECRET`).
  - Tokens adulterados devem ser imediatamente descartados com invalidação de sessão e redirecionamento para o login.

## 4. Regras de RBAC (Controle de Acesso Baseado em Papel)
- **CLIENTE**:
  - Restrito estritamente ao `tenant_id` registrado no seu perfil.
  - Impossibilidade de visualização ou mutação em qualquer outro tenant.
  - Não possui seletor de empresa (vinculado 1:1 à sua empresa).
- **CONSULTOR**:
  - Modo **Strict Read-Only** (Somente Leitura).
  - Pode navegar unicamente entre os tenants autorizados na tabela `consultant_clients`.
  - Operações de escrita (`POST`, `PUT`, `DELETE`, liquidação de títulos) são barradas com `HTTP 403`.
- **GESTOR**:
  - Modo **Strict Read-Only** (Somente Leitura).
  - Acesso analítico a todos os tenants.
  - Bloqueio de mutação ou conciliação em qualquer empresa.
