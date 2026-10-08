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

interface PayableItem {
  id: string;
  supplier: string;
  description: string;
  amount: number;
  dueDate: string;
  competenceDate: string;
  category: string;
  status: 'PENDENTE' | 'VENCIDO' | 'PAGO';
  bankAccount?: string;
  paidAmount?: number;
  paymentDate?: string;
}

function ContasAPagarContent() {
  const searchParams = useSearchParams();
  const currentRole = (searchParams.get('role') as UserRole) || 'CLIENTE';
  const isReadOnly = currentRole === 'CONSULTOR' || currentRole === 'GESTOR';

  // Dados mockados iniciais baseados nas categorias reais da planilha
  const [payables, setPayables] = useState<PayableItem[]>([
    {
      id: '1',
      supplier: 'NATIONAL KOOK EQUIPAMENTOS',
      description: 'Fornecimento de peças p/ compressores',
      amount: 736.09,
      dueDate: '2026-10-15',
      competenceDate: '2026-09-20',
      category: 'Fornecedores de peças',
      status: 'PENDENTE'
    },
    {
      id: '2',
      supplier: 'ASSENCO Manutenção',
      description: 'Peças sobressalentes',
      amount: 195.00,
      dueDate: '2026-10-10',
      competenceDate: '2026-09-18',
      category: 'Fornecedores de peças',
      status: 'PENDENTE'
    },
    {
      id: '3',
      supplier: 'Posto de Combustíveis Rota',
      description: 'Combustível técnicos da frota',
      amount: 252.39,
      dueDate: '2026-10-05',
      competenceDate: '2026-09-30',
      category: 'Combustível técnicos',
      status: 'VENCIDO'
    },
    {
      id: '4',
      supplier: 'Imobiliária Central',
      description: 'Aluguel do galpão operacional',
      amount: 4500.00,
      dueDate: '2026-10-01',
      competenceDate: '2026-09-01',
      category: 'Aluguel',
      status: 'PAGO',
      bankAccount: 'Inter',
      paidAmount: 4500.00,
      paymentDate: '2026-10-01'
    }
  ]);

  // Estados dos Filtros de Busca
  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('TODOS');
  const [filterMonth, setFilterMonth] = useState<string>('TODOS');
  const [filterMinAmount, setFilterMinAmount] = useState<string>('');
  const [filterMaxAmount, setFilterMaxAmount] = useState<string>('');
  const [filterDueDate, setFilterDueDate] = useState<string>('');

  // Estados do Modal de Conciliação / Baixa
  const [selectedPayable, setSelectedPayable] = useState<PayableItem | null>(null);
  const [bankAccount, setBankAccount] = useState('Inter');
  const [paymentDate, setPaymentDate] = useState('2026-10-08');
  const [actualAmount, setActualAmount] = useState<number>(0);
  const [isSuccessModal, setIsSuccessModal] = useState(false);

  // Aplicação dos Multi-Filtros
  const filteredPayables = useMemo(() => {
    return payables.filter((item) => {
      // Fornecedor
      if (filterSupplier && !item.supplier.toLowerCase().includes(filterSupplier.toLowerCase())) {
        return false;
      }
      // Status
      if (filterStatus !== 'TODOS' && item.status !== filterStatus) {
        return false;
      }
      // Vencimento exato
      if (filterDueDate && item.dueDate !== filterDueDate) {
        return false;
      }
      // Mês de Vencimento
      if (filterMonth !== 'TODOS') {
        const itemMonth = (new Date(item.dueDate).getUTCMonth() + 1).toString();
        if (itemMonth !== filterMonth) return false;
      }
      // Valor Mínimo
      if (filterMinAmount && item.amount < Number(filterMinAmount)) {
        return false;
      }
      // Valor Máximo
      if (filterMaxAmount && item.amount > Number(filterMaxAmount)) {
        return false;
      }
      return true;
    });
  }, [payables, filterSupplier, filterStatus, filterMonth, filterMinAmount, filterMaxAmount, filterDueDate]);

  // Limpar filtros
  const handleClearFilters = () => {
    setFilterSupplier('');
    setFilterStatus('TODOS');
    setFilterMonth('TODOS');
    setFilterMinAmount('');
    setFilterMaxAmount('');
    setFilterDueDate('');
  };

  // Abrir Modal de Baixa
  const handleOpenBaixa = (item: PayableItem) => {
    if (isReadOnly) return;
    setSelectedPayable(item);
    setActualAmount(item.amount);
    setIsSuccessModal(false);
  };

  // Confirmar Baixa com Conciliação Automática
  const handleConfirmBaixa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayable) return;

    setPayables(prev => prev.map(p => {
      if (p.id === selectedPayable.id) {
        return {
          ...p,
          status: 'PAGO',
          bankAccount: bankAccount,
          paidAmount: actualAmount,
          paymentDate: paymentDate
        };
      }
      return p;
    }));

    setIsSuccessModal(true);
    setTimeout(() => {
      setSelectedPayable(null);
      setIsSuccessModal(false);
    }, 1500);
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Contas a Pagar</h1>
          <p className="text-sm text-slate-400 mt-1">
            Gestão de fornecedores, controle de vencimentos e conciliação bancária automática.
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
            <span>Nova Conta a Pagar</span>
          </button>
        )}
      </div>

      {/* Multi-Filtros de Busca Avançados */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg backdrop-blur-sm space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Filtros Avançados de Busca
          </span>
          <button 
            onClick={handleClearFilters}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Limpar Filtros</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Fornecedor */}
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Fornecedor / Favorecido</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="Buscar fornecedor..."
                value={filterSupplier}
                onChange={(e) => setFilterSupplier(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 pl-9 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Status */}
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
              <option value="PAGO">Pago</option>
            </select>
          </div>

          {/* Mês de Vencimento */}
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

          {/* Valor Mínimo */}
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Valor Mínimo (R$)</label>
            <input
              type="number"
              placeholder="0,00"
              value={filterMinAmount}
              onChange={(e) => setFilterMinAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Valor Máximo */}
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">Valor Máximo (R$)</label>
            <input
              type="number"
              placeholder="Sem limite"
              value={filterMaxAmount}
              onChange={(e) => setFilterMaxAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Data Table de Contas a Pagar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Fornecedor / Descrição</th>
                <th className="py-3.5 px-4 font-semibold">Categoria (DRE)</th>
                <th className="py-3.5 px-4 font-semibold">Competência</th>
                <th className="py-3.5 px-4 font-semibold">Vencimento</th>
                <th className="py-3.5 px-4 font-semibold text-right">Valor Previsto</th>
                <th className="py-3.5 px-4 font-semibold text-center">Status</th>
                <th className="py-3.5 px-4 font-semibold text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-200">
              {filteredPayables.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Nenhum título encontrado com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredPayables.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{item.supplier}</div>
                      <div className="text-[11px] text-slate-400">{item.description}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-mono text-[11px]">
                      {item.category}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {item.competenceDate}
                    </td>
                    <td className="py-3.5 px-4 font-medium">
                      <span className={item.status === 'VENCIDO' ? 'text-red-400 font-bold' : 'text-slate-300'}>
                        {item.dueDate}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-white">
                      R$ {item.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        item.status === 'PAGO'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : item.status === 'VENCIDO'
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                          : 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                      }`}>
                        {item.status === 'PAGO' ? <CheckCircle className="h-3 w-3" /> : item.status === 'VENCIDO' ? <AlertTriangle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {item.status === 'PAGO' ? (
                        <span className="text-[11px] text-emerald-400/80 font-medium">
                          Conciliado ({item.bankAccount})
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

      {/* Modal de Baixa com Conciliação Automática */}
      {selectedPayable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Liquidação & Conciliação Bancária</h3>
              </div>
              <button 
                onClick={() => setSelectedPayable(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isSuccessModal ? (
              <div className="p-6 text-center space-y-2">
                <CheckCircle className="h-12 w-12 text-emerald-400 mx-auto" />
                <h4 className="text-lg font-bold text-white">Conciliação Efetuada com Sucesso!</h4>
                <p className="text-xs text-slate-300">
                  O lançamento de débito foi registrado no Fluxo de Caixa e o saldo da conta <strong>{bankAccount}</strong> foi atualizado.
                </p>
              </div>
            ) : (
              <form onSubmit={handleConfirmBaixa} className="space-y-4">
                <div className="rounded-xl bg-slate-950 p-4 border border-slate-800 text-xs space-y-1">
                  <div className="text-slate-400">Favorecido: <strong className="text-white">{selectedPayable.supplier}</strong></div>
                  <div className="text-slate-400">Descrição: <span className="text-slate-300">{selectedPayable.description}</span></div>
                  <div className="text-slate-400">Valor Original: <strong className="text-emerald-400">R$ {selectedPayable.amount.toFixed(2)}</strong></div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Conta Bancária de Saída</label>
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
                    <label className="block text-xs font-medium text-slate-300 mb-1">Data Efetiva de Pagamento</label>
                    <input
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Valor Efetivamente Pago (com juros/descontos)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={actualAmount}
                    onChange={(e) => setActualAmount(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300">
                  ⚡ <strong>Garantia de Conciliação Automática:</strong> Ao confirmar, o título será liquidado e um lançamento idêntico com status efetivado será refletido instantaneamente no Fluxo de Caixa e DRE.
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPayable(null)}
                    className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/30"
                  >
                    Confirmar Baixa & Conciliar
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

export default function ContasAPagarPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400">Carregando contas a pagar...</div>}>
      <ContasAPagarContent />
    </Suspense>
  );
}
