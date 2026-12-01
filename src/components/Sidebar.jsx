"use client";

import React, { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  UtensilsCrossed,
  Tag,
  Store,
  BarChart3,
  LogOut,
  Globe,
  Users,
  CalendarCheck,
  Settings,
  BookOpen,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { replayAdminWalkthrough } from "@/components/AdminWalkthrough";
import { ADMIN_PAGES } from "@/lib/admin-guides";
import { Button } from "@/components/ui/button";

const navIcons = {
  dashboard: LayoutDashboard, orders: ShoppingCart, menu: UtensilsCrossed,
  offers: Tag, "app-settings": Settings, restaurants: Store, users: Users,
  attendance: CalendarCheck, analytics: BarChart3, help: BookOpen,
};
const navItems = ADMIN_PAGES.filter((page) => page.id !== "login")
  .map((page) => ({ ...page, icon: navIcons[page.id] }));

function SidebarContent({ onNavigate, mobile = false }) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const { t, locale, setLocale } = useI18n();

  return (
    <>
      {/* Header */}
      <div className="flex shrink-0 items-center gap-3 px-4 py-5 border-b border-border">
        <div className="w-10 h-10 flex items-center justify-center">
          <Image
            src="/logo.png"
            alt="Logo"
            width={40}
            height={40}
            className="w-full h-full object-contain"
          />
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-sm text-foreground leading-tight">
            {locale === "ar" ? "معصوب القرية" : "Masoub AlQarya"}
          </span>
          <span className="text-xs text-muted-foreground">
            {locale === "ar" ? "لوحة الإدارة" : "Admin Panel"}
          </span>
        </div>
        {mobile && <DialogPrimitive.Close asChild>
          <Button variant="ghost" size="icon" className="ms-auto shrink-0" aria-label={t.closeNavigation}>
            <X className="h-5 w-5" />
          </Button>
        </DialogPrimitive.Close>}
      </div>

      {/* Navigation */}
      <nav aria-label={t.mainNavigation} data-tour="sidebar-nav" className="min-h-0 flex-1 px-3 py-4 space-y-1 overflow-y-auto overscroll-contain">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              data-tour={`nav-${item.id}`}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}>
              <item.icon className="w-5 h-5 shrink-0" />
              <span>{t[item.labelKey]}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="shrink-0 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-border space-y-2">
        <Button data-tour="replay-tour" variant="ghost" size="sm" className="w-full justify-start" onClick={() => { onNavigate?.(); replayAdminWalkthrough(); }}>{t.replayWalkthrough}</Button>
        {/* Language toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-3"
          data-tour="language"
          onClick={() => setLocale(locale === "ar" ? "en" : "ar")}>
          <Globe className="w-5 h-5" />
          <span>{locale === "ar" ? "English" : "العربية"}</span>
        </Button>

        {/* Logout */}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/10"
          onClick={() => { onNavigate?.(); logout(); }}>
          <LogOut className="w-5 h-5" />
          <span>{t.logout}</span>
        </Button>
      </div>
    </>
  );
}

function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const { t, dir, locale } = useI18n();

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event) => { if (event.matches) setOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
    <header className="mobile-header sticky top-0 z-30 flex items-center gap-3 border-b bg-background/95 px-4 py-3 lg:hidden">
      <DialogPrimitive.Trigger asChild>
        <Button data-tour="mobile-navigation" variant="outline" size="icon" aria-label={t.openNavigation}>
          <Menu className="h-5 w-5" />
        </Button>
      </DialogPrimitive.Trigger>
      <Image src="/logo.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 object-contain" />
      <span className="min-w-0 text-sm font-bold">{locale === "ar" ? "معصوب القرية" : "Masoub AlQarya"}</span>
    </header>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 lg:hidden" />
      <DialogPrimitive.Content dir={dir} aria-describedby={undefined}
        className="mobile-navigation fixed inset-y-0 start-0 z-50 flex h-dvh w-72 max-w-[calc(100%-2rem)] flex-col border-e bg-background shadow-xl lg:hidden">
        <DialogPrimitive.Title className="sr-only">{t.mainNavigation}</DialogPrimitive.Title>
        <SidebarContent mobile onNavigate={() => setOpen(false)} />
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>;
}

export default function Sidebar() {
  const pathname = usePathname();
  return <>
    <aside className="fixed start-0 top-0 z-40 hidden h-dvh w-64 flex-col border-e border-border bg-background shadow-sm lg:flex">
      <SidebarContent />
    </aside>
    <MobileNavigation key={pathname} />
  </>;
}
