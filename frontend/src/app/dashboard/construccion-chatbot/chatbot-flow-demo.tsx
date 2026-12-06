"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowRight, BookOpenText, Check, Database, GitMerge, MessageCircleMore,
  Pause, Play, RotateCcw, Search, SendHorizontal, Server, Sparkles,
} from "lucide-react";

const QUESTION = "¿Qué hace el código CNO 5212?";
const EXAMPLE_ANSWER = "5212 · Vendedores minoristas en tiendas y establecimientos (excepto kioscos y mercados). Entre sus tareas están describir la mercadería y calcular precios.";
const DURATIONS = [2900, 2900, 3300, 3100, 4200] as const;
const TOTAL_DURATION = DURATIONS.reduce((sum, duration) => sum + duration, 0);
const VECTOR_BARS = [24, 46, 32, 63, 39, 56, 29, 69, 43, 54, 35, 61, 27, 49, 38, 57];

const phases = [
  { label: "Entrada", icon: MessageCircleMore, technical: "El navegador prepara una petición con la pregunta actual. El historial visible no se envía como contexto." },
  { label: "Análisis", icon: Server, technical: "Flask detecta el código 5212. El modelo multilingüe también representa la pregunta como un vector de 768 dimensiones." },
  { label: "Búsqueda", icon: Search, technical: "La coincidencia exacta del código se prioriza. FAISS busca registros cercanos por significado y la lista se fusiona sin duplicados." },
  { label: "Contexto", icon: BookOpenText, technical: "El prompt reúne código, descripción detallada, tareas, ejemplos y jerarquía. Sus reglas piden no inventar datos." },
  { label: "Respuesta", icon: Sparkles, technical: "Gemini 2.5 Flash redacta con ese contexto. La clave está configurada en el servidor y el texto vuelve a la interfaz." },
] as const;

function ProgressLine({ value }: { value: number }) {
  return <div className="h-1.5 overflow-hidden rounded-full bg-[#cceae8]"><motion.div className="h-full rounded-full bg-[#038dd3]" initial={false} animate={{ width: `${value * 100}%` }} transition={{ duration: 0.12, ease: "linear" }} /></div>;
}

