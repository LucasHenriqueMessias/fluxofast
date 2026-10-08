import { FlowType, CostClassification } from '@fluxofast/types';

export interface CashTransaction {
  id: string;
  amount: number;
  flowType: FlowType;
  dreGroup: string;
  classification: CostClassification;
  isFixedCost: boolean;
  cashDate: string; // YYYY-MM-DD
}

export interface DRELineItem {
  code: string;
  name: string;
  group: string;
  amount: number;
  verticalAnalysisPercent: number; // AV%
  horizontalAnalysisPercent?: number; // AH%
}

export interface DRECalculationResult {
  year: number;
  month?: number;
  // Principais Agrupamentos
  grossRevenue: number;         // 1. Receita Operacional
  deductions: number;           // 2. Deduções (DAS)
  netRevenue: number;           // 3. Receita Líquida (1 - 2)
  cmv: number;                  // 4. CMV / Custos Diretos
  contributionMargin: number;   // 5. Margem de Contribuição (3 - 4)
  adminExpenses: number;        // 6. Despesas Administrativas (Fixas)
  rhExpenses: number;           // 7. Despesas RH (Fixas)
  operationalExpenses: number;  // 8. Despesas Operacionais
  salesExpenses: number;        // 9. Despesas de Vendas
  marketingExpenses: number;    // 10. Despesas de Marketing
  totalGeneralExpenses: number; // 11. Total Despesas Gerais (6 + 7 + 8 + 9 + 10)
  ebitda: number;               // 12. Resultado Operacional (5 - 11)
  financialExpenses: number;    // 13. Despesas Financeiras
  nonOperationalRevenue: number;// 14. Receitas Não-Operacionais
  loans: number;                // 15. Empréstimos
  investments: number;          // 16. Investimentos e Aquisições
  netProfitPreWithdrawal: number;// 17. Lucro Líquido Pré-Retiradas
  partnerWithdrawals: number;   // 18. Retirada de Sócios
  netProfitFinal: number;       // 19. Lucro Líquido Final / Geração de Caixa

  // Indicadores Gerenciais de Ponto de Equilíbrio
  fixedCostsTotal: number;
  contributionMarginRatio: number; // MC / Receita Líquida
  breakEvenPoint: number;          // PEC = Custos Fixos / MC Ratio
}

/**
 * Calcula a DRE Gerencial de Caixa (DFC) a partir de uma lista de transações realizadas.
 */
export function calculateDRE(transactions: CashTransaction[], year: number, month?: number): DRECalculationResult {
  // Filtra pelo período se fornecido
  const filtered = transactions.filter(t => {
    const d = new Date(t.cashDate);
    const matchYear = d.getUTCFullYear() === year;
    const matchMonth = month !== undefined ? (d.getUTCMonth() + 1) === month : true;
    return matchYear && matchMonth;
  });

  let grossRevenue = 0;
  let deductions = 0;
  let cmv = 0;
  let adminExpenses = 0;
  let rhExpenses = 0;
  let operationalExpenses = 0;
  let salesExpenses = 0;
  let marketingExpenses = 0;
  let financialExpenses = 0;
  let nonOperationalRevenue = 0;
  let loans = 0;
  let investments = 0;
  let partnerWithdrawals = 0;
  let fixedCostsTotal = 0;

  for (const t of filtered) {
    const val = Math.abs(t.amount);
    const group = (t.dreGroup || '').toUpperCase().trim();

    if (t.isFixedCost) {
      fixedCostsTotal += val;
    }

    switch (group) {
      case 'RECEITA OPERACIONAL':
      case 'RECEITA_OPERACIONAL':
        grossRevenue += val;
        break;
      case 'DEDUÇÃO DE RECEITA BRUTA':
      case 'DEDUCAO_RECEITA_BRUTA':
        deductions += val;
        break;
      case 'CMV':
      case 'CMV / CPV / CSV':
        cmv += val;
        break;
      case 'DESPESA ADMINISTRATIVA':
      case 'DESPESAS ADMINISTRATIVAS':
      case 'DESPESA_ADMINISTRATIVA':
        adminExpenses += val;
        break;
      case 'DESPESA RH':
      case 'DESPESAS RH':
      case 'DESPESA_RH':
        rhExpenses += val;
        break;
      case 'DESPESA OPERACIONAL':
      case 'DESPESAS OPERACIONAIS':
      case 'DESPESA_OPERACIONAL':
        operationalExpenses += val;
        break;
      case 'DESPESA DE VENDA':
      case 'DESPESAS DE VENDAS':
      case 'DESPESA_VENDA':
        salesExpenses += val;
        break;
      case 'DESPESA DE MARKETING':
      case 'DESPESAS DE MARKETING':
      case 'DESPESA_MARKETING':
        marketingExpenses += val;
        break;
      case 'DESPESA FINANCEIRA':
      case 'DESPESAS FINANCEIRAS':
      case 'DESPESA_FINANCEIRA':
        financialExpenses += val;
        break;
      case 'RECEITA NÃO-OPERACIONAL':
      case 'RECEITAS NÃO-OPERACIONAIS':
      case 'RECEITA_NAO_OPERACIONAL':
        nonOperationalRevenue += val;
        break;
      case 'EMPRÉSTIMOS':
      case 'EMPRESTIMOS':
        loans += val;
        break;
      case 'INVESTIMENTOS E AQUISIÇÕES':
      case 'INVESTIMENTOS_AQUISICOES':
        investments += val;
        break;
      case 'RETIRADA SÓCIOS':
      case 'RETIRADA DE SÓCIOS':
      case 'RETIRADA_SOCIOS':
        partnerWithdrawals += val;
        break;
      default:
        // Caso não mapeado explicitamente
        break;
    }
  }

  const netRevenue = grossRevenue - deductions;
  const contributionMargin = netRevenue - cmv;
  const totalGeneralExpenses = adminExpenses + rhExpenses + operationalExpenses + salesExpenses + marketingExpenses;
  const ebitda = contributionMargin - totalGeneralExpenses;
  const netProfitPreWithdrawal = ebitda - financialExpenses + nonOperationalRevenue - loans - investments;
  const netProfitFinal = netProfitPreWithdrawal - partnerWithdrawals;

  const contributionMarginRatio = netRevenue > 0 ? contributionMargin / netRevenue : 0;
  const breakEvenPoint = contributionMarginRatio > 0 ? fixedCostsTotal / contributionMarginRatio : 0;

  return {
    year,
    month,
    grossRevenue,
    deductions,
    netRevenue,
    cmv,
    contributionMargin,
    adminExpenses,
    rhExpenses,
    operationalExpenses,
    salesExpenses,
    marketingExpenses,
    totalGeneralExpenses,
    ebitda,
    financialExpenses,
    nonOperationalRevenue,
    loans,
    investments,
    netProfitPreWithdrawal,
    partnerWithdrawals,
    netProfitFinal,
    fixedCostsTotal,
    contributionMarginRatio,
    breakEvenPoint
  };
}
