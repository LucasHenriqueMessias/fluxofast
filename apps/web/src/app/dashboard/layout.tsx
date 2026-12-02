'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard,
  BookOpen,
  Landmark, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  PieChart, 
  Scale, 
  Building2, 
  ShieldAlert, 
  ShieldCheck,
  LogOut,
  ChevronDown,
  User,
  Lock
} from 'lucide-react';
import { SessionProvider, useSession } from '@/lib/SessionContext';

function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { 
    user, 
    role, 
    selectedTenantId, 
    selectedTenant, 
    availableTenants, 
    isReadOnly, 
    loading, 
    switchTenant, 
    logout 
  } = useSession();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          <p className="text-sm font-medium">Validando sessão criptográfica segura...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const navItems = [
    { name: 'Visão Geral', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Contas a Pagar', href: '/dashboard/pagar', icon: ArrowDownCircle },
    { name: 'Contas a Receber', href: '/dashboard/receber', icon: ArrowUpCircle },
    { name: 'Conciliação Bancária', href: '/dashboard/conciliacao', icon: Scale },
    { name: 'DRE Gerencial', href: '/dashboard/dre', icon: PieChart },
    { name: 'Plano de Contas', href: '/dashboard/plano-contas', icon: BookOpen },
    { name: 'Contas Bancárias', href: '/dashboard/bancos', icon: Landmark },
  ];

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 antialiased overflow-hidden">
      {/* Sidebar de Navegação */}
      <aside className="w-64 border-r border-slate-800 bg-slate-900/50 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-600 flex items-center justify-center font-bold text-white shadow-lg shadow-emerald-500/20">
              FF
            </div>
            <div>
              <h1 className="font-bold text-base text-white tracking-tight leading-none">FluxoFast</h1>
              <span className="text-[10px] text-emerald-400 font-mono">FINANCE V2.0</span>
            </div>
          </div>
          <div title="Sessão Criptografada e Protegida" className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
            <ShieldCheck className="h-3 w-3" />
            <span>Zero-Trust</span>
          </div>
        </div>

        {/* Empresa Selecionada / Seletor Multi-Tenant */}
        <div className="p-3 border-b border-slate-800/80 bg-slate-950/30">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            <span>
              {role === 'CLIENTE' ? 'Sua Empresa (Bloqueada)' : role === 'CONSULTOR' ? 'Cliente Atribuído' : 'Empresa em Análise'}
            </span>
            {role !== 'CLIENTE' && availableTenants.length > 1 && (
              <span className="text-[10px] text-emerald-400 font-normal">
                {availableTenants.length} autorizados
              </span>
            )}
          </div>

          {role === 'CLIENTE' || availableTenants.length <= 1 ? (
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-200 p-1">
              <Building2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <div className="truncate">
                <div className="truncate">{selectedTenant?.trade_name || 'Carregando...'}</div>
                <div className="text-[10px] font-normal text-slate-400 font-mono truncate">{selectedTenant?.document_cnpj}</div>
              </div>
            </div>
          ) : (
            <div className="relative">
              <select
                value={selectedTenantId}
                onChange={(e) => switchTenant(e.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white focus:border-emerald-500 focus:outline-none pr-8 cursor-pointer"
              >
                {availableTenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.trade_name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            </div>
          )}
        </div>

        {/* Menu de Navegação */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive 
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Rodapé de Usuário & Sessão Criptográfica */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/50">
          <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-800/60">
            <div className="h-7 w-7 rounded-full bg-slate-800 flex items-center justify-center text-slate-300">
              <User className="h-3.5 w-3.5" />
            </div>
            <div className="truncate flex-1">
              <div className="text-xs font-semibold text-white truncate">{user.full_name}</div>
              <div className="text-[10px] text-slate-400 font-mono truncate">{user.email}</div>
            </div>
          </div>

          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] text-slate-400">Papel Autenticado:</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
              role === 'CLIENTE'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : role === 'CONSULTOR'
                ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                : 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
            }`}>
              {role}
            </span>
          </div>

          {isReadOnly && (
            <div className="flex items-center gap-1.5 text-[11px] text-amber-400/90 bg-amber-500/10 border border-amber-500/20 rounded-md p-1.5 mb-2">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span>Somente Leitura Ativo</span>
            </div>
          )}

          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-2 text-xs text-slate-400 hover:text-red-400 transition-colors w-full mt-1 pt-1 text-left"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Encerrar Sessão Segura</span>
          </button>
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        <header className="h-16 border-b border-slate-800 bg-slate-900/40 px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-emerald-400" />
              <h2 className="text-base font-bold text-white">
                {selectedTenant?.trade_name || 'Empresa'}
              </h2>
            </div>
            {isReadOnly && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 text-xs font-semibold text-amber-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                Visualização de {role} (Bloqueio de Edição)
              </span>
            )}
          </div>

          {/* Indicador de Segurança Ativa */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 font-medium">
              <ShieldCheck className="h-4 w-4" />
              <span>Segurança Criptográfica Ativa (Zero Trust)</span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </header>

        <div className="p-8 flex-1">
          {children}
        </div>
      </main>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <Suspense fallback={<div className="p-8 text-slate-400">Carregando painel financeiro seguro...</div>}>
        <DashboardShell>{children}</DashboardShell>
      </Suspense>
    </SessionProvider>
  );
}
