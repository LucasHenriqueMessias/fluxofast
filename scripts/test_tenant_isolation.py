import urllib.request
import json

emails = [
    "cliente@mci.com.br",
    "cliente@alpha.com.br",
    "consultor@assessoria.com.br",
    "gestor@fluxofast.com.br"
]

print("=== 1. TESTE DE TENANTS VISÍVEIS POR USUÁRIO ===")
for email in emails:
    url = f"http://localhost:3002/api/user/tenants?email={email}"
    res = json.loads(urllib.request.urlopen(url).read().decode())
    tenants = [t["trade_name"] for t in res["tenants"]]
    print(f"[{res['user']['role']}] {email} -> Tenants: {tenants}")

print("\n=== 2. TESTE DE DADOS FINANCEIROS ISOLADOS ===")
mci_id = "11111111-1111-1111-1111-111111111111"
alpha_id = "22222222-2222-2222-2222-222222222222"

mci_data = json.loads(urllib.request.urlopen(f"http://localhost:3002/api/financial/data?tenantId={mci_id}&email=cliente@mci.com.br").read().decode())
print(f"MCI (Carlos):")
print(f"  - Bancos: {[b['bank_name'] for b in mci_data['bankAccounts']]}")
print(f"  - Fornecedores a pagar: {[p['supplier_name'] for p in mci_data['payables']]}")
print(f"  - Clientes a receber: {[r['customer_name'] for r in mci_data['receivables']]}")

alpha_data = json.loads(urllib.request.urlopen(f"http://localhost:3002/api/financial/data?tenantId={alpha_id}&email=cliente@alpha.com.br").read().decode())
print(f"\nAlpha (Fernanda):")
print(f"  - Bancos: {[b['bank_name'] for b in alpha_data['bankAccounts']]}")
print(f"  - Fornecedores a pagar: {[p['supplier_name'] for p in alpha_data['payables']]}")
print(f"  - Clientes a receber: {[r['customer_name'] for r in alpha_data['receivables']]}")

print("\n=== 3. TESTE DE BLOQUEIO CROSS-TENANT ===")
try:
    urllib.request.urlopen(f"http://localhost:3002/api/financial/data?tenantId={alpha_id}&email=cliente@mci.com.br")
    print("ERRO: Carlos conseguiu acessar Alpha!")
except urllib.error.HTTPError as e:
    print(f"Sucesso: Carlos bloqueado ao tentar ver Alpha -> HTTP {e.code}: {json.loads(e.read().decode())['message']}")
