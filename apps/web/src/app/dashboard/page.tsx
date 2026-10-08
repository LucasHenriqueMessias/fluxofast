'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  ArrowDownCircle, 
  ArrowUpCircle, 
  Wallet, 
  CheckCircle2, 
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { UserRole } from '@fluxofast/types';

function DashboardOverviewContent() {
  const searchParams = useSearchParams();
  const currentRole = (searchParams.get('role') as UserRole) || 'CLIENTE';
  const isReadOnly = currentRole === 'CONSULTOR' || currentRole === 'GESTOR';

  return (
    <div className="space-y-8">
      {isReadOnly && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0" />
            <div>
              <h4 className="text-sm font-semibold text-amber-200">
                Você está em modo analítico ({currentRole})
              </h4>
              <p className="text-xs text-amber-400/80">
                A visualização de dados, relatórios e DFC está liberada, porém modificações e criação de títulos são restritas aos Clientes.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            Painel Financeiro & Tesouraria
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Posição de caixa em tempo real, conciliação e indicadores operacionais de 2026.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard/pagar?status=PENDENTE${currentRole ? `&role=${currentRole}` : ''}`}
            className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:text-white transition-colors"
          >
            Ver Vencimentos
          </Link>
          <Link
            href={`/dashboard/dre${currentRole ? `&role=${currentRole}` : ''}`}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 transition-colors"
          >
            Ver DRE Completo
          </Link>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
          Saldos Bancários Conciliados
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg backdrop-blur-sm relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">Banco Inter (Conta Corrente)</span>
              <div className="h-8 w-8 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400 font-bold text-xs">
                IN
              </div>
            </div>
            <div className="text-2xl font-extrabold text-white mt-3 font-mono">
              R$ 10.583,87
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 mt-2 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Conciliação 100% atualizada</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-lg backdrop-blur-sm relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">BTG Pactual (era Nubank)</span>
              <div className="h-8 w-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-xs">
                BTG
              </div>
            </div>
            <div className="text-2xl font-extrabold text-white mt-3 font-mono">
              R$ 4.964,08
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 mt-2 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Conciliação 100% atualizada</span>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 shadow-lg backdrop-blur-sm relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-300">Saldo Total Disponível</span>
              <Wallet className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-300 mt-3 font-mono">
              R$ 15.547,95
            </div>
            <div className="text-[11px] text-emerald-400/80 mt-2">
              Disponibilidade imediata em caixa
            </div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
          Movimentação de Caixa de Setembro/2026
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Entradas Realizadas</span>
              <ArrowDownCircle className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-2 font-mono">
              + R$ 83.264,96
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Vendas, serviços e recebíveis</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Saídas Realizadas</span>
              <ArrowUpCircle className="h-5 w-5 text-red-400" />
            </div>
            <div className="text-xl font-bold text-red-400 mt-2 font-mono">
              - R$ 89.346,51
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Fornecedores, folha e impostos</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Geração Líquida de Caixa</span>
              <span className="text-xs font-bold text-red-400 font-mono">-6.081,55</span>
            </div>
            <div className="text-xl font-bold text-white mt-2 font-mono">
              R$ 9.466,40
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Saldo de fechamento do período</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <Link 
          href={`/dashboard/pagar${currentRole ? `&role=${currentRole}` : ''}`}
          className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 hover:bg-slate-800/40 transition-colors flex items-center justify-between group"
        >
          <div>
            <h4 className="text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">
              Módulo Contas a Pagar
            </h4>
            <p className="text-xs text-slate-400 mt-1">
              Consulte títulos a pagar, filtre por fornecedor, valor e vencimento.
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-slate-500 group-hover:text-emerald-400 transition-colors" />
        </Link>

        <Link 
          href={`/dashboard/receber${currentRole ? `&role=${currentRole}` : ''}`}
          className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 hover:bg-slate-800/40 transition-colors flex items-center justify-between group"
        >
          <div>
            <h4 className="text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">
              Módulo Contas a Receber Futura
            </h4>
            <p className="text-xs text-slate-400 mt-1">
              Acompanhe previsão de recebimentos e efetue baixas automáticas.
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
