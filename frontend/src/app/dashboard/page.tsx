"use client";

import * as React from "react";
import { useEffect, useState, useMemo, useRef } from "react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// --- UI COMPONENTS (Shadcn) ---
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Textarea } from "@/components/ui/textarea";

// --- ICONS ---
import {
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  BarChart3,
  Filter,
  X,
  Info,
  MessageCircle,
  Trash2,
  Loader2,
  FileCheck2,
  FileWarning,
  AlertCircle,
  TrendingUp,
  Layers,
  Sparkles,
  ArrowRight,
  Maximize2,
  Search,
  ChevronDown,
  SlidersHorizontal,
  Database,
  Bot,
  User,
  SendHorizontal,
  Mic,
  StopCircle,
  FileText,
  Keyboard,
  Calculator,
  Clock3,
  Eye,
} from "lucide-react";

// --- API IMPORTS ---
import {
  BackendModel,
  ProcessResult,
  getModels,
  uploadFile,
  processFile,
  getTemplateUrl,
  getDownloadUrl,
  sendChatMessage,
  predictSingle,
  getOccupationDescription,
  downloadSingle,
} from "@/lib/api";
import { DEMO_MODE } from "@/lib/demo-config";
import { markDemoExample } from "@/lib/demo-files";
import { useBackendHealth } from "@/hooks/use-backend-health";

// --- TYPES & UTILS ---
type TemplateFormat = "csv" | "xlsx" | "parquet" | "dta";
type ChatMessage = { role: "user" | "assistant"; content: string };

function formatNumber(n: number | undefined | null) {
  if (n == null) return "-";
  return n.toLocaleString("es-PE");
}

function formatDuration(milliseconds: number) {
  return `${(milliseconds / 1000).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} s`;
}

// ==========================================
// COMPONENTE PARA VER DETALLES DE FILA (MEJORADO)
// ==========================================

