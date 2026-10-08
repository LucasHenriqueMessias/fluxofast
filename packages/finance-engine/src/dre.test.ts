import { describe, it, expect } from 'vitest';
import { calculateDRE, CashTransaction } from './dre';

describe('Finance Engine - calculateDRE', () => {
  it('calcula corretamente a DRE de Caixa e Margem de Contribuição', () => {
    const transactions: CashTransaction[] = [
      // 1. Receita Operacional
      {
        id: '1',
        amount: 100000,
        flowType: 'ENTRADA',
        dreGroup: 'RECEITA OPERACIONAL',
        classification: 'REC',
        isFixedCost: false,
        cashDate: '2026-03-10'
      },
      // 2. Deduções (DAS)
      {
        id: '2',
        amount: -6000,
        flowType: 'SAIDA',
        dreGroup: 'DEDUÇÃO DE RECEITA BRUTA',
        classification: 'DED',
        isFixedCost: false,
        cashDate: '2026-03-15'
      },
      // 4. CMV
      {
        id: '3',
        amount: -34000,
        flowType: 'SAIDA',
        dreGroup: 'CMV',
        classification: 'CMV',
        isFixedCost: false,
        cashDate: '2026-03-18'
      },
      // 6. Despesa Administrativa (Fixa)
      {
        id: '4',
        amount: -15000,
        flowType: 'SAIDA',
        dreGroup: 'DESPESA ADMINISTRATIVA',
        classification: 'F',
        isFixedCost: true,
        cashDate: '2026-03-20'
      },
      // 7. Despesa RH (Fixa)
      {
        id: '5',
        amount: -15000,
        flowType: 'SAIDA',
        dreGroup: 'DESPESA RH',
        classification: 'F',
        isFixedCost: true,
        cashDate: '2026-03-25'
      },
      // 18. Retirada de Sócios
      {
        id: '6',
        amount: -10000,
        flowType: 'SAIDA',
        dreGroup: 'RETIRADA SÓCIOS',
        classification: 'F',
        isFixedCost: false,
        cashDate: '2026-03-28'
      }
    ];

    const result = calculateDRE(transactions, 2026, 3);

    // Validações
    expect(result.grossRevenue).toBe(100000);
    expect(result.deductions).toBe(6000);
    expect(result.netRevenue).toBe(94000); // 100.000 - 6.000
    expect(result.cmv).toBe(34000);
    expect(result.contributionMargin).toBe(60000); // 94.000 - 34.000
    expect(result.adminExpenses).toBe(15000);
    expect(result.rhExpenses).toBe(15000);
    expect(result.totalGeneralExpenses).toBe(30000); // 15.000 + 15.000
    expect(result.ebitda).toBe(30000); // 60.000 - 30.000
    expect(result.netProfitPreWithdrawal).toBe(30000);
    expect(result.partnerWithdrawals).toBe(10000);
    expect(result.netProfitFinal).toBe(20000); // 30.000 - 10.000

    // Ponto de Equilíbrio
    // Custos Fixos = 15.000 + 15.000 = 30.000
    // Margem Contribuição % = 60.000 / 94.000 = ~0.638297
    // Ponto de Equilíbrio = 30.000 / 0.638297 = 47.000
    expect(result.fixedCostsTotal).toBe(30000);
    expect(result.contributionMarginRatio).toBeCloseTo(60000 / 94000, 4);
    expect(result.breakEvenPoint).toBeCloseTo(30000 / (60000 / 94000), 2);
  });
});
