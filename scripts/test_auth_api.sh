#!/usr/bin/env bash
set -e

echo "=== 1. TESTE CHECK EMAIL (PRIMEIRO ACESSO) ==="
curl -s -X POST http://localhost:3002/api/auth/check \
  -H "Content-Type: application/json" \
  -d '{"email":"cliente@mci.com.br"}'
echo ""

echo "=== 2. TESTE CHECK EMAIL DESCONHECIDO (DEVE FALHAR WHITELIST) ==="
curl -s -X POST http://localhost:3002/api/auth/check \
  -H "Content-Type: application/json" \
  -d '{"email":"desconhecido@empresa.com.br"}'
echo ""

echo "=== 3. TESTE CADASTRAR SENHA NO PRIMEIRO ACESSO ==="
curl -s -X POST http://localhost:3002/api/auth/register-password \
  -H "Content-Type: application/json" \
  -d '{"email":"cliente@mci.com.br","password":"MinhaSenha@2026","confirmPassword":"MinhaSenha@2026"}'
echo ""

echo "=== 4. TESTE CHECK EMAIL NOVAMENTE (AGORA DEVE RECONHECER SENHA CADASTRADA) ==="
curl -s -X POST http://localhost:3002/api/auth/check \
  -H "Content-Type: application/json" \
  -d '{"email":"cliente@mci.com.br"}'
echo ""

echo "=== 5. TESTE LOGIN COM SENHA CORRETA ==="
curl -s -X POST http://localhost:3002/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"cliente@mci.com.br","password":"MinhaSenha@2026"}'
echo ""

echo "=== 6. TESTE LOGIN COM SENHA INCORRETA (DEVE RECUSAR) ==="
curl -s -X POST http://localhost:3002/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"cliente@mci.com.br","password":"senha_errada"}'
echo ""

echo "=== 7. TESTE RESET DEMO (PARA TESTES DO USUÁRIO NO NAVEGADOR) ==="
curl -s -X POST http://localhost:3002/api/auth/reset-demo \
  -H "Content-Type: application/json"
echo ""

echo "=== 8. CHECK APÓS RESET (DEVE ESTAR EM PRIMEIRO ACESSO NOVAMENTE) ==="
curl -s -X POST http://localhost:3002/api/auth/check \
  -H "Content-Type: application/json" \
  -d '{"email":"cliente@mci.com.br"}'
echo ""
