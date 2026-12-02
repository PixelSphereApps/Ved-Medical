'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Pill,
  FolderTree,
  Building2,
  Hospital,
  IndianRupee,
  Boxes,
  FileSpreadsheet,
  QrCode,
  BarChart3,
  Settings,
  Menu,
  X,
  LogOut,
  Plus,
} from 'lucide-react';
import type { Profile } from '@/types/database';
import { cn, hasStaffPermission } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { BrandLogo } from './brand-logo';
import { SiteFooter } from './site-footer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
  ownerOnly?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Operations',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Medicines', href: '/medicines', icon: Pill },
      { label: 'Medicine Groups', href: '/medicine-groups', icon: FolderTree },
      { label: 'Inventory', href: '/inventory', icon: Boxes },
    ],
  },
  {
    title: 'Hospitals & Pricing',
    items: [
      { label: 'Hospitals', href: '/hospitals', icon: Hospital },
      { label: 'Hospital Groups', href: '/hospital-groups', icon: Building2 },
      {
        label: 'Pricing Matrix',
        href: '/pricing',
        icon: IndianRupee,
        permission: 'can_manage_pricing',
      },
      {
        label: 'QR Catalogues',
        href: '/qr-catalogues',
        icon: QrCode,
        permission: 'can_manage_qr',
      },
    ],
  },
  {
    title: 'Tools & Admin',
    items: [
      {
        label: 'Bulk Import',
        href: '/bulk-import',
        icon: FileSpreadsheet,
        permission: 'can_import_bulk',
      },
      {
        label: 'Reports',
        href: '/reports',
        icon: BarChart3,
        permission: 'can_view_reports',
      },
      {
        label: 'Settings',
        href: '/settings',
        icon: Settings,
        ownerOnly: true,
      },
    ],
  },
];

export function AdminShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.ownerOnly && profile.role !== 'owner_admin') return false;
      if (item.permission && !hasStaffPermission(profile, item.permission)) {
        return false;
      }
      return true;
    }),
  })).filter((g) => g.items.length > 0);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100">
        <BrandLogo />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {visibleGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {group.title}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-emerald-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-teal-50/80 hover:text-emerald-900'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      active ? 'text-teal-300' : 'text-slate-400'
                    )}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-3 space-y-2">
        <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-slate-800">
              {profile.full_name}
            </span>
            <Badge variant={profile.role === 'owner_admin' ? 'default' : 'teal'}>
              {profile.role === 'owner_admin' ? 'Owner' : 'Staff'}
            </Badge>
          </div>
          {profile.email && (
            <div className="mt-0.5 truncate text-[11px] text-slate-500">
              {profile.email}
            </div>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start text-slate-600"
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-emerald-950">
                Ved Medical Agency
              </span>
              <span className="text-slate-300">&middot;</span>
              <span>Bhadohi, UP – 221409</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasStaffPermission(profile, 'can_manage_medicines') && (
              <Link href="/medicines/add">
                <Button size="sm" variant="outline" className="hidden sm:inline-flex">
                  <Plus className="h-3.5 w-3.5 text-teal-700" />
                  Add Medicine
                </Button>
              </Link>
            )}
            {hasStaffPermission(profile, 'can_manage_qr') && (
              <Link href="/qr-catalogues">
                <Button size="sm" variant="teal">
                  <QrCode className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">QR Catalogues</span>
                </Button>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
