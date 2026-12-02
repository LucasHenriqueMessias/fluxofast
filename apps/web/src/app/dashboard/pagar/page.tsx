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
  Filter,
  Plus,
  BookOpen
} from 'lucide-react';
import { useSession } from '@/lib/SessionContext';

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

interface CategoryItem {
  id: string;
  code: string;
  name: string;
  flow_type: string;
  dre_group: string;
  is_active: boolean;
}

function ContasAPagarContent() {
  const searchParams = useSearchParams();
  const initialStatusFilter = searchParams.get('status') || 'TODOS';

  const { role: currentRole, selectedTenantId: tenantId, isReadOnly, selectedTenant } = useSession();

  const [payables, setPayables] = useState<PayableItem[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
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

  // Modal de Criação de Novo Título
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newOriginalAmount, setNewOriginalAmount] = useState('');
  const [newDueDate, setNewDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [newCompetenceDate, setNewCompetenceDate] = useState(new Date().toISOString().split('T')[0]);
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newBankAccountId, setNewBankAccountId] = useState('');
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);
  const [createErrorMsg, setCreateErrorMsg] = useState('');

  // Carrega dados específicos do Tenant da Sessão
  const loadData = async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const [resFin, resCat] = await Promise.all([
        fetch(`/api/financial/data?tenantId=${tenantId}`),
        fetch(`/api/financial/chart-of-accounts?tenantId=${tenantId}`)
      ]);

      if (resFin.ok) {
        const json = await resFin.json();
        setPayables(json.payables || []);
        setBankAccounts(json.bankAccounts || []);
        setCompanyName(json.tenant?.trade_name || '');
        if (json.bankAccounts && json.bankAccounts.length > 0) {
          setSelectedBankId(json.bankAccounts[0].id);
          setNewBankAccountId(json.bankAccounts[0].id);
        }
      }

      if (resCat.ok) {
        const catJson = await resCat.json();
        const activeSaidas = (catJson.categories || []).filter(
          (c: CategoryItem) => c.flow_type === 'SAIDA' && c.is_active
        );
        setCategories(activeSaidas);
        if (activeSaidas.length > 0) {
          setNewCategoryId(activeSaidas[0].id);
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
  }, [tenantId]);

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
    if (!selectedPayable || isReadOnly) return;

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

  // Abrir Modal de Novo Título
  const handleOpenCreateModal = () => {
    setNewSupplierName('');
    setNewDescription('');
    setNewOriginalAmount('');
    setNewDueDate(new Date().toISOString().split('T')[0]);
    setNewCompetenceDate(new Date().toISOString().split('T')[0]);
    setCreateErrorMsg('');
    setIsCreateModalOpen(true);
  };

  // Submeter Criação de Novo Título
  const handleConfirmCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId) return;

    if (!newSupplierName.trim() || !newOriginalAmount || !newDueDate) {
      setCreateErrorMsg('Preencha os campos obrigatórios (Fornecedor, Valor e Vencimento).');
      return;
    }

    setIsSubmittingCreate(true);
    setCreateErrorMsg('');

    try {
      const res = await fetch('/api/financial/pagar/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          supplierName: newSupplierName,
          description: newDescription,
          originalAmount: Number(newOriginalAmount),
          dueDate: newDueDate,
          competenceDate: newCompetenceDate,
          chartOfAccountId: newCategoryId || null,
          bankAccountId: newBankAccountId || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setCreateErrorMsg(data.message || 'Erro ao criar título a pagar.');
        setIsSubmittingCreate(false);
        return;
      }

      setIsCreateModalOpen(false);
      await loadData();
    } catch (err) {
      console.error(err);
      setCreateErrorMsg('Erro de conexão ao cadastrar título.');
    } finally {
      setIsSubmittingCreate(false);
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
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Contas a Pagar
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Visualização exclusiva de despesas e fornecedores vinculados à sua empresa autenticada.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isReadOnly ? (
            <div className="flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-500/20 px-3.5 py-2 text-xs text-amber-300">
              <Lock className="h-4 w-4" />
              <span>Modo Consulta ({currentRole}) - Edição Bloqueada</span>
            </div>
          ) : (
            <button
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 transition-all active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              <span>+ Novo Título a Pagar</span>
            </button>
          )}
        </div>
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
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-500">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-emerald-500" />
                      <span>Carregando títulos a pagar da empresa...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredPayables.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-500">
                    Nenhum título a pagar encontrado com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredPayables.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{item.supplier_name}</div>
                      {item.description && (
                        <div className="text-[11px] text-slate-400 truncate max-w-xs">{item.description}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300 border border-slate-700">
                        <BookOpen className="h-3 w-3 text-slate-400" />
                        {item.category_name || 'Despesas Gerais'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300 font-mono">
                      {item.competence_date ? new Date(item.competence_date).toLocaleDateString('pt-BR') : '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-300 font-mono">
                      {new Date(item.due_date).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-white">
                      R$ {Number(item.original_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {item.status === 'PAGO' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-400">
                          <CheckCircle className="h-3 w-3" />
                          PAGO
                        </span>
                      ) : item.status === 'VENCIDO' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 text-[10px] font-bold text-rose-400">
                          <AlertTriangle className="h-3 w-3" />
                          VENCIDO
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 text-[10px] font-bold text-amber-400">
                          <Clock className="h-3 w-3" />
                          A VENCER
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {item.status === 'PAGO' ? (
                        <span className="text-[11px] text-emerald-400 font-medium">
                          Conciliado
                        </span>
                      ) : (
                        <button
                          onClick={() => handleOpenBaixa(item)}
                          disabled={isReadOnly}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/30 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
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

      {/* Modal de Criação de Novo Título a Pagar */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Novo Título a Pagar</h3>
              </div>
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createErrorMsg && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                {createErrorMsg}
              </div>
            )}

            <form onSubmit={handleConfirmCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Fornecedor / Favorecido *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Companhia de Energia Elétrica, Fornecedor X"
                  value={newSupplierName}
                  onChange={(e) => setNewSupplierName(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Descrição do Lançamento</label>
                <input
                  type="text"
                  placeholder="Ex: Fatura referente ao mês de Outubro"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Valor Original (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={newOriginalAmount}
                    onChange={(e) => setNewOriginalAmount(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Data de Vencimento *</label>
                  <input
                    type="date"
                    required
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Data de Competência</label>
                  <input
                    type="date"
                    value={newCompetenceDate}
                    onChange={(e) => setNewCompetenceDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Conta Bancária Prevista</label>
                  <select
                    value={newBankAccountId}
                    onChange={(e) => setNewBankAccountId(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">(Sem conta vinculada)</option>
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.bank_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center justify-between">
                  <span>Categoria / Plano de Contas Dinâmico *</span>
                  <span className="text-[10px] text-emerald-400">Classificação DRE Automática</span>
                </label>
                <select
                  value={newCategoryId}
                  onChange={(e) => setNewCategoryId(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="">(Selecione a categoria do plano de contas)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{c.code}] {c.name} — ({c.dre_group})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-500 mt-1">
                  Categorias parametrizadas pelo Consultor da sua empresa conforme a estrutura financeira oficial.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCreate}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/30 disabled:opacity-50"
                >
                  {isSubmittingCreate ? 'Salvando...' : 'Cadastrar Título a Pagar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
