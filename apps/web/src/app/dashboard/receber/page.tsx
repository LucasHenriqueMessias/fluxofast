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

interface ReceivableItem {
  id: string;
  customer_name: string;
  document_number: string;
  description: string;
  expected_amount: string | number;
  received_amount: string | number;
  due_date: string;
  competence_date: string;
  status: 'PENDENTE' | 'VENCIDO' | 'RECEBIDO';
  bank_name?: string;
  category_name?: string;
}

interface BankAccount {
  id: string;
  bank_name: string;
  current_balance: string | number;
}

function ContasAReceberContent() {
  const searchParams = useSearchParams();
  const currentRole = (searchParams.get('role') as UserRole) || 'CLIENTE';
  const tenantId = searchParams.get('tenantId') || '11111111-1111-1111-1111-111111111111';
  const email = searchParams.get('email') || '';
  const initialStatusFilter = searchParams.get('status') || 'TODOS';

  const isReadOnly = currentRole === 'CONSULTOR' || currentRole === 'GESTOR';

  const [receivables, setReceivables] = useState<ReceivableItem[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [companyName, setCompanyName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);

  // Modal de Baixa
  const [selectedReceivable, setSelectedReceivable] = useState<ReceivableItem | null>(null);
  const [selectedBankId, setSelectedBankId] = useState('');
  const [actualAmount, setActualAmount] = useState<number>(0);
  const [receiptDate, setReceiptDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [isSubmittingBaixa, setIsSubmittingBaixa] = useState(false);
  const [isSuccessModal, setIsSuccessModal] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/financial/data?tenantId=${tenantId}&email=${encodeURIComponent(email)}`);
      if (res.ok) {
        const json = await res.json();
        setReceivables(json.receivables || []);
        setBankAccounts(json.bankAccounts || []);
        setCompanyName(json.tenant?.trade_name || '');
        if (json.bankAccounts && json.bankAccounts.length > 0) {
          setSelectedBankId(json.bankAccounts[0].id);
        }
      }
    } catch (err) {
      console.error('Erro ao carregar contas a receber:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tenantId, email]);

  const filteredReceivables = useMemo(() => {
    return receivables.filter((item) => {
      const matchesSearch = 
        item.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.document_number && item.document_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.category_name && item.category_name.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesStatus = statusFilter === 'TODOS' || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [receivables, searchTerm, statusFilter]);

  const totalGeral = filteredReceivables.reduce((acc, curr) => acc + Number(curr.expected_amount), 0);
  const totalPendente = filteredReceivables.filter(r => r.status === 'PENDENTE' || r.status === 'VENCIDO').reduce((acc, curr) => acc + Number(curr.expected_amount), 0);
  const totalRecebido = filteredReceivables.filter(r => r.status === 'RECEBIDO').reduce((acc, curr) => acc + Number(curr.received_amount || curr.expected_amount), 0);

  const handleOpenBaixa = (item: ReceivableItem) => {
    if (isReadOnly) return;
    setSelectedReceivable(item);
    setActualAmount(Number(item.expected_amount));
    setReceiptDate(new Date().toISOString().split('T')[0]);
    setIsSuccessModal(false);
  };

  const handleConfirmBaixa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReceivable) return;

    setIsSubmittingBaixa(true);
    try {
      const res = await fetch('/api/financial/baixa-receber', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receivableId: selectedReceivable.id,
          tenantId,
          bankAccountId: selectedBankId,
          receivedAmount: actualAmount,
          receiptDate,
        }),
      });

      if (res.ok) {
        setIsSuccessModal(true);
        setTimeout(() => {
          setSelectedReceivable(null);
          loadData();
        }, 1500);
      } else {
        const errorData = await res.json();
        alert(errorData.message || 'Erro ao realizar baixa.');
      }
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao liquidar recebimento.');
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
            Contas a Receber Futura
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Previsão de receitas, contratos e liquidação bancária vinculados à sua empresa.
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
          <div className="text-xs text-slate-400 font-medium">Total Listado ({filteredReceivables.length} títulos)</div>
          <div className="text-xl font-bold text-white mt-1 font-mono">
            R$ {totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="text-xs text-amber-300 font-medium">Previsão em Aberto</div>
          <div className="text-xl font-bold text-amber-400 mt-1 font-mono">
            R$ {totalPendente.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <div className="text-xs text-emerald-300 font-medium">Recebido / Em Caixa</div>
          <div className="text-xl font-bold text-emerald-400 mt-1 font-mono">
            R$ {totalRecebido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Filtrar por cliente, proposta, NF ou plano de contas..."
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
            <option value="RECEBIDO">Recebido</option>
          </select>
        </div>
      </div>

      {/* Tabela de Contas a Receber */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="bg-slate-950/80 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Cliente / Sacado</th>
                <th className="py-3 px-4">Documento / Proposta</th>
                <th className="py-3 px-4">Plano de Contas</th>
                <th className="py-3 px-4">Vencimento</th>
                <th className="py-3 px-4 text-right">Valor Previsto</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Ação / Conciliação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-emerald-400" />
                    Carregando contas a receber da empresa...
                  </td>
                </tr>
              ) : filteredReceivables.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    Nenhum recebível encontrado para esta empresa com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredReceivables.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-white">
                      <div>{item.customer_name}</div>
                      <div className="text-[11px] font-normal text-slate-400">{item.description}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-300">
                      {item.document_number || '-'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-mono text-[11px]">
                      {item.category_name || '-'}
                    </td>
                    <td className="py-3.5 px-4 font-medium">
                      <span className={item.status === 'VENCIDO' ? 'text-red-400 font-bold' : 'text-slate-300'}>
                        {item.due_date}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-white">
                      R$ {Number(item.expected_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        item.status === 'RECEBIDO'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : item.status === 'VENCIDO'
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                          : 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                      }`}>
                        {item.status === 'RECEBIDO' ? <CheckCircle className="h-3 w-3" /> : item.status === 'VENCIDO' ? <AlertTriangle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {item.status === 'RECEBIDO' ? (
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
      {selectedReceivable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Recebimento & Conciliação Bancária</h3>
              </div>
              <button 
                onClick={() => setSelectedReceivable(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isSuccessModal ? (
              <div className="p-6 text-center space-y-2">
                <CheckCircle className="h-12 w-12 text-emerald-400 mx-auto" />
                <h4 className="text-lg font-bold text-white">Recebimento Conciliado com Sucesso!</h4>
                <p className="text-xs text-slate-300">
                  O lançamento de crédito foi registrado no Fluxo de Caixa e o saldo da conta bancária foi creditado.
                </p>
              </div>
            ) : (
              <form onSubmit={handleConfirmBaixa} className="space-y-4">
                <div className="rounded-xl bg-slate-950 p-4 border border-slate-800 text-xs space-y-1">
                  <div className="text-slate-400">Cliente: <strong className="text-white">{selectedReceivable.customer_name}</strong></div>
                  <div className="text-slate-400">Doc/Proposta: <span className="text-slate-300">{selectedReceivable.document_number}</span></div>
                  <div className="text-slate-400">Valor Esperado: <strong className="text-emerald-400">R$ {Number(selectedReceivable.expected_amount).toFixed(2)}</strong></div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Conta Bancária de Destino</label>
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

                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300">
                  ⚡ <strong>Garantia ACID:</strong> Ao confirmar, o título será quitado no contas a receber e uma entrada correspondente será lançada automaticamente no extrato e saldo da conta selecionada.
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
                    disabled={isSubmittingBaixa}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/30 disabled:opacity-50"
                  >
                    {isSubmittingBaixa ? 'Conciliando...' : 'Confirmar Recebimento & Conciliar'}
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
