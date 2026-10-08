'use client';

import React, { useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  Plus, 
  Search, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  X, 
  DollarSign, 
  Lock,
  RotateCcw
} from 'lucide-react';
import { UserRole } from '@fluxofast/types';

interface ReceivableItem {
  id: string;
  customer: string;
  documentNumber: string;
  description: string;
  expectedAmount: number;
  dueDate: string;
  competenceDate: string;
  category: string;
  status: 'PENDENTE' | 'VENCIDO' | 'RECEBIDO';
  bankAccount?: string;
  receivedAmount?: number;
  receiptDate?: string;
}

function ContasAReceberContent() {
  const searchParams = useSearchParams();
  const currentRole = (searchParams.get('role') as UserRole) || 'CLIENTE';
  const isReadOnly = currentRole === 'CONSULTOR' || currentRole === 'GESTOR';

  const [receivables, setReceivables] = useState<ReceivableItem[]>([
    {
      id: '1',
      customer: 'GPACI - Grupo de Pesquisa',
      documentNumber: 'PROPOSTA Nº 328',
      description: 'Venda de peças para equipamentos',
      expectedAmount: 1798.79,
      dueDate: '2026-10-20',
      competenceDate: '2026-09-25',
      category: 'Venda de peças',
      status: 'PENDENTE'
    },
    {
      id: '2',
      customer: 'SUPERMERCADO PARAÍSO',
      documentNumber: 'PROPOSTA Nº 306/336',
      description: 'Prestação de serviços técnicos',
      expectedAmount: 338.33,
      dueDate: '2026-10-14',
      competenceDate: '2026-09-22',
      category: 'Prestação de serviços',
      status: 'PENDENTE'
    },
    {
      id: '3',
      customer: 'Hospital Regional Central',
      documentNumber: 'NF-e 4482',
      description: 'Venda de produtos químicos para tratamento',
      expectedAmount: 4419.54,
      dueDate: '2026-10-02',
      competenceDate: '2026-09-10',
      category: 'Venda de produtos químicos',
      status: 'RECEBIDO',
      bankAccount: 'Inter',
      receivedAmount: 4419.54,
      receiptDate: '2026-10-02'
    }
  ]);

  // Filtros
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('TODOS');
  const [filterMonth, setFilterMonth] = useState<string>('TODOS');
  const [filterMinAmount, setFilterMinAmount] = useState<string>('');
  const [filterMaxAmount, setFilterMaxAmount] = useState<string>('');

  // Modal de Baixa
  const [selectedReceivable, setSelectedReceivable] = useState<ReceivableItem | null>(null);
  const [bankAccount, setBankAccount] = useState('Inter');
  const [receiptDate, setReceiptDate] = useState('2026-10-08');
  const [actualAmount, setActualAmount] = useState<number>(0);
  const [isSuccessModal, setIsSuccessModal] = useState(false);

  const filteredReceivables = useMemo(() => {
    return receivables.filter((item) => {
      if (filterCustomer && !item.customer.toLowerCase().includes(filterCustomer.toLowerCase())) {
        return false;
      }
      if (filterStatus !== 'TODOS' && item.status !== filterStatus) {
        return false;
      }
      if (filterMonth !== 'TODOS') {
        const itemMonth = (new Date(item.dueDate).getUTCMonth() + 1).toString();
        if (itemMonth !== filterMonth) return false;
      }
      if (filterMinAmount && item.expectedAmount < Number(filterMinAmount)) {
        return false;
      }
      if (filterMaxAmount && item.expectedAmount > Number(filterMaxAmount)) {
        return false;
      }
      return true;
    });
  }, [receivables, filterCustomer, filterStatus, filterMonth, filterMinAmount, filterMaxAmount]);

  const handleOpenBaixa = (item: ReceivableItem) => {
    if (isReadOnly) return;
    setSelectedReceivable(item);
    setActualAmount(item.expectedAmount);
    setIsSuccessModal(false);
  };

  const handleConfirmBaixa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReceivable) return;

    setReceivables(prev => prev.map(r => {
      if (r.id === selectedReceivable.id) {
        return {
          ...r,
          status: 'RECEBIDO',
          bankAccount: bankAccount,
          receivedAmount: actualAmount,
          receiptDate: receiptDate
        };
      }
      return r;
    }));

    setIsSuccessModal(true);
    setTimeout(() => {
      setSelectedReceivable(null);
      setIsSuccessModal(false);
    }, 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Contas a Receber Futura</h1>
          <p className="text-sm text-slate-400 mt-1">
            Projeção de faturamento, liquidação de títulos e integração direta ao fluxo de caixa.
          </p>
        </div>

        {isReadOnly ? (
          <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300">
            <Lock className="h-4 w-4" />
            <span>Modo Leitura ({currentRole}) - Criação e Edição Desabilitadas</span>
          </div>
        ) : (
          <button className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 transition-colors">
            <Plus className="h-4 w-4" />
            <span>Novo Título a Receber</span>
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg backdrop-blur-sm space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Filtros de Recebíveis
          </span>
          <button 
            onClick={() => {
              setFilterCustomer('');
              setFilterStatus('TODOS');
              setFilterMonth('TODOS');
              setFilterMinAmount('');
              setFilterMaxAmount('');
            }}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Limpar Filtros</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Cliente / Sacado</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="Buscar cliente ou proposta..."
                value={filterCustomer}
                onChange={(e) => setFilterCustomer(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 pl-9 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="TODOS">Todos os Status</option>
              <option value="PENDENTE">Pendente</option>
              <option value="VENCIDO">Vencido</option>
              <option value="RECEBIDO">Recebido</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Mês Vencimento</label>
            <select
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="TODOS">Todos os Meses</option>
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
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Valor Mínimo (R$)</label>
            <input
              type="number"
              placeholder="0,00"
              value={filterMinAmount}
              onChange={(e) => setFilterMinAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Tabela de Recebíveis */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Cliente / Documento</th>
                <th className="py-3.5 px-4 font-semibold">Categoria de Receita</th>
                <th className="py-3.5 px-4 font-semibold">Competência</th>
                <th className="py-3.5 px-4 font-semibold">Vencimento</th>
                <th className="py-3.5 px-4 font-semibold text-right">Valor Previsto</th>
                <th className="py-3.5 px-4 font-semibold text-center">Status</th>
                <th className="py-3.5 px-4 font-semibold text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {filteredReceivables.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Nenhum título encontrado.
                  </td>
                </tr>
              ) : (
                filteredReceivables.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{item.customer}</div>
                      <div className="text-[11px] text-emerald-400/90 font-mono">{item.documentNumber}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-mono text-[11px]">
                      {item.category}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {item.competenceDate}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-300">
                      {item.dueDate}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-emerald-400">
                      R$ {item.expectedAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        item.status === 'RECEBIDO'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                      }`}>
                        {item.status === 'RECEBIDO' ? <CheckCircle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {item.status === 'RECEBIDO' ? (
                        <span className="text-[11px] text-emerald-400 font-medium">
                          Recebido ({item.bankAccount})
                        </span>
                      ) : isReadOnly ? (
                        <span className="text-[11px] text-slate-500 cursor-not-allowed">
                          Somente Leitura
                        </span>
                      ) : (
                        <button
                          onClick={() => handleOpenBaixa(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/30 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 hover:text-white transition-colors"
                        >
                          <CheckCircle className="h-3.5 w-3.5" />
                          <span>Baixar & Conciliar</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Baixa de Recebimento */}
      {selectedReceivable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Baixa de Recebível & Conciliação</h3>
              </div>
              <button onClick={() => setSelectedReceivable(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            {isSuccessModal ? (
              <div className="p-6 text-center space-y-2">
                <CheckCircle className="h-12 w-12 text-emerald-400 mx-auto" />
                <h4 className="text-lg font-bold text-white">Recebimento Conciliado com Sucesso!</h4>
                <p className="text-xs text-slate-300">
                  Entrada de caixa registrada e crédito de <strong>R$ {actualAmount.toFixed(2)}</strong> lançado no saldo bancário.
                </p>
              </div>
            ) : (
              <form onSubmit={handleConfirmBaixa} className="space-y-4">
                <div className="rounded-xl bg-slate-950 p-4 border border-slate-800 text-xs space-y-1">
                  <div className="text-slate-400">Cliente: <strong className="text-white">{selectedReceivable.customer}</strong></div>
                  <div className="text-slate-400">Documento: <span className="text-emerald-400 font-mono">{selectedReceivable.documentNumber}</span></div>
                  <div className="text-slate-400">Valor Esperado: <strong className="text-emerald-400">R$ {selectedReceivable.expectedAmount.toFixed(2)}</strong></div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Conta Bancária de Entrada</label>
                    <select
                      value={bankAccount}
                      onChange={(e) => setBankAccount(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="Inter">Banco Inter</option>
                      <option value="BTG Pactual">BTG Pactual</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Data Efetiva de Recebimento</label>
                    <input
                      type="date"
                      value={receiptDate}
                      onChange={(e) => setReceiptDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Valor Efetivamente Recebido</label>
                  <input
                    type="number"
                    step="0.01"
                    value={actualAmount}
                    onChange={(e) => setActualAmount(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedReceivable(null)}
                    className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/30"
                  >
                    Confirmar Recebimento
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

export default function ContasAReceberPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400">Carregando contas a receber...</div>}>
      <ContasAReceberContent />
    </Suspense>
  );
}
