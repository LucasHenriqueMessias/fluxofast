'use client';

import React from 'react';
import { 
  Building2, 
  CheckCircle2, 
  FileCheck, 
  ArrowDownRight, 
  ArrowUpRight 
} from 'lucide-react';

export default function ConciliacaoPage() {
  const bankAccounts = [
    { name: 'Banco Inter', agency: '0001', account: '109283-4', balance: 10583.87, status: 'CONCILIADO' },
    { name: 'BTG Pactual (era Nubank)', agency: '0001', account: '482910-1', balance: 4964.08, status: 'CONCILIADO' }
  ];

  const recentEntries = [
    {
      id: '1',
      date: '2026-10-08',
      type: 'SAIDA',
      description: 'Pagamento: Imobiliária Central - Aluguel galpão',
      origin: 'CONTAS_PAGAR',
      bank: 'Inter',
      amount: -4500.00,
      isReconciled: true
    },
    {
      id: '2',
      date: '2026-10-02',
      type: 'ENTRADA',
      description: 'Recebimento: Hospital Regional Central - NF-e 4482',
      origin: 'CONTAS_RECEBER',
      bank: 'Inter',
      amount: 4419.54,
      isReconciled: true
    },
    {
      id: '3',
      date: '2026-09-30',
      type: 'SAIDA',
      description: 'Transferência entre contas: Pix para BTG Pactual',
      origin: 'TRANSFERENCIA',
      bank: 'Inter',
      amount: -398.38,
      isReconciled: true
    },
    {
      id: '4',
      date: '2026-09-30',
      type: 'ENTRADA',
      description: 'Transferência entre contas: Recebido de Inter',
      origin: 'TRANSFERENCIA',
      bank: 'BTG Pactual',
      amount: 398.38,
      isReconciled: true
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Conciliação Bancária & Fluxo de Caixa</h1>
        <p className="text-sm text-slate-400 mt-1">
          Rastreabilidade das contas bancárias e lançamentos efetivados de caixa.
        </p>
      </div>

      {/* Cartões de Contas Bancárias */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bankAccounts.map((acc, idx) => (
          <div key={idx} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{acc.name}</h3>
                  <p className="text-xs text-slate-400">Agência: {acc.agency} | Conta: {acc.account}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="h-3 w-3" />
                {acc.status}
              </span>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">Saldo Atual Conciliado:</span>
              <span className="text-lg font-bold font-mono text-emerald-400">
                R$ {acc.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Lançamentos Efetivados de Caixa */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800/80 bg-slate-950/60 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Últimas Movimentações Efetivadas (Conciliação Automática)
          </span>
          <span className="text-xs text-slate-500">
            Origem: Contas a Pagar / Receber
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 font-semibold">Data Efetiva</th>
                <th className="py-3 px-4 font-semibold">Conta Bancária</th>
                <th className="py-3 px-4 font-semibold">Descrição do Lançamento</th>
                <th className="py-3 px-4 font-semibold">Origem do Título</th>
                <th className="py-3 px-4 font-semibold text-right">Valor Líquido</th>
                <th className="py-3 px-4 font-semibold text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-slate-200 font-sans">
              {recentEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-mono text-slate-400">{entry.date}</td>
                  <td className="py-3 px-4 font-medium text-white">{entry.bank}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      {entry.type === 'ENTRADA' ? (
                        <ArrowDownRight className="h-4 w-4 text-emerald-400 shrink-0" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 text-red-400 shrink-0" />
                      )}
                      <span>{entry.description}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                    {entry.origin}
                  </td>
                  <td className={`py-3 px-4 text-right font-mono font-semibold ${entry.amount > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {entry.amount > 0 ? '+' : ''} R$ {Math.abs(entry.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                      <FileCheck className="h-3 w-3" />
                      Conciliado
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