function Scene({ phase, elapsed, isPlaying }: { phase: number; elapsed: number; isPlaying: boolean }) {
  const fraction = Math.min(1, elapsed / DURATIONS[phase]);
  const typedQuestion = QUESTION.slice(0, Math.ceil(QUESTION.length * fraction));
  const typedAnswer = EXAMPLE_ANSWER.slice(0, Math.ceil(EXAMPLE_ANSWER.length * fraction));

  if (phase === 0) return (
    <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
      <div className="rounded-xl border bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><MessageCircleMore className="size-4 text-[#038dd3]" /> Asistente CNO <span className="ml-auto font-normal">Navegador</span></div>
        <div className="mt-4 min-h-20 rounded-lg border border-[#038dd3]/30 bg-[#f8fcfd] px-4 py-3 text-base" aria-hidden="true">{typedQuestion}<motion.span animate={{ opacity: isPlaying ? [1, 0, 1] : 1 }} transition={{ duration: 0.8, repeat: isPlaying ? Infinity : 0 }} className="ml-0.5 text-[#038dd3]">▍</motion.span></div>
        <span className="sr-only">Pregunta del ejemplo: {QUESTION}</span>
        <div className="mt-3 flex justify-end"><motion.span animate={{ backgroundColor: fraction > 0.8 ? "#08638d" : "#cbdadd" }} className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white"><SendHorizontal className="size-4" /> Enviar</motion.span></div>
      </div>
      <motion.div initial={{ opacity: 0, x: -12 }} animate={{ opacity: fraction > 0.65 ? 1 : 0.15, x: fraction > 0.65 ? 0 : -12 }} className="flex items-center justify-center gap-2 rounded-full border border-[#33b3a9]/40 bg-[#33b3a9]/10 px-4 py-2 text-xs font-semibold text-[#08638d]"><span>POST /api/chatbot</span><ArrowRight className="size-4" /></motion.div>
    </div>
  );

  if (phase === 1) return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className="rounded-full border bg-white px-3 py-1.5">“{QUESTION}”</span><ArrowRight className="size-4 text-[#33b3a9]" /><span className="font-semibold text-[#08638d]">Flask procesa la consulta</span></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border bg-white p-4 sm:p-5"><div className="flex items-center gap-2 text-sm font-semibold"><Search className="size-4 text-[#038dd3]" /> Lectura del código</div><div className="mt-5 flex items-center gap-2 text-sm"><span className="text-muted-foreground">Código detectado</span><motion.span initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: fraction > 0.22 ? 1 : 0, scale: fraction > 0.22 ? 1 : 0.7 }} className="rounded-lg border border-[#038dd3]/30 bg-[#038dd3]/10 px-3 py-1 font-mono font-bold text-[#08638d]">5212</motion.span></div><p className="mt-5 text-xs leading-relaxed text-muted-foreground">Permite buscar la entrada exacta del catálogo.</p></div>
        <div className="rounded-xl border bg-white p-4 sm:p-5"><div className="flex items-center gap-2 text-sm font-semibold"><Database className="size-4 text-[#1b9b90]" /> Representación semántica</div><div className="mt-4 flex h-16 items-end gap-1 overflow-hidden" aria-hidden="true">{VECTOR_BARS.map((height, index) => <motion.span key={index} initial={{ scaleY: 0.15, opacity: 0.2 }} animate={{ scaleY: fraction > 0.18 + index * 0.035 ? 1 : 0.15, opacity: fraction > 0.18 + index * 0.035 ? 1 : 0.2 }} transition={{ duration: 0.28 }} style={{ height }} className="w-2 shrink-0 origin-bottom rounded-t bg-[#33b3a9]" />)}</div><p className="mt-2 text-xs text-muted-foreground">Esquema visual del vector; no muestra sus valores reales.</p></div>
      </div>
    </div>
  );

  if (phase === 2) return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="relative overflow-hidden rounded-xl border bg-white p-4 sm:p-5"><div className="flex items-center gap-2 text-sm font-semibold"><Search className="size-4 text-[#038dd3]" /> Búsqueda exacta</div><div className="mt-4 rounded-lg border border-[#038dd3]/35 bg-[#038dd3]/6 p-3"><span className="font-mono text-lg font-bold text-[#08638d]">5212</span><p className="mt-1 text-xs leading-relaxed">Vendedores minoristas en tiendas y establecimientos (excepto kioscos y mercados)</p></div><motion.div initial={{ opacity: 0 }} animate={{ opacity: fraction > 0.28 ? 1 : 0 }} className="mt-3 flex items-center gap-1 text-xs font-semibold text-[#087e72]"><Check className="size-3.5" /> Coincidencia encontrada</motion.div></div>
        <div className="rounded-xl border bg-white p-4 sm:p-5"><div className="flex items-center gap-2 text-sm font-semibold"><Database className="size-4 text-[#1b9b90]" /> FAISS · similitud</div><p className="mt-3 text-xs text-muted-foreground">Compara la pregunta con los 473 vectores del índice.</p><div className="mt-4"><ProgressLine value={fraction} /></div><div className="mt-3 space-y-1.5" aria-hidden="true">{[0, 1, 2].map((item) => <motion.div key={item} animate={{ opacity: fraction > 0.35 + item * 0.17 ? 1 : 0.2, x: fraction > 0.35 + item * 0.17 ? 0 : 8 }} className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-[#33b3a9]" /><span className="h-1.5 rounded-full bg-[#cceae8]" style={{ width: `${75 - item * 13}%` }} /></motion.div>)}</div><p className="mt-3 text-xs text-muted-foreground">Añade entradas relacionadas por significado.</p></div>
      </div>
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: fraction > 0.72 ? 1 : 0, y: fraction > 0.72 ? 0 : 8 }} className="flex items-center gap-2 rounded-lg border border-[#33b3a9]/30 bg-[#33b3a9]/8 px-3 py-2 text-xs font-medium"><GitMerge className="size-4 shrink-0 text-[#087e72]" /> Se fusionan las dos búsquedas y el código exacto queda primero.</motion.div>
    </div>
  );

  if (phase === 3) return (
    <div className="grid gap-3 lg:grid-cols-[1.3fr_0.7fr]">
      <div className="rounded-xl border bg-white p-4 sm:p-5"><div className="flex items-center gap-2 text-sm font-semibold"><BookOpenText className="size-4 text-[#038dd3]" /> Contexto recuperado · CNO 5212</div><div className="mt-3 space-y-2">{[
        { label: "Ocupación", value: "Vendedores minoristas en tiendas y establecimientos" },
        { label: "Descripción", value: "Ofrecen productos nuevos o usados al público." },
        { label: "Tareas", value: "Describen la mercadería y calculan precios." },
      ].map((field, index) => <motion.div key={field.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: fraction > index * 0.22 ? 1 : 0, x: fraction > index * 0.22 ? 0 : -10 }} className="grid gap-1 rounded-lg bg-[#f5f9fa] px-3 py-2 text-xs sm:grid-cols-[6rem_1fr]"><strong className="text-[#08638d]">{field.label}</strong><span>{field.value}</span></motion.div>)}</div></div>
      <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: fraction > 0.52 ? 1 : 0, x: fraction > 0.52 ? 0 : 12 }} className="rounded-xl border border-[#8383fd]/25 bg-[#8383fd]/5 p-4 sm:p-5"><div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-[#6363d6]" /> Instrucciones</div><p className="mt-4 text-xs leading-relaxed">Usar el código exacto, responder en español y evitar información ajena al contexto.</p><div className="mt-4 flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#6363d6]">Contexto + pregunta <ArrowRight className="size-3.5" /> Gemini</div></motion.div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="relative mx-auto flex max-w-md items-center justify-between gap-3 px-2 text-xs font-semibold text-muted-foreground"><div className="absolute left-8 right-8 top-4 h-px bg-[#cceae8]" /><span className="relative z-10 flex size-9 items-center justify-center rounded-full border bg-white text-[#6363d6]"><Sparkles className="size-4" /></span><motion.span initial={false} animate={{ left: `${10 + fraction * 80}%` }} transition={{ duration: 0.12, ease: "linear" }} className="absolute top-[11px] z-20 size-2.5 rounded-full bg-[#33b3a9] shadow-[0_0_0_4px_#33b3a933]" /><span className="relative z-10 flex size-9 items-center justify-center rounded-full border bg-white text-[#08638d]"><MessageCircleMore className="size-4" /></span></div>
      <div className="rounded-xl border bg-white p-4 shadow-sm sm:p-5"><div className="flex items-center gap-2 text-xs font-semibold text-[#08638d]"><Sparkles className="size-4" /> Respuesta que vuelve al navegador</div><p className="mt-4 min-h-24 text-sm leading-relaxed" aria-hidden="true">{typedAnswer}<motion.span animate={{ opacity: isPlaying ? [1, 0, 1] : 1 }} transition={{ duration: 0.8, repeat: isPlaying ? Infinity : 0 }} className="ml-0.5 text-[#038dd3]">▍</motion.span></p><span className="sr-only">Ejemplo de respuesta: {EXAMPLE_ANSWER}</span></div>
      <p className="text-xs leading-relaxed text-muted-foreground">Texto ilustrativo basado en el registro 5212. Esta demostración no llama a Gemini.</p>
    </div>
  );
}