function RowDetailDialog({ row, open, onClose }: any) {
  if (!row) return null;

  const entries = Object.entries(row);
  const halfLength = Math.ceil(entries.length / 2);
  const leftColumn = entries.slice(0, halfLength);
  const rightColumn = entries.slice(halfLength);

  const highlightedFields = [
    "prediccion",
    "confianza",
    "es_confiable",
    "txt505",
  ];

  return (
    // <Dialog open={open} onOpenChange={onClose}>
    //   <DialogContent className="max-w-5xl max-h-[92vh] p-0 gap-0 overflow-hidden">
    //     {/* Header Mejorado con Gradiente y Animación */}
    //     <DialogHeader className="px-8 py-6 border-b bg-gradient-to-br from-violet-600 via-indigo-600 to-purple-700 text-white relative overflow-hidden">
    //       <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iZ3JpZCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNIDQwIDAgTCAwIDAgMCA0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLW9wYWNpdHk9IjAuMSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-30" />
    //       <div className="relative z-10 flex items-center gap-4">
    //         <div className="p-3 bg-white/20 backdrop-blur-sm rounded-2xl shadow-lg">
    //           <Database className="h-7 w-7 text-white" />
    //         </div>
    //         <div>
    //           <DialogTitle className="text-2xl font-bold mb-1 flex items-center gap-2">
    //             Detalle del Registro
    //             <Sparkles className="h-5 w-5 text-yellow-300 animate-pulse" />
    //           </DialogTitle>
    //           <DialogDescription className="text-sm text-white/90">
    //             Información completa y detallada de {entries.length} campos
    //           </DialogDescription>
    //         </div>
    //       </div>
    //     </DialogHeader>

    //     <ScrollArea className="max-h-[calc(92vh-180px)]">
    //       <div className="px-8 py-6 space-y-6">
    //         {/* Campos Destacados con Diseño Premium */}
    //         {highlightedFields.some((field) => row[field] !== undefined) && (
    //           <div className="space-y-4">
    //             <div className="flex items-center gap-2 mb-4">
    //               <div className="h-1 w-12 bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full" />
    //               <h3 className="text-sm font-bold text-foreground/80 uppercase tracking-wider">
    //                 Información Principal
    //               </h3>
    //               <div className="flex-1 h-1 bg-gradient-to-r from-indigo-500/20 to-transparent rounded-full" />
    //             </div>

    //             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    //               {row["prediccion"] && (
    //                 <Card className="relative overflow-hidden border-2 border-violet-200 dark:border-violet-800 bg-gradient-to-br from-violet-50 via-indigo-50 to-purple-50 dark:from-violet-950/30 dark:to-indigo-950/30 shadow-lg hover:shadow-xl transition-all duration-300 group">
    //                   <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500" />
    //                   <CardContent className="p-5 relative z-10">
    //                     <div className="flex items-center gap-2 mb-2">
    //                       <Badge
    //                         variant="secondary"
    //                         className="text-[10px] font-semibold"
    //                       >
    //                         CNO-2015
    //                       </Badge>
    //                       <p className="text-xs text-muted-foreground font-medium">
    //                         Código de Ocupación
    //                       </p>
    //                     </div>
    //                     <p className="text-4xl font-extrabold bg-gradient-to-br from-violet-700 to-indigo-600 bg-clip-text text-transparent">
    //                       {row["prediccion"]}
    //                     </p>
    //                   </CardContent>
    //                 </Card>
    //               )}

    //               {row["confianza"] && (
    //                 <Card className="relative overflow-hidden border-2 border-emerald-200 dark:border-emerald-800 bg-gradient-to-br from-emerald-50 via-green-50 to-teal-50 dark:from-emerald-950/30 dark:to-green-950/30 shadow-lg hover:shadow-xl transition-all duration-300 group">
    //                   <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500" />
    //                   <CardContent className="p-5 relative z-10">
    //                     <p className="text-xs text-muted-foreground font-medium mb-2">
    //                       Nivel de Confianza
    //                     </p>
    //                     <div className="flex items-center gap-3">
    //                       <p className="text-4xl font-extrabold bg-gradient-to-br from-emerald-700 to-green-600 bg-clip-text text-transparent">
    //                         {(parseFloat(row["confianza"]) * 100).toFixed(1)}%
    //                       </p>
    //                       {row["es_confiable"] !== undefined && (
    //                         <Badge
    //                           variant={
    //                             row["es_confiable"] === true ||
    //                             row["es_confiable"] === "true"
    //                               ? "default"
    //                               : "destructive"
    //                           }
    //                           className="text-xs font-bold px-3 py-1"
    //                         >
    //                           {row["es_confiable"] === true ||
    //                           row["es_confiable"] === "true"
    //                             ? "✓ Confiable"
    //                             : "⚠ Revisar"}
    //                         </Badge>
    //                       )}
    //                     </div>
    //                   </CardContent>
    //                 </Card>
    //               )}

    //               {row["txt505"] && (
    //                 <Card className="md:col-span-2 relative overflow-hidden border-2 border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 via-cyan-50 to-sky-50 dark:from-blue-950/30 dark:to-cyan-950/30 shadow-lg hover:shadow-xl transition-all duration-300 group">
    //                   <div className="absolute top-0 right-0 w-40 h-40 bg-blue-500/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500" />
    //                   <CardContent className="p-5 relative z-10">
    //                     <div className="flex items-center gap-2 mb-3">
    //                       <FileText className="h-4 w-4 text-primary" />
    //                       <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">
    //                         Descripción de Ocupación
    //                       </p>
    //                     </div>
    //                     <p className="text-sm leading-relaxed text-foreground/90 font-medium">
    //                       {row["txt505"]}
    //                     </p>
    //                   </CardContent>
    //                 </Card>
    //               )}
    //             </div>
    //           </div>
    //         )}

    //         {/* Todos los Campos */}
    //         <div className="space-y-4">
    //           <div className="flex items-center gap-2">
    //             <div className="h-1 w-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full" />
    //             <h3 className="text-sm font-bold text-foreground/80 uppercase tracking-wider">
    //               Datos Completos
    //             </h3>
    //             <div className="flex-1 h-1 bg-gradient-to-r from-cyan-500/20 to-transparent rounded-full" />
    //           </div>

    //           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    //             {/* Columna Izquierda */}
    //             <div className="space-y-3">
    //               {leftColumn.map(([key, value]: any) => (
    //                 <div
    //                   key={key}
    //                   className="group p-4 rounded-xl bg-gradient-to-br from-muted/50 to-muted/30 hover:from-primary/5 hover:to-primary/10 border border-transparent hover:border-primary/20 transition-all duration-200"
    //                 >
    //                   <div className="flex items-start gap-3">
    //                     <div className="p-1.5 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
    //                       <div className="h-2 w-2 rounded-full bg-primary" />
    //                     </div>
    //                     <div className="flex-1 min-w-0">
    //                       <p className="text-xs font-bold text-primary mb-1 uppercase tracking-wide">
    //                         {key}
    //                       </p>
    //                       <p className="text-sm text-foreground/90 break-words leading-relaxed font-medium">
    //                         {value?.toString() || (
    //                           <span className="text-muted-foreground italic text-xs">
    //                             sin datos
    //                           </span>
    //                         )}
    //                       </p>
    //                     </div>
    //                   </div>
    //                 </div>
    //               ))}
    //             </div>

    //             {/* Columna Derecha */}
    //             <div className="space-y-3">
    //               {rightColumn.map(([key, value]: any) => (
    //                 <div
    //                   key={key}
    //                   className="group p-4 rounded-xl bg-gradient-to-br from-muted/50 to-muted/30 hover:from-primary/5 hover:to-primary/10 border border-transparent hover:border-primary/20 transition-all duration-200"
    //                 >
    //                   <div className="flex items-start gap-3">
    //                     <div className="p-1.5 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
    //                       <div className="h-2 w-2 rounded-full bg-primary" />
    //                     </div>
    //                     <div className="flex-1 min-w-0">
    //                       <p className="text-xs font-bold text-primary mb-1 uppercase tracking-wide">
    //                         {key}
    //                       </p>
    //                       <p className="text-sm text-foreground/90 break-words leading-relaxed font-medium">
    //                         {value?.toString() || (
    //                           <span className="text-muted-foreground italic text-xs">
    //                             sin datos
    //                           </span>
    //                         )}
    //                       </p>
    //                     </div>
    //                   </div>
    //                 </div>
    //               ))}
    //             </div>
    //           </div>
    //         </div>
    //       </div>
    //     </ScrollArea>

    //     {/* Footer Mejorado */}
    //     <div className="px-8 py-4 border-t bg-gradient-to-r from-muted/30 to-muted/10 flex justify-between items-center">
    //       <div className="flex items-center gap-2">
    //         <Badge variant="outline" className="font-mono">
    //           {entries.length} campos
    //         </Badge>
    //         <span className="text-xs text-muted-foreground">
    //           • Vista completa del registro
    //         </span>
    //       </div>
    //       <Button
    //         variant="default"
    //         onClick={() => onClose(false)}
    //         className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700"
    //       >
    //         Cerrar
    //       </Button>
    //     </div>
    //   </DialogContent>
    // </Dialog>
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[92vh] p-0 overflow-hidden rounded-xl border bg-background">
        {/* ================= HEADER ================= */}
        <DialogHeader className="px-6 py-4 border-b bg-muted/20">
          <DialogTitle className="text-xl font-semibold">
            Detalle del Registro
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            {entries.length} campos encontrados
          </p>
        </DialogHeader>

        {/* ================= BODY ================= */}
        <ScrollArea className="max-h-[calc(92vh-140px)]">
          <div className="px-6 py-6 space-y-10">
            {/* ================= INFORMACIÓN PRINCIPAL ================= */}
            {highlightedFields.some((field) => row[field] !== undefined) && (
              <div className="space-y-4">
                <h3 className="text-sm font-medium text-muted-foreground">
                  Información principal
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Predicción */}
                  {row["prediccion"] && (
                    <div className="p-4 rounded-lg border bg-muted/10">
                      <p className="text-xs uppercase text-muted-foreground tracking-wide">
                        Código CNO-2015
                      </p>
                      <p className="text-3xl font-bold mt-1">
                        {row["prediccion"]}
                      </p>
                    </div>
                  )}

                  {/* Confianza */}
                  {row["confianza"] && (
                    <div className="p-4 rounded-lg border bg-muted/10">
                      <p className="text-xs uppercase text-muted-foreground tracking-wide">
                        Confianza
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <p className="text-3xl font-bold">
                          {(parseFloat(row["confianza"]) * 100).toFixed(1)}%
                        </p>

                        {row["es_confiable"] !== undefined && (
                          <Badge
                            variant={
                              row["es_confiable"] === true ||
                              row["es_confiable"] === "true"
                                ? "default"
                                : "destructive"
                            }
                            className="text-xs"
                          >
                            {row["es_confiable"] ? "Confiable" : "Revisar"}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {/* txt505 */}
                  {row["txt505"] && (
                    <div className="md:col-span-2 p-4 rounded-lg border bg-muted/10">
                      <p className="text-xs uppercase text-muted-foreground tracking-wide">
                        Descripción
                      </p>
                      <p className="text-sm mt-1 leading-relaxed">
                        {row["txt505"]}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================= DATOS COMPLETOS ================= */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Datos completos
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* --------- LEFT COLUMN --------- */}
                <div className="space-y-2">
                  {leftColumn.map(([key, value]: any) => (
                    <div
                      key={key}
                      className="p-3 rounded-md border bg-muted/10"
                    >
                      <p className="text-[11px] uppercase text-muted-foreground tracking-wide">
                        {key}
                      </p>
                      <p className="text-sm mt-0.5 break-words">
                        {value?.toString() || (
                          <span className="italic text-muted-foreground">
                            sin datos
                          </span>
                        )}
                      </p>
                    </div>
                  ))}
                </div>

                {/* --------- RIGHT COLUMN --------- */}
                <div className="space-y-2">
                  {rightColumn.map(([key, value]: any) => (
                    <div
                      key={key}
                      className="p-3 rounded-md border bg-muted/10"
                    >
                      <p className="text-[11px] uppercase text-muted-foreground tracking-wide">
                        {key}
                      </p>
                      <p className="text-sm mt-0.5 break-words">
                        {value?.toString() || (
                          <span className="italic text-muted-foreground">
                            sin datos
                          </span>
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>

        {/* ================= FOOTER ================= */}
        <div className="px-6 py-4 border-t bg-muted/20 flex justify-between items-center">
          <span className="text-xs text-muted-foreground">
            {entries.length} campos totales
          </span>
          <Button onClick={() => onClose(false)}>Cerrar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ==========================================
// 1. COMPONENTES DE UI ATÓMICOS
// ==========================================

function StatCard({ title, value, subtitle, icon: Icon, color }: any) {
  const gradients: any = {
    blue: "bg-blue-50 text-primary dark:bg-blue-900/20 dark:text-blue-400",
    green:
      "bg-[#33b3a9]/15 text-[#176960]",
    orange:
      "bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400",
    purple:
      "bg-[#8383fd]/10 text-[#5050ac]",
  };

  return (
    <Card className="gap-0 py-0 shadow-none">
      <CardContent className="flex items-start justify-between gap-1 p-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {title}
          </p>
          <div className="flex items-baseline gap-2">
            <h3 className="text-2xl font-bold group-hover:scale-105 transition-transform origin-left">
              {value}
            </h3>
          </div>
          <p className="text-[11px] text-muted-foreground opacity-80">
            {subtitle}
          </p>
        </div>
        <div
          className={`p-2 rounded-lg ${
            gradients[color] || gradients.blue
          } group-hover:rotate-6 transition-transform`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </CardContent>
    </Card>
  );
}

function Bars({ data, emptyMessage, colorClass }: any) {
  const entries = Object.entries(data || {});
  if (!entries.length)
    return (
      <div className="h-40 flex items-center justify-center text-xs text-muted-foreground bg-muted/5 rounded-lg border border-dashed">
        {emptyMessage}
      </div>
    );

  const maxValue = Math.max(...entries.map(([, v]: any) => v));
  return (
    <ScrollArea className="h-[300px] pr-4">
      <div className="space-y-4 pt-1">
        {entries.map(([key, value]: any, i: number) => (
          <div
            key={key}
            className="space-y-1.5 animate-in slide-in-from-left-2 fade-in duration-500"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="flex justify-between text-xs">
              <span
                className="font-medium truncate w-[75%] text-foreground/80"
                title={key}
              >
                {key}
              </span>
              <span className="font-bold text-foreground">
                {formatNumber(value)}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-secondary/50 overflow-hidden">
              <div
                className={`h-full rounded-full ${colorClass} transition-all duration-1000 ease-out`}
                style={{ width: `${(value / maxValue) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}

function PreviewTable({
  title,
  rows,
  maxCols = 5,
  emptyMessage,
  icon: Icon,
}: any) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRow, setSelectedRow] = useState<any>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  if (!rows || rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 border-2 border-dashed rounded-xl bg-muted/5 group hover:bg-muted/10 transition-colors">
        <div className="p-3 bg-muted rounded-full mb-3 group-hover:scale-110 transition-transform">
          <Database className="h-6 w-6 text-muted-foreground/50" />
        </div>
        <p className="text-sm text-muted-foreground font-medium">
          {emptyMessage}
        </p>
      </div>
    );
  }

  const allColumns = Object.keys(rows[0] || {});
  const visibleColumns = allColumns.slice(0, maxCols);
  const filteredRows = searchTerm
    ? rows.filter((row: any) =>
        Object.values(row).some((val) =>
          String(val).toLowerCase().includes(searchTerm.toLowerCase())
        )
      )
    : rows;

  const handleViewDetails = (row: any) => {
    setSelectedRow(row);
    setDetailOpen(true);
  };

  return (
    <>
      <Card className="flex h-full flex-col gap-0 border bg-card py-0 shadow-none">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b bg-muted/5 px-4 py-2 [.border-b]:pb-2">
          <div className="flex items-center gap-2">
            {Icon && <Icon className="h-4 w-4 text-primary" />}
            <div>
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="text-[10px] text-muted-foreground">
                {rows.length} registros
              </p>
            </div>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs gap-1.5 hover:bg-primary/10 hover:text-primary"
              >
                <Maximize2 className="h-3.5 w-3.5" /> Ampliar
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[98vw] max-w-[98vw] h-[95vh] p-0 flex flex-col overflow-hidden rounded-xl border-none shadow-2xl sm:max-w-[98vw]">
              <DialogHeader className="border-b bg-background z-10 flex flex-col gap-2 px-4 py-3 text-left sm:flex-row sm:items-center sm:justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-bold">
                      {title}
                    </DialogTitle>
                    <DialogDescription>
                      Exploración detallada de datos
                    </DialogDescription>
                  </div>
                </div>
                <div className="relative w-full sm:mr-8 sm:w-64">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    aria-label="Buscar en todas las columnas"
                    placeholder="Buscar en todas las columnas..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 h-9 bg-muted/30 border-none focus-visible:ring-1"
                  />
                </div>
              </DialogHeader>
              <div className="flex-1 overflow-auto bg-muted/5 p-4">
                <div className="rounded-lg border bg-background shadow-sm overflow-hidden h-full flex flex-col">
                  <div className="flex-1 overflow-auto">
                    <Table>
                      <TableHeader className="bg-muted/40 sticky top-0 z-10 shadow-sm">
                        <TableRow>
                          <TableHead className="w-[80px] px-4 py-3 text-xs font-bold text-foreground/70 uppercase tracking-wider">
                            Acción
                          </TableHead>
                          {allColumns.map((col) => (
                            <TableHead
                              key={col}
                              className="whitespace-nowrap px-4 py-3 text-xs font-bold text-foreground/70 uppercase tracking-wider"
                            >
                              {col}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredRows
                          .slice(0, 150)
                          .map((row: any, i: number) => (
                            <TableRow
                              key={i}
                              className="hover:bg-muted/50 border-b last:border-0 group"
                            >
                              <TableCell className="px-4 py-2">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-xs"
                                  onClick={() => handleViewDetails(row)}
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  Ver
                                </Button>
                              </TableCell>
                              {allColumns.map((col) => (
                                <TableCell
                                  key={col}
                                  className="whitespace-nowrap px-4 py-2 text-xs text-muted-foreground group-hover:text-foreground transition-colors"
                                >
                                  {row[col]?.toString() ?? "-"}
                                </TableCell>
                              ))}
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </div>
                  <div className="p-2 border-t text-xs text-center text-muted-foreground bg-muted/10">
                    Mostrando los primeros 150 resultados para rendimiento
                    óptimo.
                  </div>
                </div>
              </div>
              <div className="p-4 border-t bg-background flex justify-end shrink-0">
                <DialogClose asChild>
                  <Button variant="outline">Cerrar Explorador</Button>
                </DialogClose>
              </div>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader className="bg-muted/20">
              <TableRow>
                <TableHead className="w-[80px] text-xs h-9 font-medium text-foreground/70">
                  Acción
                </TableHead>
                {visibleColumns.map((col) => (
                  <TableHead
                    key={col}
                    className="whitespace-nowrap text-xs h-9 font-medium text-foreground/70"
                  >
                    {col}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, 6).map((row: any, i: number) => (
                <TableRow
                  key={i}
                  className="border-b last:border-0 hover:bg-muted/5"
                >
                  <TableCell className="py-2.5">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      onClick={() => handleViewDetails(row)}
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      Ver
                    </Button>
                  </TableCell>
                  {visibleColumns.map((col) => (
                    <TableCell
                      key={col}
                      className="whitespace-nowrap text-xs py-2.5 max-w-[150px] truncate text-muted-foreground"
                    >
                      {row[col]?.toString()}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Dialog de detalles de fila */}
      <RowDetailDialog
        row={selectedRow}
        open={detailOpen}
        onClose={setDetailOpen}
      />
    </>
  );
}

// ==========================================
// 2. CHATBOT WIDGET (OPTIMIZADO SCROLL FIX)
// ==========================================

const ChatWidget = ({
  isOpen,
  onClose,
  chatReady,
  chatStatus,
}: {
  isOpen: boolean;
  onClose: () => void;
  chatReady: boolean;
  chatStatus: string;
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Voice Recognition Logic
  const toggleListening = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }
    if (
      !("webkitSpeechRecognition" in window) &&
      !("SpeechRecognition" in window)
    ) {
      toast.error("Tu navegador no soporta reconocimiento de voz.");
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition =
      (window as any).webkitSpeechRecognition ||
      (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "es-ES";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setIsListening(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput((prev) => (prev ? prev + " " + transcript : transcript));
      setIsListening(false);
    };
    recognition.onerror = () => {
      setIsListening(false);
      toast.error("Error al escuchar.");
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const handleSend = async (textOverride?: string) => {
    const text = textOverride || input.trim();
    if (!text || !chatReady || loading) return;
    setMessages((p) => [...p, { role: "user", content: text }]);
    setInput("");
    setLoading(true);
    try {
      const res = await sendChatMessage(text);
      const answer = res.success
        ? res.answer || "No tengo una respuesta."
        : "Error en el servicio.";
      setMessages((p) => [...p, { role: "assistant", content: answer }]);
    } catch {
      setMessages((p) => [
        ...p,
        { role: "assistant", content: "Error de conexión." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Card className="fixed bottom-2 right-2 w-[min(25rem,calc(100%_-_1rem))] h-[min(38rem,calc(100dvh_-_1rem))] sm:bottom-4 sm:right-4 py-0 gap-0 shadow-2xl z-50 flex flex-col border border-border/50 animate-in slide-in-from-bottom-10 zoom-in-95 duration-300 rounded-2xl overflow-hidden bg-background/95 backdrop-blur-md">
      <div className="p-4 bg-primary text-primary-foreground flex justify-between items-center shadow-lg shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative bg-white/20 p-2 rounded-full">
            <Bot className="h-5 w-5" />
            <span
              className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-primary ${
                chatReady ? "bg-emerald-400" : "bg-amber-400"
              }`}
            ></span>
          </div>
          <div>
            <h4 className="font-bold text-sm">Asistente CNO</h4>
            <p className="text-xs text-primary-foreground/80" role="status">{chatStatus}</p>
          </div>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-white hover:bg-white/20 rounded-full"
            aria-label="Borrar conversación"
            onClick={() => setMessages([])}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-white hover:bg-white/20 rounded-full"
            aria-label="Cerrar asistente"
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-hidden relative bg-muted/10">
        <div className="absolute inset-0 overflow-y-auto p-4 scroll-smooth">
          <div className="space-y-5">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full mt-12 space-y-4 opacity-60">
                <MessageCircle className="h-10 w-10 text-primary" />
                <p className="text-xs text-center max-w-[200px]">
                  Pregúntame códigos, definiciones o diferencias.
                </p>
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex gap-3 ${
                  m.role === "user" ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <div
                  className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
                    m.role === "user"
                      ? "bg-primary text-white"
                      : "bg-white border text-primary"
                  }`}
                >
                  {m.role === "user" ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </div>
                <div
                  className={`px-4 py-3 rounded-2xl text-xs max-w-[85%] shadow-sm break-words ${
                    m.role === "user"
                      ? "bg-primary text-white rounded-tr-sm"
                      : "bg-white border text-foreground rounded-tl-sm"
                  }`}
                >
                  {m.role === "user" ? (
                    m.content
                  ) : (
                    <div className="prose prose-xs dark:prose-invert max-w-none break-words">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          table: ({ node, ...props }) => (
                            <div className="overflow-x-auto my-2 rounded-md border bg-background/50">
                              <table
                                className="min-w-full text-xs"
                                {...props}
                              />
                            </div>
                          ),
                          th: ({ node, ...props }) => (
                            <th
                              className="bg-muted/50 px-2 py-1 font-semibold text-left border-b"
                              {...props}
                            />
                          ),
                          td: ({ node, ...props }) => (
                            <td
                              className="px-2 py-1 border-b last:border-0"
                              {...props}
                            />
                          ),
                          code: ({ node, inline, ...props }: any) =>
                            inline ? (
                              <code
                                className="bg-muted px-1 rounded font-mono text-[10px]"
                                {...props}
                              />
                            ) : (
                              <code
                                className="block bg-muted p-2 rounded font-mono overflow-x-auto text-[10px]"
                                {...props}
                              />
                            ),
                        }}
                      >
                        {m.content}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-2 ml-10">
                <span className="h-2 w-2 bg-[#8383fd] rounded-full animate-bounce" />
                <span className="h-2 w-2 bg-[#8383fd] rounded-full animate-bounce delay-75" />
                <span className="h-2 w-2 bg-[#8383fd] rounded-full animate-bounce delay-150" />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>
      </div>

      <div className="p-3 bg-background border-t shrink-0 relative flex items-center gap-2">
        {isListening && (
          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-red-500 text-white text-xs px-3 py-1 rounded-full flex items-center gap-1 animate-pulse">
            <Mic className="h-3 w-3" /> Escuchando...
          </div>
        )}
        <Button
          size="icon"
          variant="ghost"
          className={`rounded-full ${
            isListening ? "text-red-600 bg-red-50" : ""
          }`}
          onClick={toggleListening}
          disabled={!chatReady || loading}
        >
          {isListening ? (
            <StopCircle className="h-5 w-5" />
          ) : (
            <Mic className="h-5 w-5" />
          )}
        </Button>
        <div className="relative flex-1">
          <Input
            className="pr-10 h-10 rounded-full text-xs"
            placeholder="Escribe..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            disabled={!chatReady || loading}
          />
          <Button
            size="icon"
            className="absolute right-1 top-1 h-8 w-8 rounded-full"
            onClick={() => handleSend()}
            disabled={!chatReady || loading || !input.trim()}
          >
            <SendHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
};

// ==========================================
// 3. DASHBOARD PAGE PRINCIPAL
// ==========================================

export default function DashboardPage() {
  const { health: backendHealth, chatReady, chatStatus } = useBackendHealth();
  const [models, setModels] = useState<BackendModel[]>([]);
  const [entryMode, setEntryMode] = useState("file");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [fileId, setFileId] = useState<string | null>(null);
  const [uploadInfo, setUploadInfo] = useState<any>(null);
  const [processResult, setProcessResult] = useState<ProcessResult | null>(
    null
  );
  const [threshold, setThreshold] = useState<number>(0.7);
  const [loadingUpload, setLoadingUpload] = useState(false);
  const [loadingProcess, setLoadingProcess] = useState(false);
  const [validationDuration, setValidationDuration] = useState<number | null>(null);
  const [fileDuration, setFileDuration] = useState<number | null>(null);
  const [templateFormat, setTemplateFormat] = useState<TemplateFormat>("csv");
  const [filterYear, setFilterYear] = useState<string>("all");
  const [filterSex, setFilterSex] = useState<string>("all");
  const [isChatWidgetOpen, setIsChatWidgetOpen] = useState(false);

  // ESTADOS MANUALES
  const [manualInput, setManualInput] = useState({
    txt505: "",
    p208a: "",
    p301a: "",
    p507: "",
  });
  const [manualResult, setManualResult] = useState<any>(null);
  const manualResultRef = useRef<HTMLDivElement>(null);
  const [loadingManual, setLoadingManual] = useState(false);
  const [manualDuration, setManualDuration] = useState<number | null>(null);
  const [ocupacionDescripcion, setOcupacionDescripcion] = useState<
    string | null
  >(null);
  const [loadingDescripcion, setLoadingDescripcion] = useState(false);

  useEffect(() => {
    if (manualResult && manualResultRef.current) {
      const resultTop = manualResultRef.current.getBoundingClientRect().top;
      if (window.matchMedia("(max-width: 700px)").matches || resultTop > window.innerHeight - 180) {
        manualResultRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [manualResult]);

  // Inicialización
  useEffect(() => {
    getModels().then((res) => {
      setModels(res.models || []);
      if (res.models?.length) setSelectedModel(res.models[0].name);
    }).catch(() => toast.error("No se pudieron cargar los modelos."));
  }, []);

  // Logic Handlers
  const selectFile = (selected?: File, fromExample = false) => {
    if (!selected) return;
    if (!/\.(csv|xlsx?|parquet|dta)$/i.test(selected.name) || (DEMO_MODE && /\.xls$/i.test(selected.name))) {
      toast.error(DEMO_MODE ? "La demo acepta archivos propios CSV o Excel (.xlsx)." : "Selecciona un archivo CSV, Excel, Parquet o Stata.");
      return;
    }
    if (DEMO_MODE && /\.(parquet|dta)$/i.test(selected.name) && !fromExample) {
      toast.error("En la demo, Parquet y Stata se prueban con los ejemplos incluidos.");
      return;
    }
    setFile(selected);
    setFileId(null);
    setUploadInfo(null);
    setProcessResult(null);
    setValidationDuration(null);
    setFileDuration(null);
  };

  const handleUseExample = async () => {
    try {
      const response = await fetch(getTemplateUrl(templateFormat));
      if (!response.ok) throw new Error("No se pudo cargar el ejemplo.");
      const blob = await response.blob();
      const example = new File([blob], `ejemplo-enaho.${templateFormat}`, { type: blob.type });
      markDemoExample(example);
      selectFile(example, true);
      toast.info("Ejemplo sintético cargado. Pulsa Validar para continuar.");
    } catch {
      toast.error("No se pudo abrir el ejemplo de la demo.");
    }
  };

  const handleClearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFile(null);
    setFileId(null);
    setUploadInfo(null);
    setProcessResult(null);
    setValidationDuration(null);
    setFileDuration(null);
  };

  const handleUpload = async () => {
    if (!selectedModel || !file) return toast.error("Faltan datos requeridos");
    setLoadingUpload(true);
    const startedAt = performance.now();
    try {
      const res = await uploadFile(selectedModel, file);
      if (!res.success) throw new Error(res.error);
      setValidationDuration(performance.now() - startedAt);
      setFileId(res.file_id);
      setUploadInfo(res);
      toast.success("Carga exitosa");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoadingUpload(false);
    }
  };

  const handleProcess = async () => {
    if (!fileId) return;
    setLoadingProcess(true);
    const startedAt = performance.now();
    try {
      const res = await processFile(fileId, threshold);
      if (!res.success) throw new Error(res.error);
      setFileDuration(performance.now() - startedAt);
      setProcessResult(res);
      toast.success("Clasificación completa");
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoadingProcess(false);
    }
  };

  // HANDLE MANUAL PREDICTION
  const handleManualPredict = async () => {
    if (!selectedModel) return toast.error("Selecciona un modelo primero");
    if (!manualInput.txt505.trim())
      return toast.error("La descripción de la ocupación es obligatoria");
    if (!manualInput.p208a || parseInt(manualInput.p208a) < 14)
      return toast.error("La edad debe ser mayor a 13");
    if (!manualInput.p301a) return toast.error("Selecciona el nivel educativo");
    if (!manualInput.p507)
      return toast.error("Selecciona el desempeño (Categoría)");

    setLoadingManual(true);
    const startedAt = performance.now();
    try {
      const res = await predictSingle(selectedModel, manualInput);
      if (res.success && res.result) {
        setManualDuration(performance.now() - startedAt);
        setManualResult(res.result);
        toast.success("Clasificación exitosa");

        // Buscar la descripción del código
        setLoadingDescripcion(true);
        const descripcion = await getOccupationDescription(
          res.result.prediccion
        );
        setOcupacionDescripcion(descripcion);
        setLoadingDescripcion(false);
      } else {
        toast.error(res.error || "Error al clasificar");
      }
    } catch (e) {
      toast.error("Error de conexión");
    } finally {
      setLoadingManual(false);
    }
  };

  // HANDLE MANUAL DOWNLOAD
  const handleDownloadManual = async () => {
    if (!manualResult) return;
    const loadingToast = toast.loading("Generando Excel...");
    try {
      const blob = await downloadSingle(manualInput, manualResult);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `clasificacion_manual_${new Date().getTime()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
      toast.dismiss(loadingToast);
      toast.success("Archivo descargado");
    } catch (error) {
      console.error(error);
      toast.dismiss(loadingToast);
      toast.error("Error al descargar el archivo");
    }
  };

  // Filtering Logic
  const validRows = processResult?.valid_preview || [];
  const filteredValidRows = useMemo(() => {
    return validRows.filter(
      (r: any) =>
        (filterYear === "all" || String(r["año"]) === filterYear) &&
        (filterSex === "all" ||
          (r["p207_label"] ?? String(r["p207"])) === filterSex)
    );
  }, [validRows, filterYear, filterSex]);

  const summary = useMemo(() => {
    if (!processResult) return null;
    if (filterYear === "all" && filterSex === "all")
      return processResult.summary;
    const s: any = {
      by_year: {},
      by_sex: {},
      by_education: {},
      by_category: {},
    };
    filteredValidRows.forEach((r: any) => {
      if (r["año"]) s.by_year[r["año"]] = (s.by_year[r["año"]] || 0) + 1;
      if (r["p207_label"])
        s.by_sex[r["p207_label"]] = (s.by_sex[r["p207_label"]] || 0) + 1;
      if (r["p301a_label"])
        s.by_education[r["p301a_label"]] =
          (s.by_education[r["p301a_label"]] || 0) + 1;
      if (r["prediccion"])
        s.by_category[r["prediccion"]] =
          (s.by_category[r["prediccion"]] || 0) + 1;
    });
    return s;
  }, [processResult, filteredValidRows, filterYear, filterSex]);

  // Calcular promedio de confianza
  const averageConfidence = useMemo(() => {
    if (!processResult || filteredValidRows.length === 0) return 0;

    const sum = filteredValidRows.reduce((acc: number, row: any) => {
      const conf = parseFloat(row.confianza || 0);
      return acc + conf;
    }, 0);

    return (sum / filteredValidRows.length) * 100; // Convertir a porcentaje
  }, [processResult, filteredValidRows]);

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="flex min-h-14 items-center gap-2 border-b bg-background px-3 sm:px-6">
        <SidebarTrigger aria-label="Abrir menú" className="md:hidden" />
        <Separator orientation="vertical" className="mx-1 h-5! md:hidden" />
        <span className="text-sm font-medium">Clasificador CNO</span>
        <span className="ml-auto flex items-center gap-2 text-xs text-muted-foreground" role="status">
          <span className={`size-2 rounded-full ${DEMO_MODE || backendHealth?.status === "ok" ? "bg-emerald-600" : "bg-amber-500"}`} />
          {DEMO_MODE ? "Demo local" : backendHealth === undefined ? "Conectando…" : backendHealth?.status === "ok" ? "En línea" : "Sin conexión"}
        </span>
      </header>

      <div className="@container mx-auto w-full max-w-[1480px] px-4 py-4 sm:px-6 @min-[900px]:px-8 @min-[900px]:py-6">
        <div className="mb-4 border-b pb-4">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-[#0679ad]">ENAHO · CNO-2015</p>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Clasificación de ocupaciones</h1>
          </div>
        </div>

        <div className="grid min-w-0 items-start gap-6 @min-[850px]:grid-cols-[minmax(0,1fr)_16rem] @min-[1050px]:grid-cols-[minmax(0,1fr)_18rem] @min-[850px]:gap-10">
          {entryMode === "file" && <aside className="min-w-0 border-t-[3px] border-[#33b3a9] bg-card @min-[850px]:col-start-2 @min-[850px]:row-start-1">
            <h2 className="hidden items-center gap-2 border-b px-5 py-4 text-base font-semibold @min-[850px]:flex">
              <SlidersHorizontal className="size-4 text-primary" /> Parámetros
            </h2>
            <button type="button" className="flex min-h-12 w-full items-center gap-2 rounded-xl px-4 text-sm font-semibold @min-[850px]:hidden"
              aria-expanded={settingsOpen} aria-controls="configuracion" onClick={() => setSettingsOpen(!settingsOpen)}>
              <SlidersHorizontal className="size-4 text-primary" /> Parámetros
              <ChevronDown className={`ml-auto size-4 transition-transform ${settingsOpen ? "rotate-180" : ""}`} />
            </button>
            <div id="configuracion" className={`space-y-5 p-5 @min-[850px]:block ${settingsOpen ? "block border-t @min-[850px]:border-0" : "hidden"}`}>
              <div className="space-y-2">
                <Label htmlFor="modelo">{DEMO_MODE ? "Modelo mostrado (simulación)" : "Modelo de clasificación"}</Label>
                <Select
                  value={selectedModel}
                  onValueChange={(model) => {
                    setSelectedModel(model);
                    setFileId(null);
                    setUploadInfo(null);
                    setProcessResult(null);
                    setValidationDuration(null);
                    setFileDuration(null);
                    setManualResult(null);
                    setManualDuration(null);
                  }}
                  disabled={loadingUpload || loadingProcess || loadingManual}
                >
                  <SelectTrigger id="modelo" className="w-full">
                    <SelectValue placeholder="Seleccionar..." />
                  </SelectTrigger>
                  <SelectContent>
                    {models.map((m) => (
                      <SelectItem key={m.name} value={m.name}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3 border-t pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{DEMO_MODE ? "Umbral de coincidencia demo" : "Umbral de confianza"}</span>
                  <Badge
                    variant={threshold < 0.6 ? "destructive" : "secondary"}
                  >
                    {Math.round(threshold * 100)}%
                  </Badge>
                </div>
                <Slider
                  aria-label="Umbral de confianza"
                  value={[threshold]}
                  onValueChange={([v]) => setThreshold(v)}
                  min={0.3}
                  max={0.99}
                  step={0.01}
                  className="py-2"
                />
                <p className="text-xs leading-relaxed text-muted-foreground">Las predicciones por debajo del umbral se marcan para revisión.</p>
              </div>
            </div>
          </aside>}

          <section className={`min-w-0 @min-[850px]:col-start-1 @min-[850px]:row-start-1 ${entryMode === "manual" ? "@min-[850px]:col-span-2" : ""}`}>
            <Tabs value={entryMode} onValueChange={setEntryMode} className="min-w-0 gap-4">
              <TabsList aria-label="Método de clasificación" className="grid h-14 w-full grid-cols-2 rounded-none border-b bg-transparent p-0">
                <TabsTrigger value="file" className="h-full gap-2 rounded-none border-b-[3px] border-transparent px-1 text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">
                  <FileSpreadsheet /> Carga de archivo
                </TabsTrigger>
                <TabsTrigger value="manual" className="h-full gap-2 rounded-none border-b-[3px] border-transparent px-1 text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none">
                  <Keyboard /> Ingreso manual
                </TabsTrigger>
              </TabsList>

              {/* VISTA CARGA MASIVA */}
              <TabsContent value="file" className="mt-0 space-y-4">
                <Card className="gap-0 overflow-hidden rounded-sm border-0 bg-transparent py-0 shadow-none">
                  <CardHeader className={file ? "gap-0 px-0 pb-3 pt-1" : "gap-1 px-0 pb-4 pt-1"}>
                    <h2 className="text-xl font-semibold tracking-tight">Archivo de trabajo</h2>
                    {!file && <CardDescription>Selecciona un archivo para validar sus columnas antes de clasificar los registros.</CardDescription>}
                  </CardHeader>
                  <CardContent className="p-0">
                    {!file ? (
                      <div
                        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }}
                        onDrop={(event) => {
                          event.preventDefault();
                          setDragging(false);
                          if (event.dataTransfer.files.length > 1) return toast.error("Selecciona un archivo a la vez.");
                          selectFile(event.dataTransfer.files[0]);
                        }}
                        className={`flex flex-col items-center gap-4 rounded-sm border-2 border-dashed px-3 py-10 text-center sm:py-14 ${dragging ? "border-[#33b3a9] bg-accent" : "border-[#038dd3]/40 bg-card"}`}
                      >
                        <div className="flex size-14 items-center justify-center rounded-2xl border border-primary/10 bg-background text-primary shadow-sm">
                          <FileSpreadsheet className="size-7" />
                        </div>
                        <div>
                          <p className="font-semibold">{dragging ? "Suelta el archivo aquí" : "Selecciona o arrastra un archivo"}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{DEMO_MODE ? "Tus archivos CSV o Excel; Parquet y Stata con ejemplos" : "CSV, Excel, Parquet o Stata"}</p>
                        </div>
                        <Button onClick={() => fileInputRef.current?.click()}><Upload /> Seleccionar archivo</Button>
                      </div>
                    ) : (
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2">
                        <div className="flex min-w-0 items-center gap-3 flex-1">
                          <div className="h-10 w-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                            <FileText className="h-6 w-6" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">
                              {file.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {(file.size / 1024).toFixed(1)} KB · {uploadInfo ? "Validado" : "Pendiente de validación"}
                              {validationDuration !== null && ` en ${formatDuration(validationDuration)}`}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 w-full md:w-auto">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleClearFile}
                            disabled={loadingUpload || loadingProcess}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <X className="h-4 w-4 mr-1" /> Quitar
                          </Button>
                          <Separator
                            orientation="vertical"
                            className="h-6 hidden md:block"
                          />
                          {!uploadInfo ? (
                            <Button
                              size="sm"
                              onClick={handleUpload}
                              disabled={loadingUpload}
                              className="w-full md:w-auto"
                            >
                              {loadingUpload ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Upload className="h-4 w-4 mr-2" />
                              )}{" "}
                              Validar
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={handleProcess}
                              disabled={loadingProcess}
                              className="bg-primary text-primary-foreground w-full md:w-auto"
                            >
                              {loadingProcess ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Sparkles className="h-4 w-4 mr-2" />
                              )}{" "}
                              Clasificar
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                    <Input
                      id="file-upload"
                      type="file"
                      className="hidden"
                      ref={fileInputRef}
                      onChange={(event) => {
                        selectFile(event.target.files?.[0]);
                        event.target.value = "";
                      }}
                      accept={DEMO_MODE ? ".csv,.xlsx" : ".csv,.xlsx,.xls,.parquet,.dta"}
                    />

                    {(loadingUpload || loadingProcess) && (
                      <p role="status" className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                        {loadingUpload ? "Validando las columnas del archivo…" : "Clasificando los registros…"}
                      </p>
                    )}
                  </CardContent>
                  {!file && <div className="mt-4 flex flex-wrap items-center gap-3 border-t py-3">
                    <div className="mr-auto flex items-center gap-2 text-sm font-medium">
                      <FileSpreadsheet className="size-4 text-muted-foreground" /> {DEMO_MODE ? "Ejemplo sintético" : "Plantilla de carga"}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Select value={templateFormat} onValueChange={(v: TemplateFormat) => setTemplateFormat(v)}>
                        <SelectTrigger aria-label="Formato de plantilla"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="csv">CSV</SelectItem>
                          <SelectItem value="xlsx">Excel</SelectItem>
                          <SelectItem value="parquet">Parquet</SelectItem>
                          <SelectItem value="dta">Stata</SelectItem>
                        </SelectContent>
                      </Select>
                      {DEMO_MODE && <Button variant="outline" onClick={handleUseExample}>Usar ejemplo</Button>}
                      <Button variant="outline" asChild><a href={getTemplateUrl(templateFormat)} download={DEMO_MODE ? `ejemplo-enaho.${templateFormat}` : undefined}><Download /> Descargar</a></Button>
                    </div>
                  </div>}
                </Card>

                {/* PREVIEW */}
                {uploadInfo && !processResult && !loadingProcess && (
                  <div className="animate-in fade-in slide-in-from-bottom-4">
                    <PreviewTable
                      title="Previsualización de Carga"
                      rows={uploadInfo.preview}
                      emptyMessage=""
                      icon={Database}
                    />
                  </div>
                )}

                {/* RESULTS */}
                {processResult && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-bottom-6 duration-700">
                    {fileDuration !== null && (
                      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                        <Clock3 className="size-4" /> Clasificación completada en {formatDuration(fileDuration)}
                      </p>
                    )}
                    <div className="grid grid-cols-1 min-[420px]:grid-cols-2 @min-[1040px]:grid-cols-4 gap-3 animate-in fade-in slide-in-from-top-4">
                      <StatCard
                        title="Válidos"
                        value={formatNumber(processResult.valid_rows)}
                        subtitle="Clasificados Exitosamente"
                        icon={CheckCircle2}
                        color="green"
                      />
                      <StatCard
                        title="Revisión"
                        value={formatNumber(processResult.invalid_rows)}
                        subtitle="Registros inválidos"
                        icon={AlertCircle}
                        color="orange"
                      />
                      <StatCard
                        title={DEMO_MODE ? "Coincidencia demo" : "Confianza"}
                        value={
                          averageConfidence > 0 ? `${averageConfidence.toFixed(1)}%` : "-"
                        }
                        subtitle="Promedio de la vista previa"
                        icon={TrendingUp}
                        color="blue"
                      />
                      <StatCard
                        title="Categorías"
                        value={Object.keys(summary?.by_category || {}).length}
                        subtitle="Ocupaciones Únicas"
                        icon={Layers}
                        color="purple"
                      />
                    </div>
                    {/* Explorador */}
                    <Card className="gap-0 overflow-hidden border shadow-sm bg-card py-0">
                      <CardHeader className="border-b bg-muted/5 px-4 py-3 [.border-b]:pb-3 sm:px-5">
                        <div className="flex flex-col md:flex-row justify-between md:items-center gap-3">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Filter className="h-4 w-4" /> Explorador de
                            Resultados
                          </CardTitle>
                          <div className="flex flex-wrap gap-2 w-full md:w-auto">
                            <Select
                              value={filterYear}
                              onValueChange={setFilterYear}
                            >
                              <SelectTrigger className="h-9 w-full md:w-[130px] text-xs">
                                <SelectValue placeholder="Año" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">Todo Año</SelectItem>
                                {Object.keys(
                                  processResult.summary?.by_year || {}
                                ).map((y) => (
                                  <SelectItem key={y} value={y}>
                                    {y}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Select
                              value={filterSex}
                              onValueChange={setFilterSex}
                            >
                              <SelectTrigger className="h-9 w-full md:w-[130px] text-xs">
                                <SelectValue placeholder="Sexo" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">Todo Sexo</SelectItem>
                                {Object.keys(
                                  processResult.summary?.by_sex || {}
                                ).map((s) => (
                                  <SelectItem key={s} value={s}>
                                    {s}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {(filterYear !== "all" || filterSex !== "all") && (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-9 w-9"
                                onClick={() => {
                                  setFilterYear("all");
                                  setFilterSex("all");
                                }}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <Tabs defaultValue="valid" className="w-full">
                        <div className="overflow-x-auto border-b px-3 sm:px-5">
                          <TabsList className="h-10 min-w-full justify-start gap-4 bg-transparent p-0">
                            <TabsTrigger
                              value="valid"
                              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 font-medium"
                            >
                              Predicciones ({filteredValidRows.length})
                            </TabsTrigger>
                            <TabsTrigger
                              value="invalid"
                              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-amber-500 rounded-none h-full px-0 text-amber-600 font-medium"
                            >
                              Errores (
                              {processResult.invalid_preview?.length || 0})
                            </TabsTrigger>
                            <TabsTrigger
                              value="graphs"
                              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-blue-500 rounded-none h-full px-0 font-medium"
                            >
                              Gráficos
                            </TabsTrigger>
                          </TabsList>
                        </div>
                        <div className="min-w-0 bg-muted/5 p-2 sm:p-3">
                          <TabsContent value="valid" className="mt-0 h-full">
                            <PreviewTable
                              title="Registros Clasificados"
                              rows={filteredValidRows}
                              maxCols={6}
                              emptyMessage="Sin resultados"
                              icon={FileCheck2}
                            />
                          </TabsContent>
                          <TabsContent value="invalid" className="mt-0 h-full">
                            <PreviewTable
                              title="Registros No Procesados"
                              rows={processResult.invalid_preview || []}
                              emptyMessage="No hay errores."
                              icon={AlertCircle}
                            />
                          </TabsContent>
                          <TabsContent value="graphs" className="mt-0">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <Card>
                                <CardHeader>
                                  <CardTitle className="text-sm">
                                    Por Año
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <Bars
                                    data={summary?.by_year}
                                    emptyMessage="-"
                                    colorClass="bg-blue-500"
                                  />
                                </CardContent>
                              </Card>
                              <Card>
                                <CardHeader>
                                  <CardTitle className="text-sm">
                                    Por Categoría
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <Bars
                                    data={summary?.by_category}
                                    emptyMessage="-"
                                    colorClass="bg-[#8383fd]"
                                  />
                                </CardContent>
                              </Card>
                              <Card>
                                <CardHeader>
                                  <CardTitle className="text-sm">
                                    Por Educación
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <Bars
                                    data={summary?.by_education}
                                    emptyMessage="-"
                                    colorClass="bg-amber-500"
                                  />
                                </CardContent>
                              </Card>
                              <Card>
                                <CardHeader>
                                  <CardTitle className="text-sm">
                                    Por Sexo
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <Bars
                                    data={summary?.by_sex}
                                    emptyMessage="-"
                                    colorClass="bg-pink-500"
                                  />
                                </CardContent>
                              </Card>
                            </div>
                          </TabsContent>
                        </div>
                      </Tabs>
                    </Card>
                    {/* Descargas */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {processResult.high_file && (
                        <Button
                          variant="outline"
                          className="h-24 flex flex-col items-start justify-center gap-1.5 border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100 hover:text-emerald-900 transition-colors"
                          asChild
                        >
                          <a
                            href={getDownloadUrl(
                              "valid",
                              processResult.high_file
                            )}
                            download={DEMO_MODE ? processResult.high_file : undefined}
                            target="_blank"
                            className="w-full px-4"
                          >
                            <div className="bg-emerald-200 p-2 rounded-full mb-1">
                              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                            </div>
                            <span className="font-bold text-emerald-800 text-sm">
                              {DEMO_MODE ? "Coincidencia alta" : "Confiables"}
                            </span>
                            <span className="text-[10px] text-emerald-700/70">
                              {DEMO_MODE ? "Resultados ilustrativos" : "Descargar predicciones seguras"}
                            </span>
                          </a>
                        </Button>
                      )}
                      {processResult.low_file && (
                        <Button
                          variant="outline"
                          className="h-24 flex flex-col items-start justify-center gap-1.5 border-amber-200 bg-amber-50/50 hover:bg-amber-100 hover:text-amber-900 transition-colors"
                          asChild
                        >
                          <a
                            href={getDownloadUrl(
                              "invalid",
                              processResult.low_file
                            )}
                            download={DEMO_MODE ? processResult.low_file : undefined}
                            target="_blank"
                            className="w-full px-4"
                          >
                            <div className="bg-amber-200 p-2 rounded-full mb-1">
                              <AlertCircle className="h-5 w-5 text-amber-700" />
                            </div>
                            <span className="font-bold text-amber-800 text-sm">
                              Revisión
                            </span>
                            <span className="text-[10px] text-amber-700/70">
                              Descargar baja confianza
                            </span>
                          </a>
                        </Button>
                      )}
                      {processResult.valid_file && (
                        <Button
                          variant="outline"
                          className="h-24 flex flex-col items-start justify-center gap-1.5 hover:bg-muted/50"
                          asChild
                        >
                          <a
                            href={getDownloadUrl(
                              "valid",
                              processResult.valid_file
                            )}
                            download={DEMO_MODE ? processResult.valid_file : undefined}
                            target="_blank"
                            className="w-full px-4"
                          >
                            <div className="bg-muted p-2 rounded-full mb-1">
                              <FileSpreadsheet className="h-5 w-5 text-foreground" />
                            </div>
                            <span className="font-bold text-sm">Completo</span>
                            <span className="text-[10px] text-muted-foreground">
                              Todos los registros
                            </span>
                          </a>
                        </Button>
                      )}
                      {processResult.invalid_file && (
                        <Button
                          variant="outline"
                          className="h-24 flex flex-col items-start justify-center gap-1.5 hover:bg-muted/50"
                          asChild
                        >
                          <a
                            href={getDownloadUrl(
                              "invalid",
                              processResult.invalid_file
                            )}
                            download={DEMO_MODE ? processResult.invalid_file : undefined}
                            target="_blank"
                            className="w-full px-4"
                          >
                            <div className="bg-muted p-2 rounded-full mb-1">
                              <FileWarning className="h-5 w-5 text-foreground" />
                            </div>
                            <span className="font-bold text-sm">
                              Log de Errores
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              Estructura inválida
                            </span>
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </TabsContent>

              {/* VISTA INGRESO MANUAL */}
              <TabsContent value="manual" className="mt-0">
                <div className="grid min-w-0 items-start gap-5 @min-[700px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                  {/* Formulario */}
                  <Card className="@container/manual min-w-0 gap-3 py-4 shadow-sm">
                    <CardHeader className="gap-1 px-5">
                      <CardTitle className="flex items-center gap-2">
                        <Calculator className="h-5 w-5 text-primary" />{" "}
                        Clasificador Individual
                      </CardTitle>
                      <CardDescription>Completa los datos del registro.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-4 px-5 @min-[480px]/manual:grid-cols-2">
                      <div className="order-2 min-w-0 space-y-1.5">
                        <Label htmlFor="modelo-manual">{DEMO_MODE ? "Modelo mostrado (simulación)" : "Modelo de clasificación"}</Label>
                        <Select
                          value={selectedModel}
                          onValueChange={(model) => {
                            setSelectedModel(model);
                            setManualResult(null);
                            setManualDuration(null);
                            setOcupacionDescripcion(null);
                          }}
                          disabled={loadingManual}
                        >
                          <SelectTrigger id="modelo-manual" className="w-full bg-muted/20">
                            <SelectValue placeholder="Seleccionar modelo..." />
                          </SelectTrigger>
                          <SelectContent>
                            {models.map((model) => (
                              <SelectItem key={model.name} value={model.name}>{model.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="order-1 col-span-full min-w-0 space-y-1.5">
                        <Label
                          htmlFor="txt505"
                          className="text-xs font-semibold uppercase text-muted-foreground"
                        >
                          Ocupación principal
                        </Label>
                        <Textarea
                          id="txt505"
                          placeholder="Ej: Ingeniero civil supervisor de obras de saneamiento..."
                          value={manualInput.txt505}
                          onChange={(e) =>
                            setManualInput({
                              ...manualInput,
                              txt505: e.target.value,
                            })
                          }
                          className="min-h-20 resize-y bg-muted/20"
                        />
                      </div>
                      <div className="contents">
                        <div className="order-3 min-w-0 space-y-1.5">
                          <Label
                            htmlFor="p208a"
                            className="text-xs font-semibold uppercase text-muted-foreground"
                          >
                            Edad (14 años o más)
                          </Label>
                          <Input
                            id="p208a"
                            type="number"
                            min={14}
                            placeholder="Ej: 35"
                            value={manualInput.p208a}
                            onChange={(e) =>
                              setManualInput({
                                ...manualInput,
                                p208a: e.target.value,
                              })
                            }
                            className="w-full bg-muted/20"
                          />
                        </div>
                        <div className="order-4 min-w-0 space-y-1.5">
                          <Label
                            htmlFor="p301a"
                            className="text-xs font-semibold uppercase text-muted-foreground"
                          >
                            Nivel educativo
                          </Label>
                          <Select
                            value={manualInput.p301a}
                            onValueChange={(v) =>
                              setManualInput({ ...manualInput, p301a: v })
                            }
                          >
                            <SelectTrigger id="p301a" className="w-full bg-muted/20">
                              <SelectValue placeholder="Seleccionar..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="1">1. Sin nivel</SelectItem>
                              <SelectItem value="2">2. Inicial</SelectItem>
                              <SelectItem value="3">
                                3. Primaria inc.
                              </SelectItem>
                              <SelectItem value="4">
                                4. Primaria comp.
                              </SelectItem>
                              <SelectItem value="5">
                                5. Secundaria inc.
                              </SelectItem>
                              <SelectItem value="6">
                                6. Secundaria comp.
                              </SelectItem>
                              <SelectItem value="7">
                                7. Sup. No Univ. inc.
                              </SelectItem>
                              <SelectItem value="8">
                                8. Sup. No Univ. comp.
                              </SelectItem>
                              <SelectItem value="9">
                                9. Sup. Univ. inc.
                              </SelectItem>
                              <SelectItem value="10">
                                10. Sup. Univ. comp.
                              </SelectItem>
                              <SelectItem value="11">
                                11. Maestría/Doc.
                              </SelectItem>
                              <SelectItem value="12">
                                12. Básica Esp.
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="order-5 min-w-0 space-y-1.5">
                        <Label
                          htmlFor="p507"
                          className="text-xs font-semibold uppercase text-muted-foreground"
                        >
                          Categoría ocupacional
                        </Label>
                        <Select
                          value={manualInput.p507}
                          onValueChange={(v) =>
                            setManualInput({ ...manualInput, p507: v })
                          }
                        >
                          <SelectTrigger id="p507" className="w-full bg-muted/20">
                            <SelectValue placeholder="Seleccionar..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">
                              1. Empleador / Patrono
                            </SelectItem>
                            <SelectItem value="2">2. Independiente</SelectItem>
                            <SelectItem value="3">3. Empleado</SelectItem>
                            <SelectItem value="4">4. Obrero</SelectItem>
                            <SelectItem value="5">5. TFNR</SelectItem>
                            <SelectItem value="6">
                              6. Trabajador del hogar
                            </SelectItem>
                            <SelectItem value="7">7. Otro</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        className="order-6 col-span-full w-full bg-primary text-primary-foreground"
                        onClick={handleManualPredict}
                        disabled={loadingManual}
                      >
                        {loadingManual ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <Sparkles className="h-4 w-4 mr-2" />
                        )}{" "}
                        Calcular Clasificación
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Resultado Manual */}
                  <div ref={manualResultRef} className="min-w-0 scroll-mt-4" aria-live="polite">
                    {manualResult ? (
                      <Card className="gap-0 overflow-hidden border border-[#8383fd]/40 bg-card py-0 shadow-sm">
                        <CardHeader className="gap-1 border-b bg-[#8383fd]/5 px-5 py-3 [.border-b]:pb-3">
                          <CardTitle className="text-base">Resultado de la clasificación</CardTitle>
                          {manualDuration !== null && (
                            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Clock3 className="size-3.5" /> Clasificado en {formatDuration(manualDuration)}
                            </p>
                          )}
                        </CardHeader>
                        <CardContent className="space-y-5 p-5">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Código CNO-2015</p>
                            <p className="mt-1 text-5xl font-semibold tracking-tight text-primary">{manualResult.prediccion}</p>
                          </div>
                          <div className="border-t pt-4">
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Descripción</p>
                            {loadingDescripcion ? (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Loader2 className="size-4 animate-spin" />
                                <span>Cargando descripción…</span>
                              </div>
                            ) : ocupacionDescripcion ? (
                              <p className="text-base font-medium leading-relaxed">{ocupacionDescripcion}</p>
                            ) : (
                              <p className="text-sm text-muted-foreground">No se encontró descripción para este código.</p>
                            )}
                          </div>
                          <div className="space-y-3 border-t pt-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm text-muted-foreground">{DEMO_MODE ? "Coincidencia demo" : "Confianza"}</span>
                              <span className="text-lg font-semibold">{(manualResult.confianza * 100).toFixed(1)}%</span>
                            </div>
                            <Progress
                              value={manualResult.confianza * 100}
                              className={`h-2 ${
                                manualResult.es_confiable
                                  ? "bg-emerald-100 [&>div]:bg-emerald-600"
                                  : "bg-amber-100 [&>div]:bg-amber-600"
                              }`}
                            />
                            <p className={`text-xs font-semibold ${
                                manualResult.es_confiable
                                  ? "text-emerald-700"
                                  : "text-amber-700"
                              }`}
                            >
                              {manualResult.es_confiable
                                ? (DEMO_MODE ? "Coincidencia ilustrativa alta" : "Predicción confiable")
                                : "Revisión sugerida"}
                            </p>
                          </div>
                          <Button variant="outline" onClick={handleDownloadManual} className="w-full">
                            <Download className="size-4" /> Descargar Excel
                          </Button>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="rounded-sm border border-dashed bg-card p-5 text-sm text-muted-foreground">
                        El código CNO y su descripción aparecerán aquí después de clasificar.
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </section>
        </div>
      </div>

      {/* CHATBOT FLOATING */}
      <ChatWidget
        isOpen={isChatWidgetOpen}
        onClose={() => setIsChatWidgetOpen(false)}
        chatReady={chatReady}
        chatStatus={chatStatus}
      />

      {!isChatWidgetOpen && (
        <Button
          size="icon"
          aria-label="Abrir asistente CNO"
          title="Abrir asistente CNO"
          className="fixed bottom-5 right-5 z-50 size-14 rounded-full shadow-lg sm:bottom-7 sm:right-7"
          onClick={() => setIsChatWidgetOpen(true)}
        >
          <MessageCircle className="size-6" />
          {chatReady && (
            <span className="absolute right-0 top-0 size-3.5 rounded-full border-2 border-background bg-emerald-500" />
          )}
        </Button>
      )}

    </div>
  );
}
