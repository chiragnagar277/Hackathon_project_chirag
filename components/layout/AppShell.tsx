'use client';

import { useState } from 'react';
import { Menu, Search, Bell, X, Sun } from 'lucide-react';
import { Sidebar } from './Sidebar';

export function AppShell({ children, breadcrumb }: { children: React.ReactNode; breadcrumb?: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  return <div className="min-h-screen bg-[#080b12]">
    <div className="lg:hidden fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-white/[.07] bg-[#0a0f18]/95 px-4 backdrop-blur-xl">
      <button aria-label="Open navigation" className="rounded-lg p-2 text-slate-300 hover:bg-white/[.06]" onClick={() => setMobileOpen(true)}><Menu className="h-5 w-5" /></button>
      <span className="font-semibold tracking-tight">Devil Guddu</span><span className="w-9" />
    </div>
    {mobileOpen && <div className="fixed inset-0 z-50 bg-black/60 lg:hidden" onClick={() => setMobileOpen(false)}><div className="h-full w-72" onClick={(event) => event.stopPropagation()}><div className="flex justify-end bg-[#0d121c] px-4 pt-4"><button aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/[.06]"><X className="h-5 w-5" /></button></div><Sidebar onNavigate={() => setMobileOpen(false)} /></div></div>}
    <div className="flex min-h-screen"><div className="hidden lg:block"><Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((value) => !value)} /></div><div className="min-w-0 flex-1 pt-16 lg:pt-0">
      <header className="hidden h-16 items-center justify-between border-b border-white/[.06] px-6 lg:flex xl:px-10"><div className="flex items-center gap-4"><button aria-label="Menu" className="icon-button" onClick={() => setSidebarCollapsed((value) => !value)}><Menu className="h-4 w-4" /></button><span className="system-mark">AUTONOMOUS SYSTEM</span><span className="text-slate-700">/</span><span className="text-sm text-slate-300">{breadcrumb || 'Dashboard'}</span></div><div className="flex items-center gap-2"><button aria-label="Search" className="icon-button"><Search className="h-4 w-4" /></button><button aria-label="Theme" className="icon-button"><Sun className="h-4 w-4" /></button><button aria-label="Notifications" className="icon-button"><Bell className="h-4 w-4" /></button><div className="ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-indigo-600 text-xs font-bold text-white">DG</div></div></header>
      {children}
    </div></div>
  </div>;
}