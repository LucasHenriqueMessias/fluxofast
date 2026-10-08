'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Mail, 
  Lock, 
  KeyRound, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  RotateCcw,
  UserCheck,
  Building2
} from 'lucide-react';

interface AuthStatus {
  allowed: boolean;
  has_password: boolean;
  first_access: boolean;
  email: string;
  full_name: string;
  role: 'CLIENTE' | 'CONSULTOR' | 'GESTOR';
  tenant_id: string | null;
  message?: string;
}

export default function LoginPage() {
  const router = useRouter();

  // Estados do formulário
  const [step, setStep] = useState<'email' | 'first_access' | 'password' | 'success'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);

  // 1. Passo 1: Verificar Whitelist e Status do Usuário
  const handleCheckEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await res.json();

      if (!res.ok || !data.allowed) {
        setErrorMessage(data.message || 'E-mail não autorizado na Whitelist.');
        setLoading(false);
        return;
      }

      setAuthStatus(data);

      if (data.first_access || !data.has_password) {
        setStep('first_access');
      } else {
        setStep('password');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage('Erro de conexão ao verificar o e-mail no servidor.');
    } finally {
      setLoading(false);
    }
  };

  // 2. Passo 2A: Cadastrar Senha no Primeiro Acesso
  const handleRegisterPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (password.length < 6) {
      setErrorMessage('A senha deve conter no mínimo 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('As senhas digitadas não conferem.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/register-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          confirmPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMessage(data.message || 'Falha ao cadastrar senha.');
        setLoading(false);
        return;
      }

      setStep('success');
      setSuccessMessage('Senha cadastrada com sucesso! Acessando a plataforma...');

      setTimeout(() => {
        const user = data.user;
        router.push(`/dashboard?role=${user.role}&tenantId=${user.tenant_id || ''}`);
      }, 1200);
    } catch (err: any) {
      console.error(err);
      setErrorMessage('Erro de conexão ao salvar a senha.');
      setLoading(false);
    }
  };

  // 3. Passo 2B: Login com Senha Já Cadastrada
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMessage(data.message || 'Senha incorreta ou usuário inválido.');
        setLoading(false);
        return;
      }

      setStep('success');
      setSuccessMessage('Autenticação autorizada! Redirecionando...');

      setTimeout(() => {
        const user = data.user;
        router.push(`/dashboard?role=${user.role}&tenantId=${user.tenant_id || ''}`);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setErrorMessage('Erro de conexão ao realizar o login.');
      setLoading(false);
    }
  };

  // 4. Resetar senhas de teste para recomeçar o fluxo de primeiro acesso
  const handleResetDemoPasswords = async () => {
    if (!confirm('Deseja resetar as senhas de todos os usuários para testar o "Primeiro Acesso" novamente?')) {
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-demo', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        setStep('email');
        setPassword('');
        setConfirmPassword('');
        setErrorMessage('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFillEmail = (demoEmail: string) => {
    setEmail(demoEmail);
    setErrorMessage('');
    setStep('email');
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl backdrop-blur-xl">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 mb-4">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">FluxoFast 2026</h1>
          <p className="text-sm text-slate-400 mt-1">Gestão de Tesouraria & DRE Gerencial de Caixa</p>
        </div>

        {/* MENSAGEM DE SUCESSO / REDIRECIONAMENTO */}
        {step === 'success' && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-6 text-center animate-fade-in">
            <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto mb-3 animate-bounce" />
            <h3 className="text-lg font-semibold text-white">Acesso Confirmado!</h3>
            <p className="text-sm text-slate-300 mt-2">{successMessage}</p>
          </div>
        )}

        {/* PASSO 1: INFORMAR E-MAIL CORPORATIVO */}
        {step === 'email' && (
          <form onSubmit={handleCheckEmail} className="space-y-4">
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
              <p className="text-[11px] text-slate-400 mt-1.5">
                Identificaremos se este é seu primeiro acesso para criação de senha.
              </p>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 active:scale-[0.99] transition-all disabled:opacity-50"
            >
              {loading ? 'Verificando...' : (
                <>
                  <span>Continuar</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* PASSO 2A: PRIMEIRO ACESSO - CADASTRAR SENHA */}
        {step === 'first_access' && (
          <form onSubmit={handleRegisterPassword} className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 mb-2">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
                <Sparkles className="h-4 w-4" />
                <span>Primeiro Acesso Detectado!</span>
              </div>
              <p className="text-xs text-slate-300">
                Olá, <strong className="text-white">{authStatus?.full_name}</strong>! Crie uma senha pessoal de segurança para ativar sua conta na plataforma.
              </p>
              <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-slate-500" />
                <span className="font-mono text-emerald-300">{email}</span>
                <span className="text-slate-600">|</span>
                <span className="uppercase font-semibold text-amber-300">{authStatus?.role}</span>
              </div>
            </div>

            <div>
              <label htmlFor="new_password" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Crie sua Senha
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <KeyRound className="h-5 w-5" />
                </div>
                <input
                  id="new_password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Mínimo de 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/60 pl-10 pr-10 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirm_password" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Confirme sua Senha
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  id="confirm_password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  placeholder="Repita a senha criada"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/60 pl-10 pr-10 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-200"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 active:scale-[0.99] transition-all disabled:opacity-50"
            >
              {loading ? 'Cadastrando Senha...' : (
                <>
                  <KeyRound className="h-4 w-4" />
                  <span>Cadastrar Senha e Acessar</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('email');
                setErrorMessage('');
              }}
              className="w-full text-center text-xs text-slate-400 hover:text-slate-200 pt-2"
            >
              ← Voltar e alterar e-mail
            </button>
          </form>
        )}

        {/* PASSO 2B: USUÁRIO COM SENHA CADASTRADA - DIGITAR SENHA */}
        {step === 'password' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 mb-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-400">Autenticando como:</div>
                  <div className="text-sm font-semibold text-white">{authStatus?.full_name}</div>
                  <div className="text-xs font-mono text-emerald-400">{email}</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-1 rounded bg-slate-800 border border-slate-700 text-amber-300 uppercase">
                  {authStatus?.role}
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="login_password" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Senha de Acesso
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  id="login_password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  placeholder="Digite sua senha cadastrada"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/60 pl-10 pr-10 py-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500 active:scale-[0.99] transition-all disabled:opacity-50"
            >
              {loading ? 'Entrando...' : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>Entrar no Sistema</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('email');
                setPassword('');
                setErrorMessage('');
              }}
              className="w-full text-center text-xs text-slate-400 hover:text-slate-200 pt-2"
            >
              ← Trocar de usuário / e-mail
            </button>
          </form>
        )}

        {/* E-MAILS DE DEMONSTRAÇÃO PRÉ-CONFIGURADOS */}
        <div className="pt-6 border-t border-slate-800/80 mt-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5 text-center">
            Usuários de Teste (Clique para preencher):
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleFillEmail('cliente@mci.com.br')}
              className="p-2.5 rounded-lg border border-slate-800 bg-slate-950/60 hover:border-emerald-500/50 hover:bg-emerald-950/20 text-left transition-all"
            >
              <div className="font-semibold text-emerald-400">Carlos Silva</div>
              <div className="text-[11px] text-slate-400 truncate">cliente@mci.com.br</div>
              <div className="text-[10px] text-slate-500">MCI Automação (Cliente)</div>
            </button>

            <button
              type="button"
              onClick={() => handleFillEmail('cliente@alpha.com.br')}
              className="p-2.5 rounded-lg border border-slate-800 bg-slate-950/60 hover:border-emerald-500/50 hover:bg-emerald-950/20 text-left transition-all"
            >
              <div className="font-semibold text-emerald-400">Fernanda Lima</div>
              <div className="text-[11px] text-slate-400 truncate">cliente@alpha.com.br</div>
              <div className="text-[10px] text-slate-500">Alpha Indústria (Cliente)</div>
            </button>

            <button
              type="button"
              onClick={() => handleFillEmail('consultor@assessoria.com.br')}
              className="p-2.5 rounded-lg border border-slate-800 bg-slate-950/60 hover:border-amber-500/50 hover:bg-amber-950/20 text-left transition-all"
            >
              <div className="font-semibold text-amber-300">João Santos</div>
              <div className="text-[11px] text-slate-400 truncate">consultor@assessoria...</div>
              <div className="text-[10px] text-slate-500">Consultor (Multi-cliente)</div>
            </button>

            <button
              type="button"
              onClick={() => handleFillEmail('gestor@fluxofast.com.br')}
              className="p-2.5 rounded-lg border border-slate-800 bg-slate-950/60 hover:border-purple-500/50 hover:bg-purple-950/20 text-left transition-all"
            >
              <div className="font-semibold text-purple-300">Roberta Mendes</div>
              <div className="text-[11px] text-slate-400 truncate">gestor@fluxofast...</div>
              <div className="text-[10px] text-slate-500">Gestora (Visão Global)</div>
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800/40">
            <span>Para simular novamente o 1º acesso:</span>
            <button
              type="button"
              onClick={handleResetDemoPasswords}
              disabled={loading}
              className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 underline font-medium"
            >
              <RotateCcw className="h-3 w-3" />
              Resetar Senhas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
