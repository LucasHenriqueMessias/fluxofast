'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { 
  BookOpen, 
  Plus, 
  Search, 
  Filter, 
  Edit3, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  X, 
  Lock, 
  Building2, 
  RefreshCw,
  Tag,
  Scale,
  ArrowDownRight,
  ArrowUpRight
} from 'lucide-react';
import { useSession } from '@/lib/SessionContext';

interface CategoryItem {
  id: string;
  tenant_id: string;
  code: string;
  name: string;
  flow_type: 'ENTRADA' | 'SAIDA' | 'TRANSFERENCIA';
  dre_group: string;
  classification: string;
  is_fixed_cost: boolean;
  is_active: boolean;
  created_at: string;
}

const DRE_GROUPS = [
  'RECEITA OPERACIONAL',
  'DEDUÇÃO DE RECEITA BRUTA',
  'CMV',
  'DESPESA ADMINISTRATIVA',
  'DESPESA RH',
  'DESPESA OPERACIONAL',
  'DESPESA DE VENDA',
  'DESPESA DE MARKETING',
  'DESPESA FINANCEIRA',
  'RECEITA NÃO-OPERACIONAL',
  'EMPRÉSTIMOS',
  'INVESTIMENTOS E AQUISIÇÕES',
  'RETIRADA SÓCIOS',
];

