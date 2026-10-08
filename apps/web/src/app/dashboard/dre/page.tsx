'use client';

import React, { useState } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Scale, 
  BarChart3, 
  FileSpreadsheet
} from 'lucide-react';

export default function DREPage() {
  const [selectedYear, setSelectedYear] = useState('2026');
  const [selectedMonth, setSelectedMonth] = useState('9'); // Setembro (mês com dados no arquivo)

  // Dados calculados para exibição baseados nas proporções reais da planilha
  const dreData = [
    { level: 1, signal: '( + )', name: '1. RECEITA OPERACIONAL', amount: 83264.96, av: 100.0, isTotal: true },
    { level: 2, signal: 'REC', name: '  1.1 Venda de produtos químicos', amount: 4419.54, av: 5.3, isTotal: false },
    { level: 2, signal: 'REC', name: '  1.2 Venda de equipamentos', amount: 641.83, av: 0.8, isTotal: false },
    { level: 2, signal: 'REC', name: '  1.3 Venda de peças', amount: 31457.90, av: 37.8, isTotal: false },
    { level: 2, signal: 'REC', name: '  1.4 Prestação de serviços', amount: 46745.69, av: 56.1, isTotal: false },
    
    { level: 1, signal: '( - )', name: '2. DEDUÇÃO DE RECEITA BRUTA (DAS)', amount: -4995.89, av: -6.0, isTotal: true },
    { level: 1, signal: '( = )', name: '3. RECEITA OPERACIONAL LÍQUIDA', amount: 78269.07, av: 94.0, isTotal: true, highlight: 'emerald' },

    { level: 1, signal: '( - )', name: '4. CMV / CPV / CSV (Custos Variáveis e Diretos)', amount: -28450.12, av: -34.2, isTotal: true },
    { level: 2, signal: 'CMV', name: '  4.1 Fornecedores de peças e químicos', amount: -15230.50, av: -18.3, isTotal: false },
    { level: 2, signal: 'CMV', name: '  4.2 Salários dos técnicos operacionais', amount: -10800.00, av: -13.0, isTotal: false },
    { level: 2, signal: 'CMV', name: '  4.3 Combustível técnicos frota', amount: -2419.62, av: -2.9, isTotal: false },

    { level: 1, signal: '( = )', name: '5. MARGEM DE CONTRIBUIÇÃO', amount: 49818.95, av: 59.8, isTotal: true, highlight: 'blue' },

    { level: 1, signal: '( - )', name: '6. DESPESAS ADMINISTRATIVAS (Fixas)', amount: -9420.30, av: -11.3, isTotal: false },
    { level: 1, signal: '( - )', name: '7. DESPESAS RH (Pró-labore, Salários Admin, FGTS)', amount: -14850.00, av: -17.8, isTotal: false },
    { level: 1, signal: '( - )', name: '8. DESPESAS OPERACIONAIS (Manutenção veículos)', amount: -1840.00, av: -2.2, isTotal: false },
    { level: 1, signal: '( - )', name: '9. DESPESAS DE VENDAS (Fretes)', amount: -750.00, av: -0.9, isTotal: false },
    { level: 1, signal: '( - )', name: '10. DESPESAS DE MARKETING (Tráfego pago e agência)', amount: -3200.00, av: -3.8, isTotal: false },

    { level: 1, signal: '( = )', name: '11. TOTAL DESPESAS GERAIS (Fixas)', amount: -30060.30, av: -36.1, isTotal: true },
    { level: 1, signal: '( = )', name: '12. RESULTADO OPERACIONAL (EBITDA DE CAIXA)', amount: 19758.65, av: 23.7, isTotal: true, highlight: 'emerald' },

    { level: 1, signal: '( - )', name: '13. DESPESAS FINANCEIRAS (Tarifas, IOF)', amount: -482.10, av: -0.6, isTotal: false },
    { level: 1, signal: '( + )', name: '14. RECEITAS NÃO-OPERACIONAIS (Aplicações)', amount: 620.40, av: 0.7, isTotal: false },
    { level: 1, signal: '( - )', name: '15. EMPRÉSTIMOS E AMORTIZAÇÕES', amount: -1500.00, av: -1.8, isTotal: false },
    { level: 1, signal: '( - )', name: '16. INVESTIMENTOS E AQUISIÇÕES (Consórcios)', amount: -1250.00, av: -1.5, isTotal: false },

    { level: 1, signal: '( = )', name: '17. LUCRO LÍQUIDO OPERACIONAL', amount: 17146.95, av: 20.6, isTotal: true, highlight: 'blue' },

    { level: 1, signal: '( - )', name: '18. RETIRADA DE SÓCIOS (Distribuição de Lucros)', amount: -10000.00, av: -12.0, isTotal: false },
    { level: 1, signal: '( = )', name: '19. LUCRO LÍQUIDO FINAL / GERAÇÃO LÍQUIDA DE CAIXA', amount: 7146.95, av: 8.6, isTotal: true, highlight: 'emerald' },
  ];

  // Indicadores de Ponto de Equilíbrio
  const totalFixedCosts = 30060.30;
  const contributionMarginRatio = 49818.95 / 78269.07; // ~63.6%
  const breakEvenPoint = totalFixedCosts / contributionMarginRatio; // ~R$ 47.264

  return (
    <div className="space-y-6">
      {/* Header com filtros de período */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">DRE de Caixa Realizado (DFC)</h1>
          <p className="text-sm text-slate-400 mt-1">
            Demonstrativo do Resultado do Exercício com Análise Vertical e Ponto de Equilíbrio.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="1">Janeiro</option>
            <option value="2">Fevereiro</option>
            <option value="3">Março</option>
            <option value="4">Abril</option>
            <option value="5">Maio</option>
            <option value="6">Junho</option>
            <option value="7">Julho</option>
            <option value="8">Agosto</option>
            <option value="9">Setembro</option>
            <option value="10">Outubro</option>
            <option value="11">Novembro</option>
            <option value="12">Dezembro</option>
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="2026">2026</option>
            <option value="2027">2027</option>
          </select>

          <button className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700">
            <FileSpreadsheet className="h-4 w-4" />
            <span>Exportar Excel</span>
          </button>
        </div>
      </div>

      {/* Cards de Métricas e Ponto de Equilíbrio */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Receita Líquida</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-white mt-2 font-mono">
            R$ 78.269,07
          </div>
          <div className="flex items-center gap-1 text-[11px] text-emerald-400 mt-1">
            <TrendingUp className="h-3 w-3" />
            <span>Base de cálculo (100% AV)</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Margem Contribuição</span>
            <BarChart3 className="h-4 w-4 text-blue-400" />
          </div>
          <div className="text-xl font-bold text-blue-400 mt-2 font-mono">
            63,65%
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            R$ 49.818,95 gerados
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Custos & Despesas Fixas</span>
            <TrendingDown className="h-4 w-4 text-red-400" />
          </div>
          <div className="text-xl font-bold text-white mt-2 font-mono">
            R$ 30.060,30
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Administrativo, RH e Mkt
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 shadow-lg backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-400">Ponto de Equilíbrio (PEC)</span>
            <Scale className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-emerald-300 mt-2 font-mono">
            R$ {breakEvenPoint.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-emerald-400/90 mt-1">
            Superado em R$ {(78269.07 - breakEvenPoint).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (+65,6%)
          </div>
        </div>
      </div>

      {/* Tabela do Demonstrativo DRE / DFC */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 font-semibold w-16 text-center">Tipo</th>
                <th className="py-3 px-4 font-semibold">Conta / Agrupamento Contábil</th>
                <th className="py-3 px-4 font-semibold text-right w-44">Realizado (R$)</th>
                <th className="py-3 px-4 font-semibold text-right w-28">Análise Vertical (AV%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 font-mono">
              {dreData.map((row, idx) => {
                const isHighlightEmerald = row.highlight === 'emerald';
                const isHighlightBlue = row.highlight === 'blue';

                return (
                  <tr 
                    key={idx} 
                    className={`transition-colors ${
                      row.isTotal 
                        ? 'bg-slate-900/90 font-bold text-white' 
                        : 'hover:bg-slate-800/30 text-slate-300'
                    } ${isHighlightEmerald ? 'bg-emerald-500/10 text-emerald-300' : ''} ${
                      isHighlightBlue ? 'bg-blue-500/10 text-blue-300' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4 text-center font-mono text-[11px] text-slate-400">
                      {row.signal}
                    </td>
                    <td className={`py-2.5 px-4 font-sans ${row.isTotal ? 'font-semibold text-white' : 'text-slate-300 pl-8'}`}>
                      {row.name}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <span className={row.amount < 0 ? 'text-red-400' : 'text-slate-100'}>
                        R$ {Math.abs(row.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <span className={row.av < 0 ? 'text-red-400' : 'text-emerald-400'}>
                        {row.av.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
