'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { 
  ArrowDownCircle, 
  ArrowUpCircle, 
  Wallet, 
  CheckCircle2, 
  ShieldAlert, 
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Building2,
  RefreshCw
} from 'lucide-react';
import { useSession } from '@/lib/SessionContext';

interface BankAccount {
  id: string;
  bank_name: string;
  agency: string;
  account_number: string;
  current_balance: string | number;
  initial_balance: string | number;
}

interface FinancialData {
  tenant: {
    id: string;
    trade_name: string;
    company_name: string;
    document_cnpj: string;
  };
  bankAccounts: BankAccount[];
  payables: any[];
  receivables: any[];
  cashFlowEntries: any[];
  metrics: {
    totalBankBalance: number;
    totalPayablePending: number;
    totalReceivablePending: number;
    totalInflow: number;
    totalOutflow: number;
    netCashFlow: number;
  };
}

function DashboardOverviewContent() {
  const { role: currentRole, selectedTenantId: tenantId, isReadOnly, selectedTenant } = useSession();

  const [data, setData] = useState<FinancialData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/financial/data?tenantId=${tenantId}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Erro ao carregar dados do dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [tenantId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          <p className="text-sm font-medium">Carregando dados financeiros autorizados...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-6 text-center text-red-400">
        <p className="font-semibold">Erro ao carregar dados do tenant.</p>
        <button
          onClick={fetchData}
          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Tentar Novamente
        </button>
      </div>
    );
  }

  const { tenant, bankAccounts, metrics } = data;

  return (
    <div className="space-y-6">
      {/* Banner de Aviso de Perfil Restrito (Consultor/Gestor) */}
      {isReadOnly && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-300">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider">
                Acesso Restrito: Modo Somente Leitura ({currentRole})
              </p>
              <p className="text-xs text-amber-300/80 mt-0.5">
                Você pode auditar e analisar todas as tabelas e relatórios, mas ações de inserção ou liquidação de títulos estão desativadas.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Cabeçalho da Empresa */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold uppercase tracking-wider mb-1">
            <Building2 className="h-3.5 w-3.5" />
            <span>{tenant.trade_name} • CNPJ: {tenant.document_cnpj}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Painel Financeiro & Tesouraria
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Posição bancária em tempo real e conciliação de caixa da empresa selecionada.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/pagar?status=PENDENTE"
            className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:text-white transition-colors"
          >
            Ver Vencimentos ({data.payables.filter(p => p.status !== 'PAGO').length})
          </Link>
          <Link
            href="/dashboard/dre"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 transition-colors"
          >
            Ver DRE Completo
          </Link>
        </div>
      </div>

      {/* Contas Bancárias Reais Vinculadas a este Tenant */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
          <span>Saldos Bancários Conciliados ({tenant.trade_name})</span>
          <span className="text-[11px] text-emerald-400 font-normal">
            {bankAccounts.length} conta(s) cadastrada(s)
          </span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {bankAccounts.map((bank) => (
            <div key={bank.id} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg backdrop-blur-sm relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300 truncate">{bank.bank_name}</span>
                <span className="text-[10px] font-mono text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded">
                  Ag: {bank.agency} | CC: {bank.account_number}
                </span>
              </div>
              <div className="text-2xl font-extrabold text-white mt-3 font-mono">
                R$ {Number(bank.current_balance).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 mt-2 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Saldo atualizado no banco</span>
              </div>
            </div>
          ))}

          {/* Saldo Total Disponível */}
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 shadow-lg backdrop-blur-sm relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-300">Saldo Total Disponível</span>
              <Wallet className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-300 mt-3 font-mono">
              R$ {metrics.totalBankBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-emerald-400/80 mt-2">
              Disponibilidade imediata em caixa
            </div>
          </div>
        </div>
      </div>

      {/* Indicadores do Mês */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
          Indicadores Financeiros de Outubro/2026 ({tenant.trade_name})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Contas a Pagar Pendentes</span>
              <ArrowDownCircle className="h-4 w-4 text-amber-400" />
            </div>
            <div className="text-xl font-bold text-amber-400 mt-2 font-mono">
              R$ {metrics.totalPayablePending.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Previsão de saída</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Recebíveis Previstos</span>
              <ArrowUpCircle className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-2 font-mono">
              R$ {metrics.totalReceivablePending.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Previsão de entrada</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Entradas Conciliadas</span>
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-2 font-mono">
              + R$ {metrics.totalInflow.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Entradas em caixa no período</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Saídas Conciliadas</span>
              <TrendingDown className="h-4 w-4 text-red-400" />
            </div>
            <div className="text-xl font-bold text-red-400 mt-2 font-mono">
              - R$ {metrics.totalOutflow.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Saídas pagas no período</p>
          </div>
        </div>
      </div>

      {/* Links para Módulos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <Link 
          href="/dashboard/pagar"
          className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 hover:bg-slate-800/40 transition-colors flex items-center justify-between group"
        >
          <div>
            <h4 className="text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">
              Módulo Contas a Pagar ({tenant.trade_name})
            </h4>
            <p className="text-xs text-slate-400 mt-1">
              Consulte títulos a pagar desta empresa, filtre por fornecedor, valor e vencimento.
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-slate-500 group-hover:text-emerald-400 transition-colors" />
        </Link>

        <Link 
          href="/dashboard/receber"
          className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 hover:bg-slate-800/40 transition-colors flex items-center justify-between group"
        >
          <div>
            <h4 className="text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">
              Módulo Contas a Receber ({tenant.trade_name})
            </h4>
            <p className="text-xs text-slate-400 mt-1">
              Acompanhe previsão de recebimentos e efetue baixas automáticas com conciliação.
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-slate-500 group-hover:text-emerald-400 transition-colors" />
        </Link>
      </div>
    </div>
  );
}

export default function DashboardOverviewPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400">Carregando métricas...</div>}>
      <DashboardOverviewContent />
    </Suspense>
  );
}
