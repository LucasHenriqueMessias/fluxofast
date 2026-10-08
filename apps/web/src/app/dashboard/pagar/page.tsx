'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  Search, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  X, 
  DollarSign, 
  Lock,
  Building2,
  RefreshCw,
  Filter
} from 'lucide-react';
import { UserRole } from '@fluxofast/types';

interface PayableItem {
  id: string;
  supplier_name: string;
  description: string;
  original_amount: string | number;
  paid_amount: string | number;
  due_date: string;
  competence_date: string;
  status: 'PENDENTE' | 'VENCIDO' | 'PAGO';
  bank_name?: string;
  category_name?: string;
}

interface BankAccount {
  id: string;
  bank_name: string;
  current_balance: string | number;
}

function ContasAPagarContent() {
  const searchParams = useSearchParams();
  const currentRole = (searchParams.get('role') as UserRole) || 'CLIENTE';
  const tenantId = searchParams.get('tenantId') || '11111111-1111-1111-1111-111111111111';
  const email = searchParams.get('email') || '';
  const initialStatusFilter = searchParams.get('status') || 'TODOS';

  const isReadOnly = currentRole === 'CONSULTOR' || currentRole === 'GESTOR';

  const [payables, setPayables] = useState<PayableItem[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [companyName, setCompanyName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);

  // Modal de Baixa
  const [selectedPayable, setSelectedPayable] = useState<PayableItem | null>(null);
  const [selectedBankId, setSelectedBankId] = useState('');
  const [actualAmount, setActualAmount] = useState<number>(0);
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [isSubmittingBaixa, setIsSubmittingBaixa] = useState(false);
  const [isSuccessModal, setIsSuccessModal] = useState(false);

  // Carrega dados específicos do Tenant
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/financial/data?tenantId=${tenantId}&email=${encodeURIComponent(email)}`);
      if (res.ok) {
        const json = await res.json();
        setPayables(json.payables || []);
        setBankAccounts(json.bankAccounts || []);
        setCompanyName(json.tenant?.trade_name || '');
        if (json.bankAccounts && json.bankAccounts.length > 0) {
          setSelectedBankId(json.bankAccounts[0].id);
        }
      }
    } catch (err) {
      console.error('Erro ao carregar contas a pagar:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tenantId, email]);

  // Lista filtrada
  const filteredPayables = useMemo(() => {
    return payables.filter((item) => {
      const matchesSearch = 
        item.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.category_name && item.category_name.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesStatus = statusFilter === 'TODOS' || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [payables, searchTerm, statusFilter]);

  // Totais
  const totalGeral = filteredPayables.reduce((acc, curr) => acc + Number(curr.original_amount), 0);
  const totalPendente = filteredPayables.filter(p => p.status === 'PENDENTE' || p.status === 'VENCIDO').reduce((acc, curr) => acc + Number(curr.original_amount), 0);
  const totalPago = filteredPayables.filter(p => p.status === 'PAGO').reduce((acc, curr) => acc + Number(curr.paid_amount || curr.original_amount), 0);

  const handleOpenBaixa = (item: PayableItem) => {
    if (isReadOnly) return;
    setSelectedPayable(item);
    setActualAmount(Number(item.original_amount));
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setIsSuccessModal(false);
  };

  const handleConfirmBaixa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayable) return;

    setIsSubmittingBaixa(true);
    try {
      const res = await fetch('/api/financial/baixa-pagar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payableId: selectedPayable.id,
          tenantId,
          bankAccountId: selectedBankId,
          paidAmount: actualAmount,
          paymentDate,
        }),
      });

      if (res.ok) {
        setIsSuccessModal(true);
        setTimeout(() => {
          setSelectedPayable(null);
          loadData();
        }, 1500);
      } else {
        const errorData = await res.json();
        alert(errorData.message || 'Erro ao realizar baixa.');
      }
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao baixar o título.');
    } finally {
      setIsSubmittingBaixa(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-1">
            <Building2 className="h-4 w-4" />
            <span>Empresa: {companyName || 'Carregando...'}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Contas a Pagar
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Visualização exclusiva de despesas e fornecedores vinculados à sua empresa.
          </p>
        </div>

        {isReadOnly && (
          <div className="flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-500/20 px-3.5 py-2 text-xs text-amber-300">
            <Lock className="h-4 w-4" />
            <span>Modo Consulta ({currentRole}) - Edição Bloqueada</span>
          </div>
        )}
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400 font-medium">Total Listado ({filteredPayables.length} títulos)</div>
          <div className="text-xl font-bold text-white mt-1 font-mono">
            R$ {totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="text-xs text-amber-300 font-medium">Pendente / A Vencer</div>
          <div className="text-xl font-bold text-amber-400 mt-1 font-mono">
            R$ {totalPendente.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <div className="text-xs text-emerald-300 font-medium">Liquidado / Pago</div>
          <div className="text-xl font-bold text-emerald-400 mt-1 font-mono">
            R$ {totalPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Filtrar por fornecedor, descrição ou plano de contas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950/60 pl-9 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" />
            Status:
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="TODOS">Todos</option>
            <option value="PENDENTE">Pendente</option>
            <option value="VENCIDO">Vencido</option>
            <option value="PAGO">Pago</option>
          </select>
        </div>
      </div>

      {/* Tabela de Contas a Pagar */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="bg-slate-950/80 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Fornecedor / Favorecido</th>
                <th className="py-3 px-4">Plano de Contas</th>
                <th className="py-3 px-4">Competência</th>
                <th className="py-3 px-4">Vencimento</th>
                <th className="py-3 px-4 text-right">Valor Original</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Ação / Conciliação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-emerald-400" />
                    Carregando contas a pagar da empresa...
                  </td>
                </tr>
              ) : filteredPayables.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    Nenhum título encontrado para esta empresa com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredPayables.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-white">
                      <div>{item.supplier_name}</div>
                      <div className="text-[11px] font-normal text-slate-400">{item.description}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-mono text-[11px]">
                      {item.category_name || '-'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {item.competence_date}
                    </td>
                    <td className="py-3.5 px-4 font-medium">
                      <span className={item.status === 'VENCIDO' ? 'text-red-400 font-bold' : 'text-slate-300'}>
                        {item.due_date}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-white">
                      R$ {Number(item.original_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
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
                        <span className="text-[11px] text-emerald-400 font-medium">
                          Conciliado ({item.bank_name || 'Conta'})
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

      {/* Modal de Liquidação & Conciliação Automática */}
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
                  O lançamento de débito foi registrado no Fluxo de Caixa e o saldo bancário da empresa foi debitado.
                </p>
              </div>
            ) : (
              <form onSubmit={handleConfirmBaixa} className="space-y-4">
                <div className="rounded-xl bg-slate-950 p-4 border border-slate-800 text-xs space-y-1">
                  <div className="text-slate-400">Favorecido: <strong className="text-white">{selectedPayable.supplier_name}</strong></div>
                  <div className="text-slate-400">Descrição: <span className="text-slate-300">{selectedPayable.description}</span></div>
                  <div className="text-slate-400">Valor Original: <strong className="text-emerald-400">R$ {Number(selectedPayable.original_amount).toFixed(2)}</strong></div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Conta Bancária de Saída</label>
                    <select
                      value={selectedBankId}
                      onChange={(e) => setSelectedBankId(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                    >
                      {bankAccounts.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.bank_name} (Saldo: R$ {Number(b.current_balance).toFixed(2)})
                        </option>
                      ))}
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
                  <label className="block text-xs font-medium text-slate-300 mb-1">Valor Efetivamente Pago</label>
                  <input
                    type="number"
                    step="0.01"
                    value={actualAmount}
                    onChange={(e) => setActualAmount(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300">
                  ⚡ <strong>Garantia ACID:</strong> Ao confirmar, o título será quitado no contas a pagar e uma saída correspondente será lançada automaticamente no extrato e saldo da conta selecionada.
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
                    disabled={isSubmittingBaixa}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/30 disabled:opacity-50"
                  >
                    {isSubmittingBaixa ? 'Conciliando...' : 'Confirmar Baixa & Conciliar'}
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
