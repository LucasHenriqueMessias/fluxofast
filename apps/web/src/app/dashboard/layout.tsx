'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  PieChart, 
  Scale, 
  Building2, 
  ShieldAlert, 
  LogOut,
  ChevronDown,
  User,
  RefreshCw
} from 'lucide-react';
import { UserRole } from '@fluxofast/types';

interface TenantItem {
  id: string;
  company_name: string;
  trade_name: string;
  document_cnpj: string;
}

interface UserSession {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  tenant_id: string | null;
}

function DashboardContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const roleParam = searchParams.get('role') as UserRole | null;
  const tenantIdParam = searchParams.get('tenantId');
  const emailParam = searchParams.get('email');

  const [currentUser, setCurrentUser] = useState<UserSession>({
    id: '00000001-0000-0000-0000-000000000001',
    email: emailParam || (roleParam === 'CLIENTE' ? 'cliente@mci.com.br' : roleParam === 'CONSULTOR' ? 'consultor@assessoria.com.br' : 'gestor@fluxofast.com.br'),
    full_name: roleParam === 'CLIENTE' ? 'Carlos Silva' : roleParam === 'CONSULTOR' ? 'João Santos' : 'Roberta Mendes',
    role: roleParam || 'CLIENTE',
    tenant_id: tenantIdParam || '11111111-1111-1111-1111-111111111111',
  });

  const [availableTenants, setAvailableTenants] = useState<TenantItem[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(tenantIdParam || '11111111-1111-1111-1111-111111111111');
  const [loadingTenants, setLoadingTenants] = useState<boolean>(true);

  // Carrega tenants autorizados para este usuário
  useEffect(() => {
    async function loadTenants() {
      setLoadingTenants(true);
      try {
        const activeEmail = emailParam || (roleParam === 'CLIENTE' ? 'cliente@mci.com.br' : roleParam === 'CONSULTOR' ? 'consultor@assessoria.com.br' : 'gestor@fluxofast.com.br');
        const res = await fetch(`/api/user/tenants?email=${encodeURIComponent(activeEmail)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.tenants && data.tenants.length > 0) {
            setAvailableTenants(data.tenants);
            setCurrentUser(data.user);

            // Se o tenant atual não estiver na lista ou não foi definido, escolhe o primeiro autorizado
            const exists = data.tenants.some((t: TenantItem) => t.id === tenantIdParam);
            const defaultId = exists ? tenantIdParam : data.tenants[0].id;
            setSelectedTenantId(defaultId);
          }
        }
      } catch (err) {
        console.error('Erro ao carregar tenants do usuário:', err);
      } finally {
        setLoadingTenants(false);
      }
    }

    loadTenants();
  }, [emailParam, roleParam, tenantIdParam]);

  const currentRole: UserRole = currentUser.role;
  const isReadOnly = currentRole === 'CONSULTOR' || currentRole === 'GESTOR';

  const selectedTenant = availableTenants.find(t => t.id === selectedTenantId) || availableTenants[0] || {
    id: selectedTenantId,
    trade_name: 'MCI Automação',
    company_name: 'MCI Automação & Química Ltda',
    document_cnpj: '12.345.678/0001-90',
  };

  const handleTenantChange = (newTenantId: string) => {
    setSelectedTenantId(newTenantId);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tenantId', newTenantId);
    params.set('role', currentRole);
    if (currentUser.email) params.set('email', currentUser.email);
    router.push(`${pathname}?${params.toString()}`);
  };

  const navItems = [
    { name: 'Visão Geral', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Contas a Pagar', href: '/dashboard/pagar', icon: ArrowDownCircle },
    { name: 'Contas a Receber', href: '/dashboard/receber', icon: ArrowUpCircle },
    { name: 'Conciliação & Caixa', href: '/dashboard/conciliacao', icon: Scale },
    { name: 'DRE de Caixa (DFC)', href: '/dashboard/dre', icon: PieChart },
  ];

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      <aside className="w-64 border-r border-slate-800 bg-slate-900/60 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800/80">
          <Link href={`/dashboard?tenantId=${selectedTenantId}&role=${currentRole}&email=${encodeURIComponent(currentUser.email)}`} className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
              FF
            </div>
            <span className="font-bold text-lg tracking-tight text-white">FluxoFast</span>
          </Link>
        </div>

        {/* Informações do Tenant / Empresa Ativa */}
        <div className="p-4 border-b border-slate-800/80 bg-slate-950/40">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
            <span>
              {currentRole === 'CLIENTE' ? 'Sua Empresa' : currentRole === 'CONSULTOR' ? 'Cliente Atribuído' : 'Empresa em Análise'}
            </span>
            {currentRole !== 'CLIENTE' && availableTenants.length > 1 && (
              <span className="text-[10px] text-emerald-400 font-normal">
                {availableTenants.length} autorizados
              </span>
            )}
          </div>

          {currentRole === 'CLIENTE' || availableTenants.length <= 1 ? (
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-200 p-1">
              <Building2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <div className="truncate">
                <div className="truncate">{selectedTenant.trade_name}</div>
                <div className="text-[10px] font-normal text-slate-400 font-mono truncate">{selectedTenant.document_cnpj}</div>
              </div>
            </div>
          ) : (
            <div className="relative">
              <select
                value={selectedTenantId}
                onChange={(e) => handleTenantChange(e.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white focus:border-emerald-500 focus:outline-none pr-8"
              >
                {availableTenants.map(t => (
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
            const queryParams = new URLSearchParams();
            queryParams.set('tenantId', selectedTenantId);
            queryParams.set('role', currentRole);
            if (currentUser.email) queryParams.set('email', currentUser.email);

            return (
              <Link
                key={item.href}
                href={`${item.href}?${queryParams.toString()}`}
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

        {/* Rodapé de Usuário & Sessão */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/50">
          <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-800/60">
            <div className="h-7 w-7 rounded-full bg-slate-800 flex items-center justify-center text-slate-300">
              <User className="h-3.5 w-3.5" />
            </div>
            <div className="truncate flex-1">
              <div className="text-xs font-semibold text-white truncate">{currentUser.full_name}</div>
              <div className="text-[10px] text-slate-400 font-mono truncate">{currentUser.email}</div>
            </div>
          </div>

          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] text-slate-400">Papel:</span>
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
            <div className="flex items-center gap-1.5 text-[11px] text-amber-400/90 bg-amber-500/10 border border-amber-500/20 rounded-md p-1.5 mb-2">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span>Somente Leitura Ativo</span>
            </div>
          )}

          <Link
            href="/"
            className="flex items-center gap-2 text-xs text-slate-400 hover:text-red-400 transition-colors w-full mt-1 pt-1"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Encerrar Sessão</span>
          </Link>
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <main className="flex-1 flex flex-col overflow-y-auto">
        <header className="h-16 border-b border-slate-800 bg-slate-900/40 px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-emerald-400" />
              <h2 className="text-base font-bold text-white">
                {selectedTenant.trade_name}
              </h2>
            </div>
            {isReadOnly && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 text-xs font-semibold text-amber-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                Visualização de {currentRole} (Bloqueio de Edição)
              </span>
            )}
          </div>

          {/* Troca Rápida de Usuário de Demonstração */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Alternar Usuário de Teste:</span>
            <Link
              href={`/dashboard?role=CLIENTE&email=cliente@mci.com.br&tenantId=11111111-1111-1111-1111-111111111111`}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                currentUser.email === 'cliente@mci.com.br' ? 'bg-emerald-600 text-white font-bold' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Carlos (MCI)
            </Link>
            <Link
              href={`/dashboard?role=CLIENTE&email=cliente@alpha.com.br&tenantId=22222222-2222-2222-2222-222222222222`}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                currentUser.email === 'cliente@alpha.com.br' ? 'bg-emerald-600 text-white font-bold' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Fernanda (Alpha)
            </Link>
            <Link
              href={`/dashboard?role=CONSULTOR&email=consultor@assessoria.com.br&tenantId=11111111-1111-1111-1111-111111111111`}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                currentRole === 'CONSULTOR' ? 'bg-amber-600 text-white font-bold' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              João (Consultor)
            </Link>
            <Link
              href={`/dashboard?role=GESTOR&email=gestor@fluxofast.com.br&tenantId=11111111-1111-1111-1111-111111111111`}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                currentRole === 'GESTOR' ? 'bg-purple-600 text-white font-bold' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Roberta (Gestora)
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
    <Suspense fallback={<div className="p-8 text-slate-400">Carregando painel financeiro...</div>}>
      <DashboardContent>{children}</DashboardContent>
    </Suspense>
  );
}
