---
name: fluxofast-finance-rules
description: Regras contábeis, fórmulas do DRE/DFC de Caixa, Ponto de Equilíbrio, Análise Vertical e Horizontal extraídas do FLUXO DE CAIXA 2026 para o FluxoFast.
---

# Skill: Regras Financeiras e Contábeis do FluxoFast

Use esta skill para implementar, testar ou auditar cálculos no pacote `@fluxofast/finance-engine`.

## 1. Hierarquia da DRE de Caixa (19 Níveis Oficiais)
1. **RECEITA OPERACIONAL** (`(+) REC`): Vendas de produtos, peças, equipamentos e serviços.
2. **DEDUÇÃO DE RECEITA BRUTA** (`(-) DED`): Impostos diretos e DAS.
3. **RECEITA LÍQUIDA** (`(=) REC_LIQ`): `(1) - (2)`.
4. **CMV / CPV / CSV** (`(-) CMV`): Fornecedores diretos, insumos, combustíveis técnicos e salários técnicos operacionais.
5. **MARGEM DE CONTRIBUIÇÃO** (`(=) MC`): `(3) - (4)`.
6. **DESPESAS ADMINISTRATIVAS** (`(-) F`): Água, aluguel, consultoria, contabilidade, energia, internet, softwares, etc.
7. **DESPESAS RH** (`(-) F`): Pró-labore, salários administrativos, benefícios, FGTS, INSS, férias/13º.
8. **DESPESAS OPERACIONAIS** (`(-) OPER`): Manutenção de veículos, pedágios.
9. **DESPESAS DE VENDAS** (`(-) VEND`): Fretes e comissões.
10. **DESPESAS DE MARKETING** (`(-) MKT`): Marketing institucional, agência, tráfego pago.
11. **TOTAL DESPESAS GERAIS**: `(6) + (7) + (8) + (9) + (10)`.
12. **RESULTADO OPERACIONAL (EBITDA DE CAIXA)**: `(5) - (11)`.
13. **DESPESAS FINANCEIRAS** (`(-) FIN`): Tarifas bancárias, IOF, juros bancários.
14. **RECEITAS NÃO-OPERACIONAIS** (`(+) RNO`): Rendimentos de aplicação, aportes.
15. **EMPRÉSTIMOS**: Pagamentos e amortizações financeiras.
16. **INVESTIMENTOS E AQUISIÇÕES** (`(-) INV`): Consórcios, veículos e máquinas.
17. **LUCRO LÍQUIDO PRÉ-RETIRADAS**: `(12) - (13) + (14) - (15) - (16)`.
18. **RETIRADA DE SÓCIOS** (`(-) RET`): Distribuição de lucros e retiradas extraordinárias de sócios.
19. **LUCRO LÍQUIDO FINAL / GERAÇÃO LÍQUIDA DE CAIXA**: `(17) - (18)`.

## 2. Ponto de Equilíbrio & Indicadores de Performance
- **Custos Fixos ($CF$)**: Toda conta marcada com classificação `F` (Despesas Administrativas + RH + Custos Fixos Operacionais e de Marketing).
- **Margem de Contribuição Percentual ($MC\%$)**: $\frac{\text{Margem de Contribuição}}{\text{Receita Líquida}}$.
- **Ponto de Equilíbrio Contábil ($PEC$)**: $\frac{CF}{MC\%}$.
- **Ponto de Equilíbrio Econômico ($PEE$)**: $\frac{CF + \text{Retirada Mínima dos Sócios}}{MC\%}$.
- **Análise Vertical ($AV\%$)**: $\frac{\text{Valor da Linha}}{\text{Receita Líquida}} \times 100$.
- **Análise Horizontal ($AH\%$)**: $\frac{\text{Valor Mês Atual} - \text{Valor Mês Anterior}}{\text{Valor Mês Anterior}} \times 100$.
