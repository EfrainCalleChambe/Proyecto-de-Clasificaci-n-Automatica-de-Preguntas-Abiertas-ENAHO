"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Database, GitBranch, ScanText } from "lucide-react";

function Swap({ itemKey, children }: { itemKey: string | number; children: ReactNode }) {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={itemKey}
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
        transition={{ duration: reduceMotion ? 0 : 0.23, ease: "easeOut" }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

const hierarchy = [
  { code: "2", level: "Gran grupo", name: "Profesionales científicos e intelectuales", classes: "10 grandes grupos" },
  { code: "23", level: "Subgrupo principal", name: "Profesionales de la enseñanza", classes: "43 subgrupos principales" },
  { code: "231", level: "Subgrupo", name: "Profesores de universidades y de la enseñanza superior", classes: "140 subgrupos" },
  { code: "2311", level: "Grupo primario", name: "Profesores de universidades", classes: "473 grupos primarios en el catálogo" },
] as const;

export function ContextExplorer() {
  const [view, setView] = useState<"codigo" | "proceso">("codigo");
  const [level, setLevel] = useState(3);
  const [route, setRoute] = useState<"literal" | "revision">("revision");

  return (
    <div className="mt-5 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0878aa]">Explora el contexto</p><h3 className="mt-1 text-lg font-semibold">Del registro al código</h3></div>
        <div className="flex rounded-lg border bg-background p-1" role="group" aria-label="Contexto del proyecto">
          <button type="button" onClick={() => setView("codigo")} aria-pressed={view === "codigo"} className={`rounded-md px-3 py-2 text-xs font-semibold ${view === "codigo" ? "bg-[#038dd3] text-white" : "text-muted-foreground"}`}>Código CNO</button>
          <button type="button" onClick={() => setView("proceso")} aria-pressed={view === "proceso"} className={`rounded-md px-3 py-2 text-xs font-semibold ${view === "proceso" ? "bg-[#038dd3] text-white" : "text-muted-foreground"}`}>Flujo de codificación</button>
        </div>
      </div>

      <div className="mt-5" aria-live="polite">
        <Swap itemKey={view}>
          {view === "codigo" ? (
            <div>
              <p className="text-sm text-muted-foreground">Cada dígito añade detalle. Selecciona un nivel para leer el mismo ejemplo a distinta profundidad.</p>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Niveles del código CNO">
                {hierarchy.map((item, index) => (
                  <button key={item.code} type="button" onClick={() => setLevel(index)} aria-pressed={level === index} className={`rounded-xl border p-3 text-left transition-colors ${level === index ? "border-[#038dd3] bg-[#038dd3]/7" : "hover:border-[#038dd3]/40"}`}>
                    <strong className="block text-xl tabular-nums text-[#08638d]">{item.code}<span className="text-muted-foreground/50">{"·".repeat(3 - index)}</span></strong>
                    <span className="mt-1 block text-xs text-muted-foreground">{item.level}</span>
                  </button>
                ))}
              </div>
              <div className="mt-3 rounded-xl bg-[#038dd3]/6 p-4" aria-live="polite"><Swap itemKey={level}><p className="text-xs font-semibold uppercase tracking-wide text-[#0878aa]">{hierarchy[level].level} · {hierarchy[level].code}</p><p className="mt-1 font-semibold">{hierarchy[level].name}</p><p className="mt-2 text-xs text-muted-foreground">{hierarchy[level].classes}</p></Swap></div>
            </div>
          ) : (
            <div>
              <p className="text-sm text-muted-foreground">En el flujo documentado para 2025, el sistema busca coincidencias literales. Los casos sin coincidencia pasan por revisión y clasificación manual antes de validar la base.</p>
              <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Ruta de codificación">
                <button type="button" onClick={() => setRoute("literal")} aria-pressed={route === "literal"} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${route === "literal" ? "border-[#33b3a9] bg-[#33b3a9]/15 text-[#164e4b]" : "text-muted-foreground"}`}>Literal encontrado</button>
                <button type="button" onClick={() => setRoute("revision")} aria-pressed={route === "revision"} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${route === "revision" ? "border-[#8383fd] bg-[#8383fd]/12 text-[#5353ae]" : "text-muted-foreground"}`}>Sin coincidencia</button>
              </div>
              <div className="mt-4" aria-live="polite"><Swap itemKey={route}><div className="grid gap-2 text-sm sm:grid-cols-[1fr_auto_1fr_auto_1fr]"><div className="rounded-lg border bg-background p-3 font-medium">Respuesta recolectada</div><ArrowRight className="mx-auto size-4 rotate-90 self-center text-[#33b3a9] sm:rotate-0" aria-hidden="true" /><div className="rounded-lg border bg-background p-3 font-medium">{route === "literal" ? "Coincidencia literal" : "Revisión del caso"}</div><ArrowRight className="mx-auto size-4 rotate-90 self-center text-[#33b3a9] sm:rotate-0" aria-hidden="true" /><div className="rounded-lg border border-[#038dd3]/30 bg-[#038dd3]/7 p-3 font-medium">{route === "literal" ? "Codificación automática" : "Corrección o codificación manual"}</div></div><p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Check className="size-4 text-[#33b3a9]" /> Ambas rutas terminan con la validación de la base clasificada.</p></Swap></div>
              <details className="mt-4 border-t pt-3 text-xs text-muted-foreground"><summary className="cursor-pointer font-semibold text-foreground">Escala del trabajo en el diagnóstico de 2025</summary><p className="mt-2 leading-relaxed">La ENAHO tiene más de 400 preguntas; para el módulo 500 se describieron 60 preguntas por codificar y 42 campos de respuesta abierta. En el gráfico de enero a setiembre de 2025, la proporción de casos codificados estuvo entre 40,6 % y 44 %. Esa proporción describe el flujo previo, no la accuracy de los modelos nuevos.</p><p className="mt-2 leading-relaxed">El estudio estimó 11 personas para el módulo, incluidas 2 dedicadas a ocupación. El costo mensual de S/ 23 000 era referencial y usaba un proxy para el equipo de apoyo; no representa un ahorro medido del proyecto.</p></details>
            </div>
          )}
        </Swap>
      </div>
    </div>
  );
}

const fields = [
  { code: "P505a", label: "Ocupación", kind: "Texto abierto", question: "¿Cuál es la ocupación principal que desempeñó?", answer: "Tejedora de chompa de lana en máquina de tejer", role: "Describe el trabajo que se debe clasificar." },
  { code: "P505b", label: "Tareas", kind: "Texto abierto", question: "¿Qué tareas realizó en su ocupación principal?", answer: "Tejer chompa de lana en máquina de tejer", role: "Aclara qué hace la persona en su trabajo." },
  { code: "P506", label: "Actividad", kind: "Texto abierto", question: "¿A qué se dedica el negocio o empresa donde trabajó?", answer: "Confección de chompa de lana en su vivienda", role: "Da contexto sobre la actividad económica." },
  { code: "P208a", label: "Edad", kind: "Dato estructurado", question: "¿Qué edad tiene en años cumplidos?", answer: "66 años", role: "Variable de contexto que se añade en dos estrategias." },
  { code: "P301a", label: "Educación", kind: "Dato estructurado", question: "¿Cuál es el último año o grado de estudios que aprobó?", answer: "Secundaria completa", role: "Aporta contexto sobre el nivel educativo." },
  { code: "P507", label: "Categoría", kind: "Dato estructurado", question: "¿Cómo se desempeñó en su ocupación principal?", answer: "Empleado", role: "Distingue la categoría ocupacional." },
] as const;

export function CaseFields() {
  const [selected, setSelected] = useState(0);
  const field = fields[selected];

  return (
    <div className="mt-5 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2"><Database className="size-5 text-[#038dd3]" /><h3 className="font-semibold">Un registro, seis variables posibles</h3></div>
      <p className="mt-2 text-sm text-muted-foreground">Selecciona un campo de este ejemplo para ver la pregunta y el valor que recibió el modelo.</p>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Campos del registro">
        {fields.map((item, index) => <button key={item.code} type="button" onClick={() => setSelected(index)} aria-pressed={selected === index} className={`rounded-lg border px-3 py-2 text-left transition-colors ${selected === index ? "border-[#038dd3] bg-[#038dd3]/7" : "hover:border-[#038dd3]/40"}`}><span className="block text-xs font-semibold text-[#08638d]">{item.code}</span><span className="text-sm">{item.label}</span></button>)}
      </div>
      <div className="mt-3 rounded-xl bg-muted/45 p-4" aria-live="polite"><Swap itemKey={selected}><p className="text-xs font-semibold uppercase tracking-wide text-[#0878aa]">{field.kind} · {field.code}</p><p className="mt-1 text-sm text-muted-foreground">{field.question}</p><p className="mt-3 font-semibold">“{field.answer}”</p><p className="mt-2 text-xs text-muted-foreground">{field.role}</p></Swap></div>
      <p className="mt-3 text-xs text-muted-foreground">La etiqueta objetivo de este ejemplo es <strong className="text-foreground">7351 · Tejedores a mano y en telares</strong>.</p>
    </div>
  );
}

const phases = ["Respuesta", "Limpieza", "Tokens", "Representación"] as const;
const exampleTokens = ["tejedora", "chompa", "lana", "máquina", "tejer"];

export function PreprocessLab() {
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState(0);
  const [representation, setRepresentation] = useState<"tfidf" | "contextual">("tfidf");

  return (
    <div className="mt-5 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2"><ScanText className="size-5 text-[#038dd3]" /><h3 className="font-semibold">Sigue una respuesta hasta el modelo</h3></div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Etapa de preparación">
        {phases.map((name, index) => <button key={name} type="button" onClick={() => setPhase(index)} aria-pressed={phase === index} className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold ${phase === index ? "border-[#038dd3] bg-[#038dd3] text-white" : "bg-background text-muted-foreground hover:border-[#038dd3]/40"}`}>0{index + 1} · {name}</button>)}
      </div>
      <div className="mt-4 min-h-40 rounded-xl bg-muted/45 p-4 sm:p-5" aria-live="polite"><Swap itemKey={`${phase}-${representation}`}>
        {phase === 0 && <div><p className="text-xs font-semibold uppercase tracking-wide text-[#0878aa]">P505a · Respuesta abierta</p><p className="mt-4 text-lg font-medium">“Tejedora de chompa de lana en máquina de tejer”</p><p className="mt-3 text-xs text-muted-foreground">El texto procede de una respuesta libre, con posibles variantes de escritura.</p></div>}
        {phase === 1 && <div><p className="text-xs font-semibold uppercase tracking-wide text-[#0878aa]">Normalización y limpieza</p><p className="mt-4 text-lg font-medium">“tejedora chompa lana máquina tejer”</p><p className="mt-3 text-xs text-muted-foreground">Se unifican mayúsculas, espacios y formas del texto; se revisan faltantes y registros sin información útil.</p></div>}
        {phase === 2 && <div><p className="text-xs font-semibold uppercase tracking-wide text-[#0878aa]">Unidades para el procesamiento</p><div className="mt-4 flex flex-wrap gap-2">{exampleTokens.map((token, index) => <motion.span key={token} initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.2, delay: reduceMotion ? 0 : index * 0.05 }} className="rounded-md border border-[#33b3a9]/40 bg-card px-2.5 py-1.5 text-sm font-medium">{token}</motion.span>)}</div><p className="mt-3 text-xs text-muted-foreground">Las palabras y secuencias de palabras permiten construir las entradas; los tokenizadores de transformers pueden dividirlas de otra manera.</p></div>}
        {phase === 3 && <div><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold uppercase tracking-wide text-[#0878aa]">Dos representaciones</p><div className="flex rounded-md border bg-card p-1" role="group" aria-label="Representación del texto"><button type="button" onClick={() => setRepresentation("tfidf")} aria-pressed={representation === "tfidf"} className={`rounded px-2 py-1 text-xs ${representation === "tfidf" ? "bg-[#038dd3]/15 font-semibold text-[#08638d]" : "text-muted-foreground"}`}>TF-IDF</button><button type="button" onClick={() => setRepresentation("contextual")} aria-pressed={representation === "contextual"} className={`rounded px-2 py-1 text-xs ${representation === "contextual" ? "bg-[#8383fd]/15 font-semibold text-[#5353ae]" : "text-muted-foreground"}`}>Embeddings</button></div></div><div className="mt-4 flex flex-wrap items-center gap-2 text-sm"><span className="rounded-md border bg-card px-2.5 py-1.5">Texto preparado</span><ArrowRight className="size-4 text-[#33b3a9]" aria-hidden="true" /><span className="rounded-md border bg-card px-2.5 py-1.5">{representation === "tfidf" ? "Términos y n-gramas" : "Tokens con contexto"}</span><ArrowRight className="size-4 text-[#33b3a9]" aria-hidden="true" /><span className="rounded-md border border-[#038dd3]/30 bg-[#038dd3]/7 px-2.5 py-1.5 font-semibold">{representation === "tfidf" ? "Vector TF-IDF" : "Vectores contextuales"}</span></div><p className="mt-4 text-xs leading-relaxed text-muted-foreground">{representation === "tfidf" ? "Regresión logística y SVM usan hasta 15 000 características de palabras y secuencias de 1 a 3 palabras." : "BETO, XLM-RoBERTa y BERTIN procesan secuencias tokenizadas de hasta 128 tokens según los notebooks."}</p></div>}
      </Swap></div>
    </div>
  );
}

type Strategy = "inicial" | "concatenado" | "multimodal";

export function StrategyFlow({ strategy }: { strategy: Strategy }) {
  const [family, setFamily] = useState<"clasicos" | "transformers">("clasicos");
  const includesContext = strategy !== "inicial";
  const isMultimodal = strategy === "multimodal";
  const representation = family === "clasicos" ? (isMultimodal ? "TF-IDF + edad escalada + categorías codificadas" : "TF-IDF de la entrada") : (isMultimodal ? "Encoder de texto + variables estructuradas" : "Tokenización + encoder preentrenado");

  return (
    <div className="mt-5 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0878aa]">Ruta de la información</p><h3 className="mt-1 font-semibold">Así se construye la entrada</h3></div><div className="flex rounded-lg border bg-background p-1" role="group" aria-label="Familia de modelos"><button type="button" onClick={() => setFamily("clasicos")} aria-pressed={family === "clasicos"} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${family === "clasicos" ? "bg-[#038dd3]/15 text-[#08638d]" : "text-muted-foreground"}`}>Clásicos</button><button type="button" onClick={() => setFamily("transformers")} aria-pressed={family === "transformers"} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${family === "transformers" ? "bg-[#8383fd]/15 text-[#5353ae]" : "text-muted-foreground"}`}>Transformers</button></div></div>
      <div className="mt-5" aria-live="polite"><Swap itemKey={`${strategy}-${family}`}><div className="grid items-stretch gap-3 text-sm sm:grid-cols-[1fr_auto_1fr_auto_1fr]"><div className="rounded-xl border border-[#038dd3]/25 bg-[#038dd3]/6 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Respuestas abiertas</p><p className="mt-2 font-medium">Ocupación · tareas · actividad</p>{includesContext && !isMultimodal && <p className="mt-2 border-t pt-2 text-xs text-[#08638d]">+ edad, educación y categoría convertidas a texto</p>}</div><ArrowRight className="mx-auto size-5 rotate-90 self-center text-[#33b3a9] sm:rotate-0" aria-hidden="true" /><div className="rounded-xl border border-[#8383fd]/25 bg-[#8383fd]/6 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Procesamiento</p><p className="mt-2 font-medium">{representation}</p>{isMultimodal && <p className="mt-2 border-t pt-2 text-xs text-[#5353ae]">Dos ramas se unen antes de clasificar</p>}</div><ArrowRight className="mx-auto size-5 rotate-90 self-center text-[#33b3a9] sm:rotate-0" aria-hidden="true" /><div className="rounded-xl border border-[#33b3a9]/35 bg-[#33b3a9]/8 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Predicción</p><p className="mt-2 font-semibold text-[#08638d]">7351</p><p className="text-xs">Tejedores a mano y en telares</p></div></div><p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><GitBranch className="mt-0.5 size-3.5 shrink-0 text-[#33b3a9]" /> {strategy === "inicial" ? "La edad, la educación y la categoría no entran en esta variante." : isMultimodal ? "Las variables de contexto conservan su tipo y se combinan con la representación del texto." : "Todas las variables se convierten en una sola secuencia textual."}</p></Swap></div>
    </div>
  );
}