export function ChatbotFlowDemo() {
  const [phase, setPhase] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { amount: 0.25 });
  const shouldReduceMotion = useReducedMotion();
  const PhaseIcon = phases[phase].icon;
  const duration = DURATIONS[phase];
  const pastDuration = DURATIONS.slice(0, phase).reduce((sum, value) => sum + value, 0);
  const progress = (pastDuration + elapsed) / TOTAL_DURATION;

  useEffect(() => {
    if (!inView || hasStarted || shouldReduceMotion) return;
    const frame = window.requestAnimationFrame(() => { setHasStarted(true); setIsPlaying(true); });
    return () => window.cancelAnimationFrame(frame);
  }, [inView, hasStarted, shouldReduceMotion]);

  useEffect(() => {
    if (!inView || !isPlaying) return;
    const timer = window.setInterval(() => setElapsed((current) => Math.min(current + 50, duration)), 50);
    return () => window.clearInterval(timer);
  }, [duration, inView, isPlaying, phase]);

  useEffect(() => {
    if (!isPlaying || elapsed < duration) return;
    const frame = window.requestAnimationFrame(() => {
      if (phase < phases.length - 1) { setPhase(phase + 1); setElapsed(0); }
      else { setIsPlaying(false); setIsFinished(true); }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [duration, elapsed, isPlaying, phase]);

  const selectPhase = (index: number) => { setHasStarted(true); setIsPlaying(false); setIsFinished(false); setPhase(index); setElapsed(DURATIONS[index]); };
  const togglePlayback = () => {
    setHasStarted(true);
    if (isPlaying) { setIsPlaying(false); return; }
    if (phase === phases.length - 1 && elapsed >= duration) { setPhase(0); setElapsed(0); }
    else if (elapsed >= duration) setElapsed(0);
    setIsFinished(false);
    setIsPlaying(true);
  };
  const restart = () => { setHasStarted(true); setIsPlaying(false); setIsFinished(false); setPhase(0); setElapsed(0); };

  return (
    <div ref={containerRef} className="rounded-2xl border bg-card p-4 sm:p-6" data-testid="chatbot-flow-demo">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#0878aa]">Simulación del funcionamiento</p><h3 className="mt-1 text-lg font-semibold sm:text-xl">De una pregunta a una respuesta</h3><p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">Ejemplo basado en el registro real CNO 5212. La simulación muestra el proceso sin enviar una consulta real.</p></div><div className="flex gap-2" role="group" aria-label="Controles de la simulación"><button type="button" onClick={togglePlayback} className="inline-flex items-center gap-2 rounded-lg border border-[#038dd3]/30 bg-white px-3 py-2 text-sm font-semibold text-[#08638d] hover:bg-[#038dd3]/5">{isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}{isPlaying ? "Pausar" : isFinished ? "Repetir" : "Reproducir"}</button><button type="button" onClick={restart} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm text-muted-foreground hover:text-foreground"><RotateCcw className="size-4" />Reiniciar</button></div></div>

      <div className="mt-5 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Etapas de la simulación">{phases.map(({ label, icon: Icon }, index) => <button key={label} type="button" onClick={() => selectPhase(index)} aria-current={phase === index ? "step" : undefined} className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${phase === index ? "border-[#038dd3] bg-[#038dd3] text-white" : index < phase ? "border-[#33b3a9]/50 bg-[#33b3a9]/10 text-[#08638d]" : "bg-white text-muted-foreground hover:border-[#038dd3]/40"}`}><Icon className="size-3.5" />{label}</button>)}</div>
      <div className="mt-2" role="progressbar" aria-label="Progreso de la simulación" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hasStarted ? progress * 100 : 0)}><ProgressLine value={hasStarted ? progress : 0} /></div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(230px,0.6fr)]">
        <div className="min-h-[280px] min-w-0 overflow-hidden rounded-xl border border-[#038dd3]/15 bg-[#f4f8f9] p-4 sm:min-h-[320px] sm:p-6" data-testid="flow-scene"><div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#08638d]"><PhaseIcon className="size-4" />{phases[phase].label}<span className="ml-auto text-muted-foreground">0{phase + 1} / 05</span></div><AnimatePresence mode="wait" initial={false}><motion.div key={phase} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}><Scene phase={phase} elapsed={elapsed} isPlaying={isPlaying} /></motion.div></AnimatePresence></div>
        <div className="flex flex-col rounded-xl border border-[#8383fd]/20 bg-[#8383fd]/5 p-4 sm:p-5"><div className="flex items-center gap-2 text-sm font-semibold"><Server className="size-4 text-[#6363d6]" /> Qué ocurre aquí</div><div className="mt-4 flex-1" aria-live="polite"><AnimatePresence mode="wait" initial={false}><motion.p key={phase} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }} transition={{ duration: 0.2 }} className="text-sm leading-relaxed text-muted-foreground">{phases[phase].technical}</motion.p></AnimatePresence></div><div className="mt-6 flex items-center gap-2 border-t border-[#8383fd]/20 pt-3 text-xs font-medium text-[#6363d6]"><span className={`size-2 rounded-full ${isPlaying ? "bg-[#33b3a9]" : "bg-[#8383fd]"}`} />{isPlaying ? "Reproduciendo" : isFinished ? "Simulación terminada" : "Explora las etapas"}</div></div>
      </div>
    </div>
  );
}
