import { AppSidebar } from "@/components/app-sidebar";
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar";
import React from "react";
import { DEMO_MODE } from "@/lib/demo-config";

export default function Page({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        {DEMO_MODE && (
          <div role="status" className="border-b border-[#33b3a9]/30 bg-[#33b3a9]/10 px-4 py-2 text-xs leading-relaxed text-[#075b59] sm:px-6">
            <strong>Demo interactiva.</strong> Las clasificaciones y sus porcentajes son ilustrativos; no ejecutan BERTIN, BETO ni Gemini. Los archivos propios CSV y Excel se procesan en tu navegador.
          </div>
        )}
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
