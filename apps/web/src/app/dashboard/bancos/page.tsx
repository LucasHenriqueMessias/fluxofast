'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { 
  Landmark, 
  Plus, 
  Search, 
  Filter, 
  Edit3, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  X, 
  Building2, 
  RefreshCw,
  Wallet,
  ArrowRightLeft,
  ArrowUpRight,
  ArrowDownRight,
  CreditCard,
  Lock,
  ArrowRight
} from 'lucide-react';
import { useSession } from '@/lib/SessionContext';

interface BankAccountItem {
  id: string;
  tenant_id: string;
  bank_name: string;
  agency?: string;
  account_number?: string;
  initial_balance: string | number;
  current_balance: string | number;
  initial_date: string;
  is_active: boolean;
  created_at: string;
  payable_count?: number;
  receivable_count?: number;
  movement_count?: number;
}

const QUICK_BANKS = [
  'Banco Inter',
  'BTG Pactual Empresas',
  'Itaú Unibanco',
  'Bradesco Prime',
  'Banco Santander',
  'Banco do Brasil',
  'Nubank PJ',
  'Caixa Interno (Espécie)',
];

function BancosContent() {
  const { role, selectedTenantId: tenantId, selectedTenant } = useSession();

  const isConsultor = role === 'CONSULTOR' || role === 'GESTOR';

  const [bankAccounts, setBankAccounts] = useState<BankAccountItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');

  // Modais de Criação e Edição
  const [isModalCreateOpen, setIsModalCreateOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BankAccountItem | null>(null);

  // Form State de Criação/Edição
  const [formBankName, setFormBankName] = useState('');
  const [formAgency, setFormAgency] = useState('');
  const [formAccountNumber, setFormAccountNumber] = useState('');
  const [formInitialBalance, setFormInitialBalance] = useState('');
  const [formInitialDate, setFormInitialDate] = useState(new Date().toISOString().split('T')[0]);
  const [formIsActive, setFormIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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

  const loadBankAccounts = async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/financial/bank-accounts?tenantId=${tenantId}`);
      if (res.ok) {
        const data = await res.json();
        const accounts = data.bankAccounts || [];
        setBankAccounts(accounts);
        
        // Inicializa seletores de transferência
        const activeOnes = accounts.filter((a: BankAccountItem) => a.is_active);
        if (activeOnes.length >= 2) {
          setTransferFromBankId(activeOnes[0].id);
          setTransferToBankId(activeOnes[1].id);
        } else if (activeOnes.length === 1) {
          setTransferFromBankId(activeOnes[0].id);
        }
      }
    } catch (err) {
      console.error('Erro ao carregar contas bancárias:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBankAccounts();
  }, [tenantId]);

  // Lista Filtrada
  const filteredAccounts = useMemo(() => {
    return bankAccounts.filter((acc) => {
      const matchesSearch = 
        acc.bank_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (acc.agency && acc.agency.includes(searchTerm)) ||
        (acc.account_number && acc.account_number.includes(searchTerm));
      
      const matchesStatus = 
        statusFilter === 'TODOS' || 
        (statusFilter === 'ATIVOS' && acc.is_active) || 
        (statusFilter === 'INATIVOS' && !acc.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [bankAccounts, searchTerm, statusFilter]);

  // Totais
  const totalContas = bankAccounts.length;
  const contasAtivas = bankAccounts.filter(a => a.is_active).length;
  const saldoTotalConsolidado = bankAccounts
    .filter(a => a.is_active)
    .reduce((acc, curr) => acc + Number(curr.current_balance), 0);
  const saldoInicialTotal = bankAccounts
    .filter(a => a.is_active)
    .reduce((acc, curr) => acc + Number(curr.initial_balance), 0);

  // Abrir Modal de Criação
  const handleOpenCreate = () => {
    setFormBankName('');
    setFormAgency('');
    setFormAccountNumber('');
    setFormInitialBalance('0.00');
    setFormInitialDate(new Date().toISOString().split('T')[0]);
    setFormIsActive(true);
    setErrorMsg('');
    setIsModalCreateOpen(true);
  };

  // Abrir Modal de Edição
  const handleOpenEdit = (item: BankAccountItem) => {
    setEditingAccount(item);
    setFormBankName(item.bank_name);
    setFormAgency(item.agency || '');
    setFormAccountNumber(item.account_number || '');
    setFormInitialBalance(String(item.initial_balance));
    setFormInitialDate(
      item.initial_date ? new Date(item.initial_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
    );
    setFormIsActive(item.is_active);
    setErrorMsg('');
  };

  // Abrir Modal de Transferência
  const handleOpenTransfer = () => {
    const activeOnes = bankAccounts.filter(a => a.is_active);
    if (activeOnes.length < 2) {
      alert('Para realizar uma transferência entre contas, é necessário ter pelo menos 2 contas bancárias ativas cadastradas.');
      return;
    }
    setTransferFromBankId(activeOnes[0].id);
    setTransferToBankId(activeOnes[1].id);
    setTransferAmount('');
    setTransferDate(new Date().toISOString().split('T')[0]);
    setTransferDescription('');
    setTransferErrorMsg('');
    setTransferSuccessMsg('');
    setIsModalTransferOpen(true);
  };

  // Salvar Nova Conta
  const handleSaveCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId) return;

    if (!formBankName.trim()) {
      setErrorMsg('Informe o nome da instituição financeira ou banco.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/financial/bank-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          bankName: formBankName,
          agency: formAgency,
          accountNumber: formAccountNumber,
          initialBalance: Number(formInitialBalance || 0),
          initialDate: formInitialDate,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Erro ao cadastrar conta bancária.');
        setSubmitting(false);
        return;
      }

      setIsModalCreateOpen(false);
      await loadBankAccounts();
    } catch (err) {
      console.error(err);
      setErrorMsg('Erro de conexão com o servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  // Salvar Edição
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount || !tenantId) return;

    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/financial/bank-accounts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingAccount.id,
          tenantId,
          bankName: formBankName,
          agency: formAgency,
          accountNumber: formAccountNumber,
          initialBalance: Number(formInitialBalance || 0),
          initialDate: formInitialDate,
          isActive: formIsActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Erro ao atualizar conta bancária.');
        setSubmitting(false);
        return;
      }

      setEditingAccount(null);
      await loadBankAccounts();
    } catch (err) {
      console.error(err);
      setErrorMsg('Erro de conexão ao salvar alterações.');
    } finally {
      setSubmitting(false);
    }
  };

  // Submeter Transferência entre Contas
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
          transferDate: transferDate,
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
        loadBankAccounts();
      }, 1500);
    } catch (err) {
      console.error(err);
      setTransferErrorMsg('Erro de conexão com o servidor.');
    } finally {
      setSubmittingTransfer(false);
    }
  };

  // Alternar Status
  const handleToggleStatus = async (item: BankAccountItem) => {
    if (!tenantId) return;
    try {
      await fetch('/api/financial/bank-accounts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          tenantId,
          isActive: !item.is_active,
        }),
      });
      await loadBankAccounts();
    } catch (err) {
      console.error('Erro ao alternar status:', err);
    }
  };

  // Excluir Conta
  const handleDelete = async (item: BankAccountItem) => {
    if (!tenantId) return;
    const confirmDelete = window.confirm(
      `Deseja realmente excluir ou inativar a conta "${item.bank_name}"?`
    );
    if (!confirmDelete) return;

    try {
      const res = await fetch(`/api/financial/bank-accounts?id=${item.id}&tenantId=${tenantId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        await loadBankAccounts();
      } else {
        alert(data.message || 'Erro ao excluir conta.');
      }
    } catch (err) {
      console.error('Erro ao excluir conta bancária:', err);
    }
  };

  const fromAccountObj = bankAccounts.find(b => b.id === transferFromBankId);
  const toAccountObj = bankAccounts.find(b => b.id === transferToBankId);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-1">
            <Building2 className="h-4 w-4" />
            <span>Empresa: {selectedTenant?.trade_name || 'Carregando...'}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Landmark className="h-6 w-6 text-emerald-400" />
            <span>Contas Bancárias & Caixas</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Gestão de contas correntes, aplicações e caixas físicos para liquidação e conciliação financeira.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleOpenTransfer}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-500 transition-all active:scale-[0.98]"
          >
            <ArrowRightLeft className="h-4 w-4" />
            <span>Transferência entre Contas</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 transition-all active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>+ Nova Conta</span>
          </button>
        </div>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400 font-medium">Total de Contas</div>
          <div className="text-xl font-bold text-white mt-1 font-mono">{totalContas}</div>
          <div className="text-[11px] text-slate-500 mt-1">{contasAtivas} ativas para movimentação</div>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <div className="text-xs text-emerald-300 font-medium">Saldo Consolidado Atual</div>
          <div className={`text-xl font-bold mt-1 font-mono ${saldoTotalConsolidado >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            R$ {saldoTotalConsolidado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-emerald-500/80 mt-1">Saldo somado das contas ativas</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400 font-medium">Saldo Inicial Total</div>
          <div className="text-xl font-bold text-white mt-1 font-mono">
            R$ {saldoInicialTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Marco zero de conciliação</div>
        </div>

        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
          <div className="text-xs text-blue-300 font-medium">Perfil de Acesso</div>
          <div className="text-base font-bold text-white mt-1 flex items-center gap-1.5">
            <span className="capitalize">{role?.toLowerCase()}</span>
            <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full font-normal">
              {isConsultor ? 'Gestão Plena' : 'Operação'}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Permissão para criar e transferir</div>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por banco, agência ou número de conta..."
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
            <option value="TODOS">Todas as Contas</option>
            <option value="ATIVOS">Apenas Ativas</option>
            <option value="INATIVOS">Apenas Inativas</option>
          </select>
        </div>
      </div>

      {/* Grid de Cartões de Contas Bancárias */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-16 text-center text-slate-500">
            <div className="flex items-center justify-center gap-2">
              <RefreshCw className="h-5 w-5 animate-spin text-emerald-500" />
              <span>Carregando contas bancárias da empresa...</span>
            </div>
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-500 rounded-2xl border border-slate-800 bg-slate-900/40">
            <Landmark className="h-10 w-10 text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-400">Nenhuma conta bancária encontrada.</p>
            <p className="text-xs text-slate-500 mt-1">Clique em "+ Nova Conta" para cadastrar uma conta.</p>
          </div>
        ) : (
          filteredAccounts.map((item) => {
            const currentBalanceNum = Number(item.current_balance);
            const initialBalanceNum = Number(item.initial_balance);
            const isNegative = currentBalanceNum < 0;

            return (
              <div 
                key={item.id}
                className={`rounded-2xl border transition-all p-5 flex flex-col justify-between ${
                  item.is_active 
                    ? 'border-slate-800 bg-slate-900/70 hover:border-slate-700 shadow-lg' 
                    : 'border-slate-900 bg-slate-950/50 opacity-60'
                }`}
              >
                <div>
                  {/* Topo do Card */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <Landmark className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white tracking-tight leading-snug">
                          {item.bank_name}
                        </h3>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                          {item.agency ? `Ag: ${item.agency}` : ''} {item.account_number ? `• Cc: ${item.account_number}` : ''}
                          {!item.agency && !item.account_number && '(Sem agência/conta informada)'}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleStatus(item)}
                      title={item.is_active ? 'Clique para inativar' : 'Clique para reativar'}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                        item.is_active
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-rose-500/10 hover:border-rose-500/30 hover:text-rose-400'
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-emerald-500/10 hover:border-emerald-500/30 hover:text-emerald-400'
                      }`}
                    >
                      {item.is_active ? (
                        <>
                          <CheckCircle className="h-2.5 w-2.5" />
                          <span>Ativa</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-2.5 w-2.5" />
                          <span>Inativa</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Saldos */}
                  <div className="space-y-2 rounded-xl bg-slate-950/60 p-3.5 border border-slate-800/80 mb-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Saldo Atual Conciliado:</span>
                      <span className={`font-mono font-bold text-base ${isNegative ? 'text-rose-400' : 'text-emerald-400'}`}>
                        R$ {currentBalanceNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-800/60 text-slate-500">
                      <span>Saldo Inicial:</span>
                      <span className="font-mono text-slate-300">
                        R$ {initialBalanceNum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        {item.initial_date && ` (${new Date(item.initial_date).toLocaleDateString('pt-BR')})`}
                      </span>
                    </div>
                  </div>

                  {/* Informações de Vínculos */}
                  <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-slate-400 mb-4">
                    <div className="rounded-lg bg-slate-950/40 p-2 border border-slate-800/60">
                      <div className="font-bold text-white font-mono">{item.payable_count || 0}</div>
                      <div className="text-[9px] text-slate-500 uppercase">A Pagar</div>
                    </div>
                    <div className="rounded-lg bg-slate-950/40 p-2 border border-slate-800/60">
                      <div className="font-bold text-white font-mono">{item.receivable_count || 0}</div>
                      <div className="text-[9px] text-slate-500 uppercase">A Receber</div>
                    </div>
                    <div className="rounded-lg bg-slate-950/40 p-2 border border-slate-800/60">
                      <div className="font-bold text-white font-mono">{item.movement_count || 0}</div>
                      <div className="text-[9px] text-slate-500 uppercase">Extrato</div>
                    </div>
                  </div>
                </div>

                {/* Rodapé de Ações */}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800/80">
                  <button
                    onClick={() => handleOpenEdit(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-slate-400" />
                    <span>Editar</span>
                  </button>

                  <button
                    onClick={() => handleDelete(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 border border-rose-500/20 hover:border-rose-500 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:text-white transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remover</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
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
                <h4 className="text-lg font-bold text-white">Transferência Concluída com Sucesso!</h4>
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
                      {bankAccounts.filter(b => b.is_active).map(b => (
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
                      {bankAccounts.filter(b => b.is_active).map(b => (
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
                    placeholder="Ex: Transferência de saldo via PIX para folha de pagamento"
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

      {/* Modal de Criação de Conta Bancária */}
      {isModalCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Landmark className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Cadastrar Nova Conta Bancária</h3>
              </div>
              <button 
                onClick={() => setIsModalCreateOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}

            {/* Sugestões Rápidas */}
            <div>
              <span className="text-[11px] text-slate-400 font-medium block mb-1.5">
                Seleção Rápida de Bancos Parceiros:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_BANKS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setFormBankName(b)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                      formBankName === b
                        ? 'bg-emerald-600 border-emerald-500 text-white font-bold'
                        : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSaveCreate} className="space-y-3.5 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Nome da Instituição / Banco *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Banco Inter, Itaú Empresas, Caixa Físico"
                  value={formBankName}
                  onChange={(e) => setFormBankName(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Agência (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 0001, 1234-5"
                    value={formAgency}
                    onChange={(e) => setFormAgency(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Conta Corrente (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 109283-4"
                    value={formAccountNumber}
                    onChange={(e) => setFormAccountNumber(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Saldo Inicial (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={formInitialBalance}
                    onChange={(e) => setFormInitialBalance(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Data do Saldo Inicial *
                  </label>
                  <input
                    type="date"
                    required
                    value={formInitialDate}
                    onChange={(e) => setFormInitialDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300">
                💡 <strong>Dica de Conciliação:</strong> O saldo inicial representa a foto do extrato bancário no momento de início do fluxo de caixa. O saldo atual é atualizado automaticamente conforme liquidações ocorrem.
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalCreateOpen(false)}
                  className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/30 disabled:opacity-50"
                >
                  {submitting ? 'Salvando...' : 'Cadastrar Conta Bancária'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Edição de Conta Bancária */}
      {editingAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Edit3 className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Editar Conta Bancária</h3>
              </div>
              <button 
                onClick={() => setEditingAccount(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Nome da Instituição / Banco *
                </label>
                <input
                  type="text"
                  required
                  value={formBankName}
                  onChange={(e) => setFormBankName(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Agência</label>
                  <input
                    type="text"
                    value={formAgency}
                    onChange={(e) => setFormAgency(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Conta Corrente</label>
                  <input
                    type="text"
                    value={formAccountNumber}
                    onChange={(e) => setFormAccountNumber(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Saldo Inicial (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formInitialBalance}
                    onChange={(e) => setFormInitialBalance(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm font-mono font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Data do Saldo Inicial</label>
                  <input
                    type="date"
                    value={formInitialDate}
                    onChange={(e) => setFormInitialDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="accountIsActive"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="rounded border-slate-800 bg-slate-950 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <label htmlFor="accountIsActive" className="text-xs text-slate-300 font-medium cursor-pointer">
                  Conta Ativa (disponível para lançamentos e conciliação)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 shadow-md shadow-emerald-600/30 disabled:opacity-50"
                >
                  {submitting ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BancosPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400">Carregando contas bancárias...</div>}>
      <BancosContent />
    </Suspense>
  );
}
