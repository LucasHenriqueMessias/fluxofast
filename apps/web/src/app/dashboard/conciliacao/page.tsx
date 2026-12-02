'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { 
  Building2, 
  CheckCircle2, 
  FileCheck, 
  ArrowDownRight, 
  ArrowUpRight,
  ArrowRightLeft,
  RefreshCw,
  X,
  CheckCircle,
  Landmark
} from 'lucide-react';
import { useSession } from '@/lib/SessionContext';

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
  const { selectedTenantId: tenantId, selectedTenant, role } = useSession();

  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [cashFlowEntries, setCashFlowEntries] = useState<CashEntry[]>([]);
  const [companyName, setCompanyName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  // Modal de Transferência entre Contas
  const [isModalTransferOpen, setIsModalTransferOpen] = useState(false);
  const [transferFromBankId, setTransferFromBankId] = useState('');
  const [transferToBankId, setTransferToBankId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDate, setTransferDate] = useState(new Date().toISOString().split('T')[0]);
  const [transferDescription, setTransferDescription] = useState('');
  const [submittingTransfer, setSubmittingTransfer] = useState(false);
  const [transferErrorMsg, setTransferErrorMsg] = useState('');
  const [transferSuccessMsg, setTransferSuccessMsg] = useState('');

  const loadData = async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/financial/data?tenantId=${tenantId}`);
      if (res.ok) {
        const json = await res.json();
        const accounts = json.bankAccounts || [];
        setBankAccounts(accounts);
        setCashFlowEntries(json.cashFlowEntries || []);
        setCompanyName(json.tenant?.trade_name || '');

        if (accounts.length >= 2) {
          setTransferFromBankId(accounts[0].id);
          setTransferToBankId(accounts[1].id);
        } else if (accounts.length === 1) {
          setTransferFromBankId(accounts[0].id);
        }
      }
    } catch (err) {
      console.error('Erro ao carregar conciliação:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tenantId]);

  // Abrir Modal de Transferência
  const handleOpenTransfer = () => {
    if (bankAccounts.length < 2) {
      alert('Para realizar uma transferência entre contas, é necessário ter pelo menos 2 contas bancárias cadastradas nesta empresa.');
      return;
    }
    setTransferFromBankId(bankAccounts[0].id);
    setTransferToBankId(bankAccounts[1].id);
    setTransferAmount('');
    setTransferDate(new Date().toISOString().split('T')[0]);
    setTransferDescription('');
    setTransferErrorMsg('');
    setTransferSuccessMsg('');
    setIsModalTransferOpen(true);
  };

  // Submeter Transferência
  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId) return;

    if (transferFromBankId === transferToBankId) {
      setTransferErrorMsg('A conta de origem e destino devem ser diferentes.');
      return;
    }

    const val = Number(transferAmount);
    if (isNaN(val) || val <= 0) {
      setTransferErrorMsg('Informe um valor de transferência válido maior que zero.');
      return;
    }

    setSubmittingTransfer(true);
    setTransferErrorMsg('');

    try {
      const res = await fetch('/api/financial/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          fromBankAccountId: transferFromBankId,
          toBankAccountId: transferToBankId,
          amount: val,
          transferDate,
          description: transferDescription,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setTransferErrorMsg(data.message || 'Erro ao realizar transferência.');
        setSubmittingTransfer(false);
        return;
      }

      setTransferSuccessMsg(data.message);
      setTimeout(() => {
        setIsModalTransferOpen(false);
        loadData();
      }, 1500);
    } catch (err) {
      console.error(err);
      setTransferErrorMsg('Erro de conexão ao processar transferência.');
    } finally {
      setSubmittingTransfer(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-1">
            <Building2 className="h-4 w-4" />
            <span>Empresa: {companyName || selectedTenant?.trade_name || 'Carregando...'}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Conciliação Bancária & Fluxo de Caixa</h1>
          <p className="text-sm text-slate-400 mt-1">
            Rastreabilidade das contas bancárias, conciliação de saldos e lançamentos efetivados de caixa.
          </p>
        </div>

        <button
          onClick={handleOpenTransfer}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-500 transition-all active:scale-[0.98]"
        >
          <ArrowRightLeft className="h-4 w-4" />
          <span>Transferência entre Contas</span>
        </button>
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
                  <Landmark className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{acc.bank_name}</h3>
                  <p className="text-xs text-slate-400">Agência: {acc.agency || '0001'} | Conta: {acc.account_number || 'S/N'}</p>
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
            Últimas Movimentações Conciliadas no Caixa ({companyName || selectedTenant?.trade_name})
          </span>
          <span className="text-xs text-slate-500">
            Origem: Baixas Automáticas e Transferências
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 font-semibold">Data Efetiva</th>
                <th className="py-3 px-4 font-semibold">Conta Bancária</th>
                <th className="py-3 px-4 font-semibold">Descrição do Lançamento</th>
                <th className="py-3 px-4 font-semibold">Origem</th>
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
                          <ArrowUpRight className="h-4 w-4 text-rose-400 shrink-0" />
                        )}
                        <span>{entry.description}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-400">
                      <span className={`px-2 py-0.5 rounded border text-[10px] ${
                        entry.origin === 'TRANSFERENCIA' 
                          ? 'bg-blue-500/10 border-blue-500/30 text-blue-300' 
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}>
                        {entry.origin}
                      </span>
                    </td>
                    <td className={`py-3 px-4 text-right font-mono font-semibold ${entry.type === 'ENTRADA' ? 'text-emerald-400' : 'text-rose-400'}`}>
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

      {/* Modal de Transferência entre Contas */}
      {isModalTransferOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="h-5 w-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">Transferência entre Contas Bancárias</h3>
              </div>
              <button 
                onClick={() => setIsModalTransferOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {transferErrorMsg && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                {transferErrorMsg}
              </div>
            )}

            {transferSuccessMsg ? (
              <div className="p-6 text-center space-y-2">
                <CheckCircle className="h-12 w-12 text-emerald-400 mx-auto" />
                <h4 className="text-lg font-bold text-white">Transferência Efetuada com Sucesso!</h4>
                <p className="text-xs text-slate-300">{transferSuccessMsg}</p>
              </div>
            ) : (
              <form onSubmit={handleConfirmTransfer} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  {/* Origem */}
                  <div>
                    <label className="block text-xs font-semibold text-rose-400 mb-1 flex items-center gap-1">
                      <ArrowDownRight className="h-3.5 w-3.5" />
                      Conta de Origem (Saída) *
                    </label>
                    <select
                      value={transferFromBankId}
                      onChange={(e) => setTransferFromBankId(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                    >
                      {bankAccounts.map(b => (
                        <option key={b.id} value={b.id}>
                          {b.bank_name} (R$ {Number(b.current_balance).toFixed(2)})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Destino */}
                  <div>
                    <label className="block text-xs font-semibold text-emerald-400 mb-1 flex items-center gap-1">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      Conta de Destino (Entrada) *
                    </label>
                    <select
                      value={transferToBankId}
                      onChange={(e) => setTransferToBankId(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                    >
                      {bankAccounts.map(b => (
                        <option key={b.id} value={b.id}>
                          {b.bank_name} (R$ {Number(b.current_balance).toFixed(2)})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Valor da Transferência (R$) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={transferAmount}
                      onChange={(e) => setTransferAmount(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm font-mono font-bold text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Data da Transferência *
                    </label>
                    <input
                      type="date"
                      required
                      value={transferDate}
                      onChange={(e) => setTransferDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Descrição / Observação (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Transferência de saldo via PIX para folha"
                    value={transferDescription}
                    onChange={(e) => setTransferDescription(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-300">
                  ⚡ <strong>Garantia ACID:</strong> O valor será debitado da conta de origem e creditado na conta de destino simultaneamente. Ambas as movimentações serão conciliadas no fluxo de caixa sob a categoria de <em>Transferência entre Contas</em> com impacto líquido neutro no DRE.
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsModalTransferOpen(false)}
                    className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submittingTransfer}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 shadow-md shadow-blue-600/30 disabled:opacity-50"
                  >
                    {submittingTransfer ? 'Processando Transferência...' : 'Confirmar Transferência'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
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
