"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring } from "framer-motion";
import {
  ArrowDown, ArrowRight, BookOpenText, BrainCircuit, Check, ChevronDown,
  Code2, Database, GitMerge, Layers3, MessageCircleMore,
  Search, ShieldCheck, Sparkles,
} from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ChatbotFlowDemo } from "./chatbot-flow-demo";
import { DEMO_MODE } from "@/lib/demo-config";

type QueryMode = "codigo" | "descripcion";
type ArchitectureMode = "preparacion" | "consulta";

const preparationStages = [
  { label: "CNO-2015", detail: "Documento fuente", icon: BookOpenText },
  { label: "Tabla CNO", detail: "473 registros", icon: Database },
  { label: "MPNet", detail: "Vectores de 768 dimensiones", icon: BrainCircuit },
  { label: "FAISS", detail: "Índice para buscar", icon: Layers3 },
] as const;

const stages = [
  {
    label: "Catálogo",
    title: "Organizar el conocimiento de la CNO",
    icon: Database,
    description: "El punto de partida es un archivo estructurado con códigos y contenido de la CNO-2015. Cada registro reúne el nombre de la ocupación, su descripción, tareas, ejemplos y lugar en la jerarquía.",
    detail: "El servidor lee DataChatbot.parquet y construye un texto por registro. En ese texto prioriza el código, el título, la descripción detallada y las tareas; también incorpora ejemplos y niveles superiores de la clasificación.",
  },
  {
    label: "Índice",
    title: "Preparar una búsqueda por significado",
    icon: Layers3,
    description: "Los textos del catálogo se convierten en representaciones numéricas. Así se pueden recuperar ocupaciones relacionadas aunque la pregunta no repita exactamente sus palabras.",
    detail: "Se utiliza sentence-transformers/paraphrase-multilingual-mpnet-base-v2 para generar vectores normalizados. FAISS IndexFlatIP permite compararlos; los vectores y el índice se guardan en disco y se reutilizan al iniciar el servidor.",
  },
  {
    label: "Pregunta",
    title: "Identificar qué está buscando la persona",
    icon: MessageCircleMore,
    description: "La pregunta se envía desde el navegador al servidor. Si contiene un código CNO, el sistema puede darle prioridad; si está escrita como una descripción, busca por significado.",
    detail: "La interfaz envía la pregunta actual a POST /api/chatbot. El backend detecta códigos de uno a cuatro dígitos. El historial que se ve en la pantalla no se envía como contexto de la siguiente consulta.",
  },
  {
    label: "Recuperación",
    title: "Reunir los fragmentos más pertinentes",
    icon: Search,
    description: "La búsqueda combina coincidencias de código y similitud semántica. Los resultados por código se colocan primero y se completan con registros relacionados, evitando duplicados.",
    detail: "Un código de cuatro dígitos se busca de forma exacta; los de dos o tres dígitos buscan prefijos y uno de un dígito se busca como gran grupo. En paralelo, FAISS busca por similitud. La interfaz solicita hasta 15 registros para formar el contexto.",
  },
  {
    label: "Contexto",
    title: "Dar a Gemini información y reglas claras",
    icon: BookOpenText,
    description: "Los registros recuperados se convierten en contexto para la respuesta. Las instrucciones piden priorizar coincidencias exactas, usar la descripción detallada y reconocer cuando no se encuentra un código.",
    detail: "El prompt incluye código, título, descripción, tareas, ejemplos y jerarquía de cada resultado. Marca el tipo de coincidencia e indica responder en español y no inventar información fuera del contexto proporcionado.",
  },
  {
    label: "Respuesta",
    title: "Redactar y mostrar la respuesta",
    icon: Sparkles,
    description: "Gemini redacta una explicación a partir de la pregunta y los registros recuperados. El servidor devuelve el texto, y la interfaz lo muestra en la conversación.",
    detail: "La implementación actual llama a gemini-2.5-flash desde el backend. La clave institucional se configura en el servidor y no se incluye en la petición del navegador. La ruta también admite Mistral vía Ollama, pero la interfaz usa Gemini.",
  },
] as const;

