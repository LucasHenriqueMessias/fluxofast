'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ShieldCheck, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleMagicLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');

    // Simulação do Auth Hook do Supabase com verificação da Whitelist
    setTimeout(() => {
      if (!email.includes('@')) {
        setStatus('error');
        setErrorMessage('Por favor, informe um endereço de e-mail válido.');
        return;
      }

      setStatus('success');
    }, 1000);
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 mb-4">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">FluxoFast 2026</h1>
          <p className="text-sm text-slate-400 mt-1">Gestão de Tesouraria & DRE Gerencial de Caixa</p>
        </div>

        {status === 'success' ? (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-6 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-white">Link de Acesso Enviado!</h3>
            <p className="text-sm text-slate-300 mt-2">
              Enviamos um Magic Link para <span className="font-mono text-emerald-400">{email}</span>. Verifique sua caixa de entrada para acessar o sistema.
            </p>
            <div className="mt-6">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
              >
                Entrar no Dashboard (Simulação)
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleMagicLinkSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                E-mail Corporativo Autorizado
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  id="email"
                  type="email"
                  required
                  placeholder="seu.email@empresa.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/60 pl-10 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            {status === 'error' && (
              <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={status === 'loading'}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 active:scale-[0.99] transition-all disabled:opacity-50"
            >
              {status === 'loading' ? 'Verificando Whitelist...' : 'Receber Magic Link de Acesso'}
            </button>

            <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-4 mt-6">
              <div className="flex items-start gap-2 text-xs text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
                <p>
                  <strong>Acesso Restrito:</strong> O acesso é concedido exclusivamente a e-mails pré-cadastrados no banco pelo administrador. Usuários desconhecidos têm o login bloqueado automaticamente.
                </p>
              </div>
            </div>

            {/* Direct Demo Shortcuts */}
            <div className="pt-4 border-t border-slate-800/60 text-center">
              <p className="text-xs text-slate-500 mb-2 font-medium">Acessar Demonstração Direta:</p>
              <div className="flex justify-center gap-2">
                <Link
                  href="/dashboard?role=CLIENTE"
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition-colors"
                >
                  Perfil Cliente
                </Link>
                <Link
                  href="/dashboard?role=CONSULTOR"
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-slate-700 transition-colors"
                >
                  Perfil Consultor (Read-Only)
                </Link>
                <Link
                  href="/dashboard?role=GESTOR"
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-purple-300 hover:bg-slate-700 transition-colors"
                >
                  Perfil Gestor (Global)
                </Link>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
