'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UserRole } from '@fluxofast/types';

export interface SessionUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  tenant_id: string | null;
}

export interface TenantItem {
  id: string;
  company_name: string;
  trade_name: string;
  document_cnpj: string;
}

interface SessionContextValue {
  user: SessionUser | null;
  role: UserRole;
  selectedTenantId: string;
  selectedTenant: TenantItem | null;
  availableTenants: TenantItem[];
  isReadOnly: boolean;
  loading: boolean;
  switchTenant: (tenantId: string) => void;
  logout: () => Promise<void>;
  reloadSession: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [availableTenants, setAvailableTenants] = useState<TenantItem[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  const fetchSessionAndTenants = async () => {
    try {
      setLoading(true);
      // 1. Obtém a sessão criptográfica autenticada (independente de parâmetros de URL)
      const meRes = await fetch('/api/auth/me');
      if (!meRes.ok) {
        router.push('/');
        return;
      }

      const meData = await meRes.json();
      if (!meData.authenticated || !meData.user) {
        router.push('/');
        return;
      }

      const currentUser: SessionUser = meData.user;
      setUser(currentUser);

      // 2. Obtém empresas autorizadas para esta sessão
      const tenantsRes = await fetch('/api/user/tenants');
      if (tenantsRes.ok) {
        const tenantsData = await tenantsRes.json();
        const list: TenantItem[] = tenantsData.tenants || [];
        setAvailableTenants(list);

        // Define a empresa ativa
        if (currentUser.role === 'CLIENTE') {
          // Cliente fica estritamente na sua empresa
          setSelectedTenantId(currentUser.tenant_id || (list[0]?.id || ''));
        } else {
          // Consultor ou Gestor: usa o selecionado ou o primeiro autorizado
          setSelectedTenantId((prev) => {
            const exists = list.some(t => t.id === prev);
            return exists ? prev : (list[0]?.id || '');
          });
        }
      }
    } catch (err) {
      console.error('Erro ao validar sessão segura:', err);
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionAndTenants();
  }, []);

  const switchTenant = (tenantId: string) => {
    if (!user) return;
    if (user.role === 'CLIENTE') {
      console.warn('Tentativa de alternar tenant ignorada: usuário com perfil CLIENTE é restrito à sua empresa.');
      return;
    }
    const exists = availableTenants.some(t => t.id === tenantId);
    if (exists) {
      setSelectedTenantId(tenantId);
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      // Ignora erro de rede no logout
    }
    setUser(null);
    router.push('/');
  };

  const role: UserRole = user?.role || 'CLIENTE';
  const isReadOnly = role === 'CONSULTOR' || role === 'GESTOR';
  const selectedTenant = availableTenants.find(t => t.id === selectedTenantId) || availableTenants[0] || null;

  return (
    <SessionContext.Provider
      value={{
        user,
        role,
        selectedTenantId,
        selectedTenant,
        availableTenants,
        isReadOnly,
        loading,
        switchTenant,
        logout,
        reloadSession: fetchSessionAndTenants,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession deve ser usado dentro de um SessionProvider.');
  }
  return context;
}
