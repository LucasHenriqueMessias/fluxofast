'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  Building2, 
  CheckCircle2, 
  FileCheck, 
  ArrowDownRight, 
  ArrowUpRight,
  RefreshCw
} from 'lucide-react';
import { UserRole } from '@fluxofast/types';

interface BankAccount {
  id: string;
  bank_name: string;
  agency: string;
  account_number: string;
  current_balance: string | number;
}

interface CashEntry {
  id: string;
  cash_date: string;
  type: 'ENTRADA' | 'SAIDA';
  amount: string | number;
  description: string;
  origin: string;
  is_reconciled: boolean;
  bank_name?: string;
  category_name?: string;
}

function ConciliacaoContent() {
  const searchParams = useSearchParams();
  const currentRole = (searchParams.get('role') as UserRole) || 'CLIENTE';
  const tenantId = searchParams.get('tenantId') || '11111111-1111-1111-1111-111111111111';
  const email = searchParams.get('email') || '';

  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [cashFlowEntries, setCashFlowEntries] = useState<CashEntry[]>([]);
  const [companyName, setCompanyName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/financial/data?tenantId=${tenantId}&email=${encodeURIComponent(email)}`);
      if (res.ok) {
        const json = await res.json();
        setBankAccounts(json.bankAccounts || []);
        setCashFlowEntries(json.cashFlowEntries || []);
        setCompanyName(json.tenant?.trade_name || '');
      }
    } catch (err) {
      console.error('Erro ao carregar conciliação:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tenantId, email]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-1">
          <Building2 className="h-4 w-4" />
          <span>Empresa: {companyName || 'Carregando...'}</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Conciliação Bancária & Fluxo de Caixa</h1>
        <p className="text-sm text-slate-400 mt-1">
          Rastreabilidade das contas bancárias e lançamentos conciliados exclusivos desta empresa.
        </p>
      </div>

      {/* Cartões de Contas Bancárias */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-2 text-center py-6 text-slate-400">
            <RefreshCw className="h-5 w-5 animate-spin mx-auto text-emerald-400 mb-2" />
            Carregando contas bancárias...
          </div>
        ) : bankAccounts.map((acc) => (
          <div key={acc.id} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{acc.bank_name}</h3>
                  <p className="text-xs text-slate-400">Agência: {acc.agency} | Conta: {acc.account_number}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="h-3 w-3" />
                CONCILIADO
              </span>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">Saldo Atual Conciliado:</span>
              <span className="text-lg font-bold font-mono text-emerald-400">
                R$ {Number(acc.current_balance).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Lançamentos Efetivados de Caixa */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800/80 bg-slate-950/60 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Últimas Movimentações Conciliadas no Caixa ({companyName})
          </span>
          <span className="text-xs text-slate-500">
            Origem: Baixa Automática de Contas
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
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Carregando extrato de caixa...
                  </td>
                </tr>
              ) : cashFlowEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Nenhum lançamento de caixa conciliado para esta empresa ainda.
                  </td>
                </tr>
              ) : (
                cashFlowEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-400">{entry.cash_date}</td>
                    <td className="py-3 px-4 font-medium text-white">{entry.bank_name || 'Conta Corrente'}</td>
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
                    <td className={`py-3 px-4 text-right font-mono font-semibold ${entry.type === 'ENTRADA' ? 'text-emerald-400' : 'text-red-400'}`}>
                      {entry.type === 'ENTRADA' ? '+' : '-'} R$ {Number(entry.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                        <FileCheck className="h-3 w-3" />
                        Conciliado
                      </span>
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

export default function ConciliacaoPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400">Carregando conciliação...</div>}>
      <ConciliacaoContent />
    </Suspense>
  );
}
