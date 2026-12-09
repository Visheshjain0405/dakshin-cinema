'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Newspaper,
  PlusCircle,
  FileEdit,
  CheckCircle2,
  Trash2,
  Bot,
  ListChecks,
  History,
  FolderTree,
  Settings,
  UserCircle,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Film,
  Users,
  Clapperboard,
  Loader2
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';

interface NavLink {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NEWS_LINKS: NavLink[] = [
  { label: 'Main News', href: '/news', icon: Newspaper },
  { label: 'Add News', href: '/news/create', icon: PlusCircle },
  { label: 'Drafts', href: '/news/drafts', icon: FileEdit },
  { label: 'Published', href: '/news/published', icon: CheckCircle2 },
  { label: 'Trash', href: '/news/trash', icon: Trash2 }
];

const SCRAPER_LINKS: NavLink[] = [
  { label: '123Telugu Scraper', href: '/scraper', icon: Bot },
  { label: 'Scraper News', href: '/scraper/review', icon: ListChecks },
  { label: 'Scraping History', href: '/scraper/logs', icon: History }
];

export default function AdminLayout({
  children,
  title,
  subtitle
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const { admin, loading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading && !admin) {
      router.replace('/login');
    }
  }, [admin, loading, router]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (loading || !admin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-zinc-950">
        <div className="flex items-center gap-2.5 text-sm text-stone-500 dark:text-zinc-400">
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
          <span>Loading Dakshin Cinema CMS...</span>
        </div>
      </div>
    );
  }

  const isActive = (href: string) => {
    if (href === '/news') return pathname === '/news';
    if (href === '/scraper') return pathname === '/scraper';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const navLinkClass = (active: boolean) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
      active
        ? 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400 font-semibold'
        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
    }`;

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-4 h-16 flex items-center justify-between border-b border-stone-200 dark:border-zinc-800">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shadow-sm">
            <Film className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-stone-900 dark:text-white leading-none">
              Dakshin Cinema
            </div>
            <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-0.5">
              Editorial CMS
            </div>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div>
          <Link href="/dashboard" className={navLinkClass(isActive('/dashboard'))}>
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
        </div>

        <div className="space-y-1">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-zinc-500">
            News
          </div>
          {NEWS_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={navLinkClass(isActive(item.href))}>
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="space-y-1">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-zinc-500">
            Cinema Database
          </div>
          <Link href="/celebrities" className={navLinkClass(isActive('/celebrities'))}>
            <Users className="w-4 h-4" />
            <span>Celebrities</span>
          </Link>
          <Link href="/movies" className={navLinkClass(isActive('/movies'))}>
            <Clapperboard className="w-4 h-4" />
            <span>Movies</span>
          </Link>
        </div>

        <div className="space-y-1">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-zinc-500">
            Scraper
          </div>
          {SCRAPER_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={navLinkClass(isActive(item.href))}>
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="space-y-1">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-zinc-500">
            Management
          </div>
          <Link href="/categories" className={navLinkClass(isActive('/categories'))}>
            <FolderTree className="w-4 h-4" />
            <span>Categories</span>
          </Link>
          <Link href="/settings" className={navLinkClass(isActive('/settings'))}>
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </Link>
          <Link href="/profile" className={navLinkClass(isActive('/profile'))}>
            <UserCircle className="w-4 h-4" />
            <span>Profile</span>
          </Link>
        </div>
      </nav>

      {/* Footer / Logout */}
      <div className="p-3 border-t border-stone-200 dark:border-zinc-800 space-y-2">
        <div className="px-3 py-1.5 rounded-lg bg-stone-100/80 dark:bg-zinc-900 text-xs">
          <div className="font-semibold text-stone-800 dark:text-zinc-200 truncate">
            {admin.name}
          </div>
          <div className="text-[11px] text-stone-500 dark:text-zinc-400 truncate">
            {admin.email}
          </div>
        </div>

        <button
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-stone-50 dark:bg-zinc-950">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 flex-shrink-0 bg-white dark:bg-zinc-900/90 border-r border-stone-200 dark:border-zinc-800 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white dark:bg-zinc-900 border-r border-stone-200 dark:border-zinc-800 h-full z-10">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md border-b border-stone-200 dark:border-zinc-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-900 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              {title && (
                <h1 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-white truncate">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-xs text-stone-500 dark:text-zinc-400 truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
              aria-label="Toggle Light/Dark theme"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              href="/news/create"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add News</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
