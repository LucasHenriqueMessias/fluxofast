'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { 
  LayoutDashboard, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  PieChart, 
  Scale, 
  Building2, 
  ShieldAlert, 
  LogOut,
  ChevronDown
} from 'lucide-react';
import { UserRole } from '@fluxofast/types';

function DashboardContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get('role') as UserRole | null;

  const currentRole: UserRole = roleParam || 'CLIENTE';
  const isReadOnly = currentRole === 'CONSULTOR' || currentRole === 'GESTOR';

  const mockClients = [
    { id: '1', name: 'MCI Automação & Química Ltda' },
    { id: '2', name: 'Alpha Indústria e Comércio' },
    { id: '3', name: 'Vanguard Logística & Frota' },
  ];

  const [selectedClient, setSelectedClient] = useState(mockClients[0]);

  const navItems = [
    { name: 'Visão Geral', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Contas a Pagar', href: '/dashboard/pagar', icon: ArrowDownCircle },
    { name: 'Contas a Receber', href: '/dashboard/receber', icon: ArrowUpCircle },
    { name: 'Conciliação & Caixa', href: '/dashboard/conciliacao', icon: Scale },
    { name: 'DRE de Caixa (DFC)', href: '/dashboard/dre', icon: PieChart },
  ];

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      <aside className="w-64 border-r border-slate-800 bg-slate-900/50 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800/80">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
              FF
            </div>
            <span className="font-bold text-lg tracking-tight text-white">FluxoFast</span>
          </Link>
        </div>

        <div className="p-4 border-b border-slate-800/80 bg-slate-950/30">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
            {currentRole === 'CLIENTE' ? 'Minha Empresa' : currentRole === 'CONSULTOR' ? 'Cliente Atribuído' : 'Todos os Clientes'}
          </div>

          {currentRole === 'CLIENTE' ? (
            <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
              <Building2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span className="truncate">{mockClients[0].name}</span>
            </div>
          ) : (
            <div className="relative">
              <select
                value={selectedClient.id}
                onChange={(e) => {
                  const found = mockClients.find(c => c.id === e.target.value);
                  if (found) setSelectedClient(found);
                }}
                className="w-full appearance-none rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                {mockClients.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            </div>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={`${item.href}${roleParam ? `?role=${roleParam}` : ''}`}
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

        <div className="p-4 border-t border-slate-800/80 bg-slate-950/40">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400">Papel Ativo:</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
              currentRole === 'CLIENTE'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : currentRole === 'CONSULTOR'
                ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                : 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
            }`}>
              {currentRole}
            </span>
          </div>

          {isReadOnly && (
            <div className="flex items-center gap-1.5 text-[11px] text-amber-400/90 bg-amber-500/5 border border-amber-500/20 rounded-md p-1.5 mb-3">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span>Modo Somente Leitura Ativo</span>
            </div>
          )}

          <Link
            href="/"
            className="flex items-center gap-2 text-xs text-slate-400 hover:text-red-400 transition-colors w-full mt-2"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Encerrar Sessão</span>
          </Link>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-y-auto">
        <header className="h-16 border-b border-slate-800 bg-slate-900/30 px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <h2 className="text-base font-semibold text-slate-200">
              {mockClients[0].name}
            </h2>
            {isReadOnly && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 text-xs font-semibold text-amber-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                Visualização do {currentRole} (Sem Edição)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Alternar Visão:</span>
            <Link
              href={`${pathname}?role=CLIENTE`}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                currentRole === 'CLIENTE' ? 'bg-emerald-600 text-white font-bold' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Cliente
            </Link>
            <Link
              href={`${pathname}?role=CONSULTOR`}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                currentRole === 'CONSULTOR' ? 'bg-amber-600 text-white font-bold' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Consultor
            </Link>
            <Link
              href={`${pathname}?role=GESTOR`}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                currentRole === 'GESTOR' ? 'bg-purple-600 text-white font-bold' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Gestor
            </Link>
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
    <Suspense fallback={<div className="p-8 text-slate-400">Carregando painel...</div>}>
      <DashboardContent>{children}</DashboardContent>
    </Suspense>
  );
}
