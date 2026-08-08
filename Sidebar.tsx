'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, FolderKanban, CheckSquare, FileCode, Bot, Brain, History, Settings, Plus, Sparkles } from 'lucide-react';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/' },
  { icon: FolderKanban, label: 'Projects', href: '/projects' },
  { icon: CheckSquare, label: 'Tasks', href: '/tasks' },
  { icon: FileCode, label: 'Files', href: '/files' },
  { icon: Bot, label: 'Agents', href: '/agents' },
  { icon: Brain, label: 'Memory', href: '/memory' },
  { icon: History, label: 'Activity', href: '/activity' },
  { icon: Settings, label: 'Settings', href: '/settings' },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={`h-screen bg-gray-900 border-r border-gray-800 flex flex-col transition-all ${collapsed ? 'w-16' : 'w-64'}`}>
      <div className="p-4 flex items-center gap-3 border-b border-gray-800">
        <Sparkles className="w-6 h-6 text-indigo-500" />
        {!collapsed && <span className="font-bold text-lg">AI Creator</span>}
      </div>
      <div className="p-3">
        <Link href="/projects/new" className="btn-primary w-full flex items-center justify-center gap-2">
          <Plus className="w-4 h-4" />{!collapsed && 'New Project'}
        </Link>
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link key={item.href} href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                isActive ? 'bg-indigo-600/20 text-indigo-400' : 'hover:bg-gray-800 text-gray-400'
              }`}>
              <Icon className="w-5 h-5" />{!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}