function PlanoContasContent() {
  const { role, selectedTenantId: tenantId, selectedTenant } = useSession();

  const isConsultor = role === 'CONSULTOR' || role === 'GESTOR';
  const isCliente = role === 'CLIENTE';

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('TODOS');
  const [groupFilter, setGroupFilter] = useState('TODOS');
  const [statusFilter, setStatusFilter] = useState('TODOS');

  // Modais
  const [isModalCreateOpen, setIsModalCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);

  // Form State
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formFlowType, setFormFlowType] = useState<'ENTRADA' | 'SAIDA'>('SAIDA');
  const [formDreGroup, setFormDreGroup] = useState('DESPESA ADMINISTRATIVA');
  const [formIsFixedCost, setFormIsFixedCost] = useState(true);
  const [formIsActive, setFormIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadCategories = async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/financial/chart-of-accounts?tenantId=${tenantId}`);
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      }
    } catch (err) {
      console.error('Erro ao carregar plano de contas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, [tenantId]);

  // Lista Filtrada
  const filteredCategories = useMemo(() => {
    return categories.filter((cat) => {
      const matchesSearch = 
        cat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cat.code.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesType = typeFilter === 'TODOS' || cat.flow_type === typeFilter;
      const matchesGroup = groupFilter === 'TODOS' || cat.dre_group === groupFilter;
      const matchesStatus = 
        statusFilter === 'TODOS' || 
        (statusFilter === 'ATIVOS' && cat.is_active) || 
        (statusFilter === 'INATIVOS' && !cat.is_active);

      return matchesSearch && matchesType && matchesGroup && matchesStatus;
    });
  }, [categories, searchTerm, typeFilter, groupFilter, statusFilter]);

  // Abrir Modal de Criação
  const handleOpenCreate = () => {
    if (!isConsultor) return;
    setFormCode('');
    setFormName('');
    setFormFlowType('SAIDA');
    setFormDreGroup('DESPESA ADMINISTRATIVA');
    setFormIsFixedCost(true);
    setFormIsActive(true);
    setErrorMsg('');
    setIsModalCreateOpen(true);
  };

  // Abrir Modal de Edição
  const handleOpenEdit = (item: CategoryItem) => {
    if (!isConsultor) return;
    setEditingCategory(item);
    setFormCode(item.code);
    setFormName(item.name);
    setFormFlowType(item.flow_type === 'ENTRADA' ? 'ENTRADA' : 'SAIDA');
    setFormDreGroup(item.dre_group);
    setFormIsFixedCost(item.is_fixed_cost);
    setFormIsActive(item.is_active);
    setErrorMsg('');
  };

  // Salvar Nova Categoria
  const handleSaveCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConsultor) return;
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/financial/chart-of-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          code: formCode,
          name: formName,
          flowType: formFlowType,
          dreGroup: formDreGroup,
          classification: formFlowType === 'ENTRADA' ? 'REC' : (formIsFixedCost ? 'F' : 'V'),
          isFixedCost: formIsFixedCost,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Erro ao criar categoria.');
        setSubmitting(false);
        return;
      }

      setIsModalCreateOpen(false);
      await loadCategories();
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Erro de conexão com o servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  // Salvar Edição
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !isConsultor) return;
    setErrorMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/financial/chart-of-accounts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingCategory.id,
          tenantId,
          code: formCode,
          name: formName,
          flowType: formFlowType,
          dreGroup: formDreGroup,
          classification: formFlowType === 'ENTRADA' ? 'REC' : (formIsFixedCost ? 'F' : 'V'),
          isFixedCost: formIsFixedCost,
          isActive: formIsActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || 'Erro ao atualizar categoria.');
        setSubmitting(false);
        return;
      }

      setEditingCategory(null);
      await loadCategories();
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Erro de conexão ao salvar alterações.');
    } finally {
      setSubmitting(false);
    }
  };

  // Alternar Ativo/Inativo Rapidamente
  const handleToggleStatus = async (item: CategoryItem) => {
    if (!isConsultor) return;
    try {
      await fetch('/api/financial/chart-of-accounts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          tenantId,
          isActive: !item.is_active,
        }),
      });
      await loadCategories();
    } catch (err) {
      console.error('Erro ao alternar status:', err);
    }
  };

  // Totais
  const totalGeral = categories.length;
  const totalEntradas = categories.filter(c => c.flow_type === 'ENTRADA').length;
  const totalSaidas = categories.filter(c => c.flow_type === 'SAIDA').length;
  const totalFixos = categories.filter(c => c.is_fixed_cost && c.flow_type === 'SAIDA').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Banner para CLIENTE indicando que apenas o CONSULTOR pode alterar */}
      {isCliente && (
        <div className="flex items-center gap-3 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4 text-blue-300">
          <Lock className="h-5 w-5 shrink-0" />
          <div className="text-xs">
            <span className="font-bold uppercase tracking-wider block mb-0.5">
              Visualização de Plano de Contas (Cliente)
            </span>
            <span>
              As categorias abaixo são os padrões oficiais da sua empresa para classificação contábil. A parametrização e inclusão de novas contas é realizada pelo seu <strong>Consultor Financeiro</strong>.
            </span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-1">
            <Building2 className="h-4 w-4" />
            <span>Empresa: {selectedTenant?.trade_name || 'Carregando...'}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <BookOpen className="h-6 w-6 text-emerald-400" />
            <span>Plano de Contas & Categorização Dinâmica</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Estrutura de plano de contas com mapeamento direto para o DRE de Caixa e cálculo do Ponto de Equilíbrio.
          </p>
        </div>

        {isConsultor && (
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 transition-all active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>+ Nova Categoria</span>
          </button>
        )}
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400 font-medium">Total de Categorias</div>
          <div className="text-xl font-bold text-white mt-1 font-mono">{totalGeral}</div>
          <p className="text-[10px] text-slate-500 mt-1">Plano de contas ativo</p>
        </div>

        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <div className="text-xs text-emerald-400 font-medium">Contas de Entrada (Receita)</div>
          <div className="text-xl font-bold text-emerald-400 mt-1 font-mono">{totalEntradas}</div>
          <p className="text-[10px] text-slate-500 mt-1">Fontes de receita operacional</p>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="text-xs text-amber-300 font-medium">Contas de Saída (Despesa)</div>
          <div className="text-xl font-bold text-amber-400 mt-1 font-mono">{totalSaidas}</div>
          <p className="text-[10px] text-slate-500 mt-1">Custos, despesas e deduções</p>
        </div>

        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
          <div className="text-xs text-blue-300 font-medium">Custos Fixos Mapeados</div>
          <div className="text-xl font-bold text-blue-400 mt-1 font-mono">{totalFixos}</div>
          <p className="text-[10px] text-slate-500 mt-1">Impactam Ponto de Equilíbrio</p>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por código (ex: DESP-05) ou nome da categoria..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950/60 pl-9 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="TODOS">Todos os Fluxos</option>
            <option value="ENTRADA">Apenas Entradas</option>
            <option value="SAIDA">Apenas Saídas</option>
            <option value="TRANSFERENCIA">Transferências</option>
          </select>

          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none max-w-[200px]"
          >
            <option value="TODOS">Todos os Grupos DRE</option>
            {DRE_GROUPS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="TODOS">Todos os Status</option>
            <option value="ATIVOS">Ativos</option>
            <option value="INATIVOS">Inativos</option>
          </select>
        </div>
      </div>

      {/* Tabela de Plano de Contas */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="bg-slate-950/80 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 w-24">Código</th>
                <th className="py-3 px-4">Nome da Categoria / Conta</th>
                <th className="py-3 px-4 text-center w-28">Tipo Fluxo</th>
                <th className="py-3 px-4">Macro-Grupo DRE</th>
                <th className="py-3 px-4 text-center w-36">Ponto de Equilíbrio</th>
                <th className="py-3 px-4 text-center w-20">Status</th>
                {isConsultor && <th className="py-3 px-4 text-center w-28">Ações (Consultor)</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {loading ? (
                <tr>
                  <td colSpan={isConsultor ? 7 : 6} className="py-12 text-center text-slate-400">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-emerald-400" />
                    Carregando plano de contas da empresa...
                  </td>
                </tr>
              ) : filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={isConsultor ? 7 : 6} className="py-12 text-center text-slate-500">
                    Nenhuma categoria encontrada com os filtros informados.
                  </td>
                </tr>
              ) : (
                filteredCategories.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-300">
                      {item.code}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {item.name}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        item.flow_type === 'ENTRADA'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : item.flow_type === 'SAIDA'
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                          : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                      }`}>
                        {item.flow_type === 'ENTRADA' ? (
                          <ArrowDownRight className="h-3 w-3" />
                        ) : (
                          <ArrowUpRight className="h-3 w-3" />
                        )}
                        {item.flow_type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block text-[11px] font-medium text-slate-300 bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/60">
                        {item.dre_group}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {item.flow_type === 'ENTRADA' ? (
                        <span className="text-[11px] text-emerald-400/80 font-mono">Receita (REC)</span>
                      ) : (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          item.is_fixed_cost
                            ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                            : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                        }`}>
                          {item.is_fixed_cost ? 'Custo Fixo (F)' : 'Custo Variável (V)'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                        item.is_active ? 'text-emerald-400' : 'text-slate-500'
                      }`}>
                        {item.is_active ? <CheckCircle className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                        {item.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    {isConsultor && (
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            title="Editar Categoria"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(item)}
                            title={item.is_active ? 'Desativar Categoria' : 'Ativar Categoria'}
                            className={`p-1.5 rounded-lg transition-colors ${
                              item.is_active 
                                ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400' 
                                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400'
                            }`}
                          >
                            {item.is_active ? <XCircle className="h-3.5 w-3.5" /> : <CheckCircle className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: CRIAR NOVA CATEGORIA (EXCLUSIVO CONSULTOR) */}
      {isModalCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <BookOpen className="h-5 w-5 text-emerald-400" />
                <span>Nova Categoria no Plano de Contas</span>
              </div>
              <button 
                onClick={() => setIsModalCreateOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="flex items-center gap-2 p-3 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveCreate} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Nome da Conta / Categoria *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Licenças de Software, Honorários Advocatícios..."
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Tipo de Movimentação *
                  </label>
                  <select
                    value={formFlowType}
                    onChange={(e) => setFormFlowType(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="SAIDA">Saída / Despesa</option>
                    <option value="ENTRADA">Entrada / Receita</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Código (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Auto se vazio"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Macro-Grupo no DRE Gerencial *
                </label>
                <select
                  value={formDreGroup}
                  onChange={(e) => setFormDreGroup(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-white focus:border-emerald-500 focus:outline-none"
                >
                  {DRE_GROUPS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              {formFlowType === 'SAIDA' && (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Comportamento no Ponto de Equilíbrio
                  </label>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => setFormIsFixedCost(true)}
                      className={`p-2 rounded-lg border text-center font-medium transition-all ${
                        formIsFixedCost 
                          ? 'border-blue-500 bg-blue-500/10 text-blue-300' 
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      Custo Fixo (F)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormIsFixedCost(false)}
                      className={`p-2 rounded-lg border text-center font-medium transition-all ${
                        !formIsFixedCost 
                          ? 'border-purple-500 bg-purple-500/10 text-purple-300' 
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      Custo Variável (V)
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalCreateOpen(false)}
                  className="rounded-xl bg-slate-800 px-4 py-2 text-slate-300 hover:bg-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {submitting ? 'Salvando...' : 'Cadastrar Categoria'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR CATEGORIA (EXCLUSIVO CONSULTOR) */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Edit3 className="h-5 w-5 text-emerald-400" />
                <span>Editar Categoria ({editingCategory.code})</span>
              </div>
              <button 
                onClick={() => setEditingCategory(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="flex items-center gap-2 p-3 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Nome da Conta / Categoria *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Tipo de Movimentação *
                  </label>
                  <select
                    value={formFlowType}
                    onChange={(e) => setFormFlowType(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="SAIDA">Saída / Despesa</option>
                    <option value="ENTRADA">Entrada / Receita</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Código Identificador
                  </label>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-white focus:border-emerald-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Macro-Grupo no DRE Gerencial *
                </label>
                <select
                  value={formDreGroup}
                  onChange={(e) => setFormDreGroup(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3 py-2.5 text-white focus:border-emerald-500 focus:outline-none"
                >
                  {DRE_GROUPS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              {formFlowType === 'SAIDA' && (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Comportamento no Ponto de Equilíbrio
                  </label>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => setFormIsFixedCost(true)}
                      className={`p-2 rounded-lg border text-center font-medium transition-all ${
                        formIsFixedCost 
                          ? 'border-blue-500 bg-blue-500/10 text-blue-300' 
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      Custo Fixo (F)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormIsFixedCost(false)}
                      className={`p-2 rounded-lg border text-center font-medium transition-all ${
                        !formIsFixedCost 
                          ? 'border-purple-500 bg-purple-500/10 text-purple-300' 
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      Custo Variável (V)
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center justify-between border-t border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                    className="rounded border-slate-800 bg-slate-950 text-emerald-500 focus:ring-0"
                  />
                  <span>Categoria Ativa no Sistema</span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingCategory(null)}
                    className="rounded-xl bg-slate-800 px-4 py-2 text-slate-300 hover:bg-slate-700"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {submitting ? 'Salvando...' : 'Salvar Alterações'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PlanoContasPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400">Carregando plano de contas...</div>}>
      <PlanoContasContent />
    </Suspense>
  );
}
