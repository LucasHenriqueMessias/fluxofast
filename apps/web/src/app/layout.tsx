import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FluxoFast 2026 - Gestão Financeira Corporativa',
  description: 'Sistema web escalável de fluxo de caixa, contas a pagar, receber, conciliação e DRE.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="antialiased bg-slate-950 text-slate-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