const examples: Record<QueryMode, { question: string; label: string; route: string; focus: string }> = {
  codigo: {
    question: "¿Qué dice la CNO sobre el código 5212?",
    label: "Con código",
    route: "Coincidencia de código + similitud",
    focus: "Se detecta 5212 y se prioriza su coincidencia exacta antes de añadir registros relacionados.",
  },
  descripcion: {
    question: "¿Qué tareas realiza un vendedor de frutas?",
    label: "Por descripción",
    route: "Similitud semántica",
    focus: "No hay un código en la pregunta: el índice busca registros cuyo contenido tenga un significado cercano.",
  },
};

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

export default function ChatbotConstructionPage() {
  const [queryMode, setQueryMode] = useState<QueryMode>("codigo");
  const [activeStage, setActiveStage] = useState(0);
  const [architectureMode, setArchitectureMode] = useState<ArchitectureMode>("consulta");
  const { scrollYProgress } = useScroll();
  const readingProgress = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });
  const stage = stages[activeStage];
  const StageIcon = stage.icon;
  const example = examples[queryMode];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-svh bg-background text-foreground">
        <motion.div aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-[#33b3a9]" style={{ scaleX: readingProgress }} />
        <header className="flex min-h-14 items-center gap-3 border-b bg-card px-4 sm:px-7">
          <SidebarTrigger aria-label="Abrir menú" className="md:hidden" />
          <span className="text-sm font-medium">Construcción del chatbot</span>
          <span className="ml-auto hidden text-xs text-muted-foreground sm:block">Asistente CNO · CNO-2015</span>
        </header>

        <div className="mx-auto w-full max-w-[1200px] px-4 pb-20 sm:px-7 xl:px-10">
          <Reveal className="pt-8 sm:pt-12">
            <div className="relative overflow-hidden rounded-2xl border border-[#038dd3]/20 bg-[#123c52] px-6 py-8 text-white sm:px-10 sm:py-10">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full border border-white/10 bg-[#038dd3]/20 blur-2xl" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 right-36 size-64 rounded-full bg-[#33b3a9]/15 blur-3xl" />
              <div className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(250px,0.8fr)]">
                <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold"><GitMerge className="size-3.5" /> Del catálogo a la conversación</span>
                <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">Cómo construimos el<br /><span className="text-[#80dfd6]">asistente CNO</span></h1>
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">Una guía visual de lo que sucede cuando alguien pregunta por un código o una ocupación: cómo se encuentra información relevante y cómo se convierte en una respuesta.</p>
                <a href="#recorrido" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-[#80dfd6]">Explorar el recorrido <ArrowDown className="size-4" /></a>
                </div>
                <div aria-hidden="true" className="relative hidden rounded-2xl border border-white/15 bg-white/6 p-5 lg:block">
                  <div className="absolute bottom-12 left-10 top-12 w-px bg-gradient-to-b from-[#80dfd6]/30 via-[#80dfd6] to-[#80dfd6]/30" />
                  {[
                    { icon: MessageCircleMore, title: "Pregunta", caption: "Código u ocupación" },
                    { icon: Search, title: "Búsqueda CNO", caption: "Coincidencia + significado" },
                    { icon: Sparkles, title: "Respuesta", caption: "Contexto para Gemini" },
                  ].map(({ icon: Icon, title, caption }, index) => (
                    <motion.div key={title} initial={{ opacity: 0, x: 12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.14, duration: 0.35 }} className="relative flex items-center gap-4 py-2.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#80dfd6]/40 bg-[#123c52] text-[#80dfd6]"><Icon className="size-4" /></span>
                      <span><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-white/65">{caption}</span></span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal className="mt-5">
            <div className="flex flex-col gap-3 rounded-xl border border-[#8383fd]/25 bg-[#8383fd]/5 px-5 py-4 sm:flex-row sm:items-center">
              <BrainCircuit className="size-5 shrink-0 text-[#6363d6]" aria-hidden="true" />
              <p className="text-sm leading-relaxed"><strong>Dos piezas distintas del proyecto.</strong> El clasificador asigna un código CNO a una respuesta abierta. Este asistente responde preguntas sobre la CNO usando información recuperada del catálogo y Gemini.</p>
              <Link href="/dashboard/entrenamiento" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#08638d] hover:underline sm:ml-auto">Ver entrenamiento <ArrowRight className="size-4" /></Link>
            </div>
          </Reveal>

          <section id="datos" aria-labelledby="datos-title" className="scroll-mt-8 pt-12 sm:pt-16">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0878aa]">Base de conocimiento</p>
              <h2 id="datos-title" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Qué datos consulta el asistente</h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">El proyecto organizó la información del documento CNO-2015 en una tabla jerárquica. La aplicación usa esa tabla como <strong>base de consulta</strong> del chatbot; los registros ENAHO corresponden al entrenamiento de los modelos de clasificación.</p>
            </Reveal>
            <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
              <Reveal>
                <div className="h-full rounded-2xl border bg-card p-5 sm:p-6">
                  <div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#038dd3]/10 text-[#08638d]"><Database className="size-5" /></span><div><h3 className="font-semibold">DataChatbot.parquet</h3><p className="mt-1 text-sm text-muted-foreground">Archivo de conocimiento usado por esta versión del backend.</p></div></div>
                  <div className="mt-5 grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-[#038dd3]/7 p-3"><p className="text-xl font-semibold text-[#08638d] sm:text-2xl">473</p><p className="mt-1 text-xs leading-tight text-muted-foreground">registros y códigos distintos</p></div>
                    <div className="rounded-xl bg-[#33b3a9]/10 p-3"><p className="text-xl font-semibold text-[#08638d] sm:text-2xl">10</p><p className="mt-1 text-xs leading-tight text-muted-foreground">grandes grupos (0–9)</p></div>
                    <div className="rounded-xl bg-[#8383fd]/8 p-3"><p className="text-xl font-semibold text-[#6363d6] sm:text-2xl">14</p><p className="mt-1 text-xs leading-tight text-muted-foreground">campos por registro</p></div>
                  </div>
                  <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Conteos comprobados en el archivo incluido en el proyecto; no son estadísticas de uso del chatbot.</p>
                </div>
              </Reveal>
              <Reveal>
                <div className="h-full rounded-2xl border bg-card p-5 sm:p-6">
                  <h3 className="font-semibold">Qué contiene cada entrada</h3>
                  <div className="mt-4 divide-y text-sm">
                    <div className="flex gap-3 py-3 first:pt-0"><span className="w-24 shrink-0 font-semibold text-[#08638d]">Jerarquía</span><span className="text-muted-foreground">Códigos y nombres de gran grupo, subgrupo principal, subgrupo y grupo primario.</span></div>
                    <div className="flex gap-3 py-3"><span className="w-24 shrink-0 font-semibold text-[#08638d]">Descripción</span><span className="text-muted-foreground">Textos del grupo y descripción detallada de la ocupación.</span></div>
                    <div className="flex gap-3 py-3 last:pb-0"><span className="w-24 shrink-0 font-semibold text-[#08638d]">Uso real</span><span className="text-muted-foreground">Tareas y ejemplos de ocupaciones clasificadas.</span></div>
                  </div>
                </div>
              </Reveal>
            </div>
          </section>

          <section id="recorrido" aria-labelledby="recorrido-title" className="scroll-mt-8 pt-12 sm:pt-16">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0878aa]">Recorrido interactivo</p>
              <h2 id="recorrido-title" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Sigue una pregunta de principio a fin</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Elige un tipo de pregunta y abre cada etapa. Este recorrido explica el funcionamiento; no envía ninguna consulta al servidor.</p>
            </Reveal>

            <Reveal className="mt-6">
              <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de pregunta de ejemplo">
                    {(Object.keys(examples) as QueryMode[]).map((mode) => (
                      <button key={mode} type="button" onClick={() => setQueryMode(mode)} aria-pressed={queryMode === mode}
                        className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${queryMode === mode ? "border-[#038dd3] bg-[#038dd3] text-white" : "border-border bg-background hover:border-[#038dd3]/50"}`}>
                        {examples[mode].label}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">Ejemplo ilustrativo</span>
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={queryMode} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}
                    className="mt-4 grid gap-3 rounded-xl border border-[#33b3a9]/30 bg-[#33b3a9]/5 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
                    <div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pregunta</p><p className="mt-1 text-base font-medium sm:text-lg">“{example.question}”</p></div>
                    <span className="w-fit rounded-full border border-[#33b3a9]/40 bg-card px-3 py-1.5 text-xs font-semibold text-[#08638d]">{example.route}</span>
                  </motion.div>
                </AnimatePresence>
              </div>
            </Reveal>

            <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
              <Reveal>
                <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2" aria-label="Etapas de construcción y respuesta">
                  {stages.map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.label}>
                        <button type="button" onClick={() => setActiveStage(index)} aria-current={activeStage === index ? "step" : undefined}
                          className={`flex h-full min-h-24 w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors sm:p-4 ${activeStage === index ? "border-[#038dd3] bg-[#038dd3]/8 shadow-sm" : "bg-card hover:border-[#038dd3]/40 hover:bg-[#038dd3]/3"}`}>
                          <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${activeStage === index ? "bg-[#038dd3] text-white" : "bg-muted text-[#08638d]"}`}><Icon className="size-4" aria-hidden="true" /></span>
                          <span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">0{index + 1}</span><span className="mt-0.5 block text-sm font-semibold">{item.label}</span></span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </Reveal>

              <div className="min-w-0" aria-live="polite">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.article key={activeStage} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.22 }}
                    className="flex h-full min-h-[360px] flex-col rounded-2xl border border-[#038dd3]/20 bg-card p-5 shadow-sm sm:p-7">
                    <div className="flex items-start justify-between gap-4">
                      <span className="flex size-12 items-center justify-center rounded-xl bg-[#038dd3]/10 text-[#08638d]"><StageIcon className="size-6" aria-hidden="true" /></span>
                      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Etapa 0{activeStage + 1} / 06</span>
                    </div>
                    <h3 className="mt-5 text-xl font-semibold tracking-tight sm:text-2xl">{stage.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">{stage.description}</p>
                    {activeStage === 3 && <p className="mt-4 rounded-lg border border-[#33b3a9]/30 bg-[#33b3a9]/8 p-3 text-sm"><strong>En este ejemplo:</strong> {example.focus}</p>}
                    <details className="group mt-auto border-t pt-5 text-sm open:mt-5">
                      <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-[#08638d]">Ver detalle técnico <ChevronDown className="size-4 transition-transform group-open:rotate-180" /></summary>
                      <p className="mt-3 leading-relaxed text-muted-foreground">{stage.detail}</p>
                    </details>
                  </motion.article>
                </AnimatePresence>
              </div>
            </div>
          </section>

          <section id="arquitectura" aria-labelledby="arquitectura-title" className="mt-14 border-t pt-12 sm:mt-16 sm:pt-14">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0878aa]">Arquitectura RAG</p>
              <h2 id="arquitectura-title" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Una base preparada, una búsqueda por pregunta</h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">RAG combina recuperación de información y generación de texto. Mira cómo una pregunta atraviesa el sistema o revisa cómo se prepara el catálogo.</p>
              <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Momento de la arquitectura">
                <button type="button" onClick={() => setArchitectureMode("consulta")} aria-pressed={architectureMode === "consulta"} className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${architectureMode === "consulta" ? "border-[#038dd3] bg-[#038dd3] text-white" : "bg-card hover:border-[#038dd3]/50"}`}>Responder una consulta</button>
                <button type="button" onClick={() => setArchitectureMode("preparacion")} aria-pressed={architectureMode === "preparacion"} className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${architectureMode === "preparacion" ? "border-[#038dd3] bg-[#038dd3] text-white" : "bg-card hover:border-[#038dd3]/50"}`}>Preparar el catálogo</button>
              </div>
            </Reveal>
            <div className="mt-4">
              <AnimatePresence mode="wait" initial={false}>
                {architectureMode === "consulta" ? <motion.div key="consulta" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}><ChatbotFlowDemo /></motion.div> :
                  <motion.div key="preparacion" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="rounded-2xl border bg-card p-5 sm:p-7">
                    <h3 className="text-lg font-semibold">Preparación de la base de consulta</h3><p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">Al iniciar el servidor se cargan los vectores y el índice guardados; si no existen, se generan a partir de la tabla CNO.</p>
                    <ol className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">{preparationStages.map(({ label, detail, icon: Icon }, index) => <li key={label} className="rounded-xl border border-[#038dd3]/15 bg-background p-4"><span className="flex items-center justify-between"><Icon className="size-5 text-[#08638d]" aria-hidden="true" />{index < preparationStages.length - 1 && <ArrowRight className="size-4 text-[#33b3a9]" aria-hidden="true" />}</span><p className="mt-4 text-sm font-semibold">{label}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></li>)}</ol>
                    <details className="group mt-5 border-t pt-4 text-sm"><summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-[#08638d]">Ver implementación <ChevronDown className="size-4 transition-transform group-open:rotate-180" /></summary><p className="mt-3 leading-relaxed text-muted-foreground">El backend transforma el contenido de cada registro con paraphrase-multilingual-mpnet-base-v2. Guarda 473 vectores de 768 dimensiones y un índice FAISS IndexFlatIP para reutilizarlos.</p></details>
                  </motion.div>}
              </AnimatePresence>
            </div>
          </section>

          <section aria-labelledby="limites-title" className="mt-12 rounded-2xl border bg-card p-5 sm:p-7">
            <Reveal>
              <div className="flex items-center gap-3"><ShieldCheck className="size-6 text-[#08638d]" aria-hidden="true" /><h2 id="limites-title" className="text-xl font-semibold sm:text-2xl">Cómo interpretar sus respuestas</h2></div>
              <div className="mt-5 grid gap-4 text-sm leading-relaxed sm:grid-cols-2">
                <p className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-[#1b9b90]" aria-hidden="true" /><span>Sirve para consultar códigos, descripciones, tareas y ejemplos presentes en el catálogo.</span></p>
                <p className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-[#1b9b90]" aria-hidden="true" /><span>La respuesta se genera a partir del contexto recuperado; conviene verificar el código y la descripción en casos ambiguos.</span></p>
                <p className="flex items-start gap-2"><Code2 className="mt-0.5 size-4 shrink-0 text-[#7373da]" aria-hidden="true" /><span>El asistente no ejecuta los modelos entrenados del clasificador cuando responde una pregunta.</span></p>
                <p className="flex items-start gap-2"><MessageCircleMore className="mt-0.5 size-4 shrink-0 text-[#7373da]" aria-hidden="true" /><span>Cada pregunta se procesa por separado: el historial visible no se usa como memoria del modelo.</span></p>
              </div>
              <details className="group mt-6 rounded-xl border border-[#8383fd]/25 bg-[#8383fd]/5 px-4 py-3 text-sm"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">Limitación conocida en códigos del grupo 0 <ChevronDown className="size-4 shrink-0 text-[#6363d6] transition-transform group-open:rotate-180" /></summary><p className="mt-3 leading-relaxed text-muted-foreground">En el archivo actual, 12 códigos de ese grupo están guardados con tres caracteres, sin el cero inicial. Por ejemplo, figura 111 en lugar de 0111. Una consulta con 0111 puede perder la coincidencia exacta, aunque la búsqueda semántica todavía podría encontrar información relacionada. El backend no modifica esos códigos en esta versión.</p></details>
            </Reveal>
          </section>

          <Reveal className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#038dd3]/8 px-5 py-5 sm:px-7">
            <div><p className="font-semibold">{DEMO_MODE ? "¿Quieres probar la consulta CNO en la demo?" : "¿Quieres probarlo con una consulta real?"}</p><p className="mt-1 text-sm text-muted-foreground">{DEMO_MODE ? "Pregunta por un código o una ocupación. La respuesta se construye localmente, sin Gemini." : "Abre el asistente y pregunta por un código o una ocupación."}</p></div>
            <Link href="/dashboard/chat" className="inline-flex items-center gap-2 rounded-lg bg-[#08638d] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#075575]">Ir al Asistente CNO <ArrowRight className="size-4" /></Link>
          </Reveal>
        </div>
      </div>
    </MotionConfig>
  );
}
