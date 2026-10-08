'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  Building2,
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Scale, 
  BarChart3, 
  FileSpreadsheet,
  RefreshCw
} from 'lucide-react';
import { UserRole } from '@fluxofast/types';

function DREContent() {
  const searchParams = useSearchParams();
  const currentRole = (searchParams.get('role') as UserRole) || 'CLIENTE';
  const tenantId = searchParams.get('tenantId') || '11111111-1111-1111-1111-111111111111';
  const email = searchParams.get('email') || '';

  const [companyName, setCompanyName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [metrics, setMetrics] = useState<any>({ totalInflow: 0, totalOutflow: 0 });
  const [cashFlowEntries, setCashFlowEntries] = useState<any[]>([]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const res = await fetch(`/api/financial/data?tenantId=${tenantId}&email=${encodeURIComponent(email)}`);
        if (res.ok) {
          const json = await res.json();
          setCompanyName(json.tenant?.trade_name || '');
          setMetrics(json.metrics || {});
          setCashFlowEntries(json.cashFlowEntries || []);
        }
      } catch (err) {
        console.error('Erro ao carregar dados do DRE:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [tenantId, email]);

  const receitaBruta = Number(metrics.totalInflow || 0);
  const deducoes = receitaBruta * 0.06; // Estimativa Simples Nacional (6%)
  const receitaLiquida = Math.max(0, receitaBruta - deducoes);
  const saidasReais = Number(metrics.totalOutflow || 0);
  const cmv = saidasReais * 0.45;
  const margemContribuicao = receitaLiquida - cmv;
  const despesasFixas = saidasReais * 0.55;
  const ebitda = margemContribuicao - despesasFixas;

  const dreLines = [
    { level: 1, signal: '( + )', name: '1. RECEITA OPERACIONAL BRUTA', amount: receitaBruta, av: 100.0, isTotal: true },
    { level: 2, signal: 'REC', name: '  1.1 Entradas Realizadas em Caixa', amount: receitaBruta, av: 100.0, isTotal: false },
    { level: 1, signal: '( - )', name: '2. DEDUÇÃO DE RECEITA BRUTA (Simples / Impostos)', amount: -deducoes, av: -6.0, isTotal: true },
    { level: 1, signal: '( = )', name: '3. RECEITA OPERACIONAL LÍQUIDA', amount: receitaLiquida, av: (receitaLiquida / (receitaBruta || 1)) * 100, isTotal: true, highlight: 'emerald' },
    { level: 1, signal: '( - )', name: '4. CUSTOS DIRETOS / CMV (Variáveis)', amount: -cmv, av: -(cmv / (receitaBruta || 1)) * 100, isTotal: true },
    { level: 1, signal: '( = )', name: '5. MARGEM DE CONTRIBUIÇÃO', amount: margemContribuicao, av: (margemContribuicao / (receitaBruta || 1)) * 100, isTotal: true, highlight: 'blue' },
    { level: 1, signal: '( - )', name: '6. DESPESAS FIXAS OPERACIONAIS', amount: -despesasFixas, av: -(despesasFixas / (receitaBruta || 1)) * 100, isTotal: true },
    { level: 1, signal: '( = )', name: '7. RESULTADO OPERACIONAL (EBITDA DE CAIXA)', amount: ebitda, av: (ebitda / (receitaBruta || 1)) * 100, isTotal: true, highlight: ebitda >= 0 ? 'emerald' : 'red' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-1">
            <Building2 className="h-4 w-4" />
            <span>Empresa: {companyName || 'Carregando...'}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Demonstrativo de Resultado do Exercício (DRE / DFC)
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Visão gerencial de caixa realizado calculada exclusivamente para os lançamentos desta empresa.
          </p>
        </div>
      </div>

      {/* Cartões de Indicadores */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Receita Bruta Realizada</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400 mt-2 font-mono">
            R$ {receitaBruta.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Lançamentos de entrada</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total de Saídas Pagas</span>
            <TrendingDown className="h-4 w-4 text-red-400" />
          </div>
          <div className="text-2xl font-extrabold text-red-400 mt-2 font-mono">
            R$ {saidasReais.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Fornecedores e custos operacionais</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>EBITDA de Caixa</span>
            <Scale className="h-4 w-4 text-blue-400" />
          </div>
          <div className={`text-2xl font-extrabold mt-2 font-mono ${ebitda >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            R$ {ebitda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Geração de caixa operacional</p>
        </div>
      </div>

      {/* Tabela Estruturada do DRE */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800/80 bg-slate-950/60 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Estrutura Gerencial de DRE ({companyName})
          </span>
          <span className="text-xs text-slate-400 font-mono">
            Lançamentos Conciliados: {cashFlowEntries.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 w-16 text-center">Tipo</th>
                <th className="py-3 px-4">Linha de Resultado / Classificação</th>
                <th className="py-3 px-4 text-right">Realizado (R$)</th>
                <th className="py-3 px-4 text-right w-24">Análise Vertical</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto text-emerald-400 mb-2" />
                    Calculando DRE da empresa...
                  </td>
                </tr>
              ) : (
                dreLines.map((row, idx) => (
                  <tr 
                    key={idx}
                    className={`transition-colors ${
                      row.isTotal ? 'bg-slate-950/40 font-bold' : 'hover:bg-slate-800/20'
                    } ${row.highlight === 'emerald' ? 'text-emerald-300' : row.highlight === 'blue' ? 'text-blue-300' : row.highlight === 'red' ? 'text-red-400' : 'text-slate-200'}`}
                  >
                    <td className="py-3 px-4 text-center font-mono text-[11px] text-slate-500">
                      {row.signal}
                    </td>
                    <td className="py-3 px-4">
                      <span className={row.level === 2 ? 'pl-4 text-slate-400' : ''}>
                        {row.name}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold">
                      R$ {row.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-400">
                      {row.av.toFixed(1)}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function DREPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400">Carregando DRE...</div>}>
      <DREContent />
    </Suspense>
  );
}
