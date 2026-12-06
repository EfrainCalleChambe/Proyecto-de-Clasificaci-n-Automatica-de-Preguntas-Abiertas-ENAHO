"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartNoAxesColumnIncreasing, Files, MessagesSquare, PanelLeftClose, PanelLeftOpen, Workflow, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarHeader, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";

const pages = [
  { href: "/dashboard", label: "Clasificador", icon: Files },
  { href: "/dashboard/chat", label: "Asistente CNO", icon: MessagesSquare },
  { href: "/dashboard/entrenamiento", label: "Entrenamiento", icon: BookOpen },
  { href: "/dashboard/construccion-chatbot", label: "Construcción del chatbot", icon: Workflow },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { isMobile, setOpenMobile, state, toggleSidebar } = useSidebar();
  const collapsed = state === "collapsed";
  const toggleLabel = isMobile ? "Cerrar menú" : collapsed ? "Expandir menú" : "Contraer menú";

  return (
    <Sidebar collapsible="icon">
      <div className="flex h-full flex-col border-r bg-card text-foreground">
        <SidebarHeader className="border-b px-3 py-4 group-data-[collapsible=icon]:px-1.5">
          <div className="flex min-h-9 items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center">
            <div className="flex min-w-0 items-center gap-3 group-data-[collapsible=icon]:hidden">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#038dd3] text-white">
                <ChartNoAxesColumnIncreasing aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-lg font-bold leading-5 tracking-wide">INEI</p>
                <p className="mt-1 text-xs text-muted-foreground">ENAHO</p>
              </div>
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={toggleSidebar}
              aria-label={toggleLabel} title={toggleLabel}
              className="size-9 shrink-0 text-muted-foreground hover:text-foreground">
              {isMobile ? <X className="size-4" /> : collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </Button>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup className="p-3 group-data-[collapsible=icon]:px-1.5">
            <nav aria-label="Navegación principal">
              <SidebarMenu className="gap-1">
                {pages.map(({ href, label, icon: Icon }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton asChild tooltip={label} isActive={pathname === href}
                      className="h-11 gap-3 rounded-sm border-l-[3px] border-transparent text-muted-foreground hover:bg-muted hover:text-foreground data-[active=true]:border-[#33b3a9] data-[active=true]:bg-accent data-[active=true]:text-accent-foreground">
                      <Link href={href} aria-label={label} aria-current={pathname === href ? "page" : undefined}
                        onClick={() => setOpenMobile(false)}>
                        <Icon /><span>{label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </nav>
          </SidebarGroup>
        </SidebarContent>
      </div>
    </Sidebar>
  );
}
