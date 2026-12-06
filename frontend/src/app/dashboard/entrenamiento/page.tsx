"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  Database,
  GitBranch,
  Sparkles,
} from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { CaseFields, ContextExplorer, PreprocessLab, StrategyFlow } from "./training-interactives";
import { ModelExplorer } from "./training-explorers";
import styles from "./training.module.css";

const steps = [
  { id: "objetivo", label: "01 · Objetivo" },
  { id: "datos", label: "02 · Datos" },
  { id: "preparacion", label: "03 · Preparación" },
  { id: "estrategias", label: "04 · Entradas" },
  { id: "modelos", label: "05 · Entrenamiento" },
  { id: "evaluacion", label: "06 · Resultados" },
  { id: "conclusiones", label: "07 · Aprendizajes" },
] as const;

type Strategy = "inicial" | "concatenado" | "multimodal";
type Metric = "accuracy" | "f1" | "micro" | "weighted";
type CompareMode = "estrategia" | "modelo";
type ModelName = "Regresión logística" | "SVM" | "BETO" | "XLM-RoBERTa" | "BERTIN";
const modelNames: ModelName[] = ["Regresión logística", "SVM", "BETO", "XLM-RoBERTa", "BERTIN"];
const strategyNames: Record<Strategy, string> = { inicial: "Solo texto", concatenado: "Concatenado", multimodal: "Multimodal" };
const dataStages = [
  { label: "Base integrada", value: "438 428", detail: "Se reunieron registros de la ENAHO de 2020 a 2024." },
  { label: "Personas ocupadas", value: "≈316 mil", detail: "Se seleccionaron personas ocupadas con una ocupación codificada." },
  { label: "Datos para entrenar", value: "≈315,5 mil", detail: "Se retiraron registros sin campos esenciales y clases con menos de 10 ejemplos. El total exacto varía ligeramente entre variantes." },
  { label: "Clases finales", value: "357", detail: "Los conjuntos preparados contienen 357 grupos primarios con suficientes ejemplos." },
] as const;

const formatMetric = (value: number) => value.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const strategies: Record<Strategy, { title: string; description: string; fields: string[]; extra: string }> = {
  inicial: {
    title: "Solo respuestas textuales",
    description: "Reunimos ocupación, tareas y actividad económica. Así medimos cuánto se puede predecir solo con el texto.",
    fields: ["Ocupación principal", "Tareas realizadas", "Actividad económica"],
    extra: "Ejemplo: “tejedora de chompa de lana en máquina de tejer”.",
  },
  concatenado: {
    title: "Texto con contexto adicional",
    description: "Añadimos edad, nivel educativo y categoría ocupacional como texto en la misma secuencia que las respuestas abiertas.",
    fields: ["Ocupación", "Tareas", "Actividad", "Edad: 66", "Educación: secundaria completa", "Categoría: empleado"],
    extra: "Los atributos se expresan junto con el texto antes de clasificar.",
  },
  multimodal: {
    title: "Texto y variables estructuradas",
    description: "Procesamos el texto y las variables estructuradas por separado; luego unimos sus representaciones para clasificar.",
    fields: ["Texto de ocupación y tareas", "Edad", "Nivel educativo", "Categoría ocupacional"],
    extra: "En los modelos clásicos se escala la edad y se codifican educación y categoría; los transformers usan una capa de fusión.",
  },
};

const results: { name: ModelName; strategy: string; accuracy: number; f1: number; micro: number; weighted: number }[] = [
  { name: "Regresión logística", strategy: "Inicial", accuracy: 84.54, f1: 53.25, micro: 84.54, weighted: 85.59 },
  { name: "Regresión logística", strategy: "Concatenado", accuracy: 86.34, f1: 54.37, micro: 86.34, weighted: 87.12 },
  { name: "Regresión logística", strategy: "Multimodal", accuracy: 87.01, f1: 56.70, micro: 87.02, weighted: 87.81 },
  { name: "SVM", strategy: "Inicial", accuracy: 90.11, f1: 56.53, micro: 90.11, weighted: 90.08 },
  { name: "SVM", strategy: "Concatenado", accuracy: 90.71, f1: 57.48, micro: 90.71, weighted: 90.64 },
  { name: "SVM", strategy: "Multimodal", accuracy: 90.85, f1: 58.33, micro: 90.85, weighted: 90.83 },
  { name: "BETO", strategy: "Inicial", accuracy: 94.13, f1: 60.87, micro: 94.13, weighted: 93.80 },
  { name: "BETO", strategy: "Multimodal", accuracy: 91.94, f1: 39.65, micro: 91.94, weighted: 90.72 },
  { name: "BETO", strategy: "Concatenado", accuracy: 94.48, f1: 61.75, micro: 94.48, weighted: 94.16 },
  { name: "XLM-RoBERTa", strategy: "Inicial", accuracy: 93.63, f1: 53.91, micro: 93.63, weighted: 93.18 },
  { name: "XLM-RoBERTa", strategy: "Multimodal", accuracy: 91.77, f1: 36.19, micro: 91.77, weighted: 90.29 },
  { name: "XLM-RoBERTa", strategy: "Concatenado", accuracy: 94.16, f1: 55.87, micro: 94.16, weighted: 93.72 },
  { name: "BERTIN", strategy: "Inicial", accuracy: 94.02, f1: 61.57, micro: 94.02, weighted: 93.71 },
  { name: "BERTIN", strategy: "Multimodal", accuracy: 92.87, f1: 42.71, micro: 92.87, weighted: 91.88 },
  { name: "BERTIN", strategy: "Concatenado", accuracy: 94.47, f1: 61.76, micro: 94.47, weighted: 94.17 },
];

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

function Step({ id, number, eyebrow, title, children }: { id: string; number: string; eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 border-t border-border/80 py-12 sm:py-16">
      <Reveal>
        <div className="mb-6 flex items-start gap-4 sm:mb-7">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#33b3a9]/40 bg-[#33b3a9]/10 text-sm font-semibold text-[#08638d]">{number}</span>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#0878aa]">{eyebrow}</p>
            <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
          </div>
        </div>
        {children}
      </Reveal>
    </section>
  );
}

export default function TrainingPage() {
  const { scrollYProgress } = useScroll();
  const readingProgress = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });
  const [activeStep, setActiveStep] = useState<string>("objetivo");
  const [dataStage, setDataStage] = useState(0);
  const [strategy, setStrategy] = useState<Strategy>("inicial");
  const [compareMode, setCompareMode] = useState<CompareMode>("estrategia");
  const [resultStrategy, setResultStrategy] = useState("Concatenado");
  const [model, setModel] = useState<ModelName>("BETO");
  const [metric, setMetric] = useState<Metric>("accuracy");

  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver((entries) => {
      const current = entries.find((entry) => entry.isIntersecting);
      if (current) setActiveStep(current.target.id);
    }, { rootMargin: "-18% 0px -66% 0px" });
    steps.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  const shownResults = results.filter((result) => compareMode === "modelo" ? result.name === model : result.strategy === resultStrategy);
  const best = shownResults.reduce((top, current) => current[metric] > top[metric] ? current : top);
  const selectedStrategy = strategies[strategy];

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-svh bg-background text-foreground">
      <motion.div aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-[#33b3a9]" style={{ scaleX: readingProgress }} />
      <header className="flex min-h-14 items-center gap-3 border-b bg-card px-4 sm:px-7">
        <SidebarTrigger aria-label="Abrir menú" className="md:hidden" />
        <span className="text-sm font-medium">Proceso de entrenamiento</span>
        <span className="ml-auto hidden text-xs text-muted-foreground sm:block">ENAHO · CNO-2015</span>
      </header>

      <main className="mx-auto w-full max-w-[1360px] px-4 pb-20 sm:px-7 xl:px-10">
        <div className="grid gap-8 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
          <aside aria-label="Etapas del proceso" className="hidden lg:block">
            <nav className="sticky top-8 pt-12">
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Recorrido</p>
              <ol className="border-l border-border">
                {steps.map((step) => (
                  <li key={step.id}>
                    <a href={`#${step.id}`} aria-current={activeStep === step.id ? "location" : undefined}
                      className={`-ml-px block border-l-2 py-2.5 pl-4 text-sm transition-colors ${activeStep === step.id ? "border-[#038dd3] font-semibold text-[#08638d]" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
                      {step.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <div className="min-w-0">
            <div className="pt-12 sm:pt-16">
              <Reveal>
                <div className="relative overflow-hidden rounded-2xl border border-[#038dd3]/15 bg-card p-6 sm:p-10">
                  <div className={styles.heroGlow} aria-hidden="true" />
                  <div className="relative max-w-3xl">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#33b3a9]/35 bg-[#33b3a9]/10 px-3 py-1 text-xs font-semibold text-[#08638d]"><Sparkles className="size-3.5" /> Metodología del proyecto</span>
                    <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">Del texto de la ENAHO<br /><span className="text-[#08638d]">al código CNO-2015</span></h1>
                    <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">Un recorrido por los datos, las decisiones de entrenamiento y lo que aprendimos al comparar los modelos.</p>
                    <a href="#objetivo" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[#08638d] hover:underline">Explorar el proceso <ArrowRight className="size-4" /></a>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                  <div className="rounded-xl border bg-card px-2 py-3 sm:px-4"><p className="text-base font-semibold text-[#08638d] sm:text-xl">2020–2024</p><p className="text-[11px] leading-tight text-muted-foreground sm:text-xs">ENAHO utilizada</p></div>
                  <div className="rounded-xl border bg-card px-2 py-3 sm:px-4"><p className="text-base font-semibold text-[#08638d] sm:text-xl">357</p><p className="text-[11px] leading-tight text-muted-foreground sm:text-xs">Grupos primarios</p></div>
                  <div className="rounded-xl border bg-card px-2 py-3 sm:px-4"><p className="text-base font-semibold text-[#08638d] sm:text-xl">5 × 3</p><p className="text-[11px] leading-tight text-muted-foreground sm:text-xs">Modelos × entradas</p></div>
                </div>
              </Reveal>
            </div>

            <nav aria-label="Ir a una etapa" className={`${styles.mobileNav} sticky top-0 z-20 -mx-4 mt-8 flex gap-2 overflow-x-auto border-y bg-background/95 px-4 py-3 backdrop-blur lg:hidden`}>
              {steps.map((step) => <a key={step.id} href={`#${step.id}`} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${activeStep === step.id ? "border-[#038dd3] bg-[#038dd3]/10 text-[#08638d]" : "bg-card text-muted-foreground"}`}>{step.label}</a>)}
            </nav>

            <Step id="objetivo" number="01" eyebrow="Punto de partida" title="La tarea: convertir texto libre en un código CNO">
              <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">En la ENAHO, las personas describen su ocupación libremente. El proyecto buscó asignar cada respuesta al grupo primario de cuatro dígitos de la CNO-2015, incluso cuando dos personas describen el mismo trabajo de manera distinta.</p>
              <div className="mt-8 grid items-center gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-[1fr_auto_1fr] sm:p-7">
                <div><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Respuesta abierta</p><p className="text-lg font-medium">“Profesor universitario de economía”</p></div>
                <ArrowRight className="size-5 rotate-90 text-[#33b3a9] sm:rotate-0" aria-hidden="true" />
                <div className="rounded-xl bg-[#038dd3]/7 p-4"><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Grupo primario CNO-2015</p><p className="text-3xl font-semibold text-[#08638d]">2311</p><p className="mt-1 text-sm">Profesores de universidades</p></div>
              </div>
              <ContextExplorer />
              <details className="group mt-4 rounded-xl border bg-card px-5 py-4 text-sm"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">Antecedente regional: INE Chile (2022)<span className="text-[#08638d] group-open:rotate-180">⌄</span></summary><p className="mt-3 leading-relaxed text-muted-foreground">Un proyecto de codificación automática de ocupaciones en Chile obtuvo 89,89 % de accuracy a un dígito y 85,26 % a dos dígitos con embeddings y GRU. Sirvió como antecedente, aunque sus cifras no se comparan directamente con este estudio: cambian el país, los datos y el nivel de detalle del código.</p></details>
            </Step>

            <Step id="datos" number="02" eyebrow="Materia prima" title="De las encuestas a los ejemplos de entrenamiento">
              <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">Reunimos los registros de 2020 a 2024 y seleccionamos ocupaciones con un código conocido. Explora cómo se acotó el conjunto de datos.</p>
              <div className="mt-6 grid gap-2 sm:grid-cols-4" role="group" aria-label="Etapas de selección de datos">
                {dataStages.map((stage, index) => <button key={stage.label} type="button" onClick={() => setDataStage(index)} aria-pressed={dataStage === index} className={`rounded-xl border bg-card p-4 text-left transition-colors ${dataStage === index ? "border-[#038dd3] bg-[#038dd3]/5" : "hover:border-[#038dd3]/40"}`}><span className="text-xs text-muted-foreground">0{index + 1} · {stage.label}</span><strong className="mt-2 block text-2xl text-[#08638d]">{stage.value}</strong></button>)}
              </div>
              <div aria-live="polite"><AnimatePresence mode="wait" initial={false}><motion.div key={dataStage} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} className="mt-3 flex items-start gap-3 rounded-xl border border-[#33b3a9]/30 bg-[#33b3a9]/8 px-4 py-3 text-sm"><Database className="mt-0.5 size-4 shrink-0 text-[#08638d]" /><p>{dataStages[dataStage].detail}</p></motion.div></AnimatePresence></div>
              <CaseFields />
            </Step>

            <Step id="preparacion" number="03" eyebrow="Antes del ajuste" title="Limpiar sin perder el sentido de la ocupación">
              <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">Normalizamos el texto, tratamos faltantes y retiramos clases con menos de 10 registros. Así dimos entradas comparables a los modelos y reservamos ejemplos para evaluarlos.</p>
              <PreprocessLab />
              <div className="mt-4 rounded-xl border bg-card p-5"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 font-semibold"><GitBranch className="size-5 text-[#038dd3]" /> División estratificada</div><span className="text-xs text-muted-foreground">Semilla 2025</span></div><div className="mt-4 flex h-9 overflow-hidden rounded-lg text-xs font-semibold text-white"><div className={`${styles.splitTrain} flex items-center justify-center bg-[#08638d]`}>70 %</div><div className={`${styles.splitValidate} flex items-center justify-center bg-[#33b3a9]`}>15 %</div><div className={`${styles.splitTest} flex items-center justify-center bg-[#8383fd]`}>15 %</div></div><div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs text-muted-foreground"><span>Entrenamiento</span><span>Validación</span><span>Prueba</span></div></div>
            </Step>

            <Step id="estrategias" number="04" eyebrow="Diseño experimental" title="Tres formas de construir la entrada">
              <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">Probamos si las variables de contexto mejoraban la clasificación y cómo convenía incorporarlas. Selecciona una forma de entrada para ver su recorrido.</p>
              <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Estrategia de entrada">
                {(["inicial", "concatenado", "multimodal"] as Strategy[]).map((item) => <button key={item} type="button" onClick={() => setStrategy(item)} aria-pressed={strategy === item} className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${strategy === item ? "border-[#038dd3] bg-[#038dd3] text-white" : "bg-card hover:border-[#038dd3]/50"}`}>{strategyNames[item]}</button>)}
              </div>
              <div className="mt-4" aria-live="polite"><AnimatePresence mode="wait" initial={false}><motion.div key={strategy} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}><h3 className="text-lg font-semibold">{selectedStrategy.title}</h3><p className="mt-1 text-sm text-muted-foreground">{selectedStrategy.description}</p></motion.div></AnimatePresence></div>
              <StrategyFlow strategy={strategy} />
            </Step>

            <Step id="modelos" number="05" eyebrow="Candidatos" title="Dos familias, cinco modelos">
              <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">Entrenamos cinco candidatos con las tres formas de entrada y los comparamos en datos reservados.</p>
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border bg-card p-6"><div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-xl bg-[#038dd3]/10 text-[#08638d]"><BarChart3 className="size-5" /></div><div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Aprendizaje clásico</p><h3 className="text-lg font-semibold">TF-IDF + clasificador</h3></div></div><p className="mt-5 text-sm text-muted-foreground">Regresión logística y SVM aprenden de los vectores TF-IDF. En la variante multimodal, la edad se escala y las categorías se codifican por separado.</p></div>
                <div className="rounded-2xl border bg-card p-6"><div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-xl bg-[#8383fd]/10 text-[#6363d6]"><BrainCircuit className="size-5" /></div><div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Aprendizaje profundo</p><h3 className="text-lg font-semibold">Transformers preentrenados</h3></div></div><p className="mt-5 text-sm text-muted-foreground">BETO, BERTIN y XLM-RoBERTa se ajustan a la tarea a partir de modelos preentrenados. La variante multimodal fusiona texto y variables estructuradas.</p></div>
              </div>
              <ModelExplorer />
              <details className="group mt-4 rounded-xl border bg-card px-5 py-4 text-sm"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">Cómo un transformer llega al código CNO<span className="text-[#08638d] group-open:rotate-180">⌄</span></summary><div className="mt-4 grid items-center gap-2 text-xs sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]"><span className="rounded-lg border bg-background p-3">Texto tokenizado</span><ArrowRight className="mx-auto size-4 rotate-90 text-[#33b3a9] sm:rotate-0" aria-hidden="true" /><span className="rounded-lg border bg-background p-3">Atención entre tokens</span><ArrowRight className="mx-auto size-4 rotate-90 text-[#33b3a9] sm:rotate-0" aria-hidden="true" /><span className="rounded-lg border bg-background p-3">Representación contextual</span><ArrowRight className="mx-auto size-4 rotate-90 text-[#33b3a9] sm:rotate-0" aria-hidden="true" /><span className="rounded-lg border border-[#33b3a9]/40 bg-[#33b3a9]/10 p-3 font-semibold">Probabilidades de código</span></div><p className="mt-3 text-xs leading-relaxed text-muted-foreground">BETO parte de BERT; XLM-RoBERTa y BERTIN, de RoBERTa. El preentrenamiento les dio representaciones del lenguaje y el ajuste del proyecto las adaptó a los grupos CNO.</p></details>
              <details className="group mt-4 rounded-xl border bg-card px-5 py-4 text-sm"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">Ver configuración de entrenamiento<span className="text-[#08638d] group-open:rotate-180">⌄</span></summary><p className="mt-4 leading-relaxed text-muted-foreground">En los notebooks de los modelos de lenguaje se configuraron 3 épocas, lotes de 16, tasa de aprendizaje de 2 × 10⁻⁵ y parada temprana con paciencia de 3 evaluaciones.</p></details>
            </Step>

            <Step id="evaluacion" number="06" eyebrow="Evaluación" title="Compara estrategias y modelos">
              <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">Puedes ver qué modelo rindió mejor con una entrada o cómo cambió un modelo entre las tres entradas. Las cifras son de los experimentos del proyecto, no una medición en tiempo real de esta aplicación.</p>
              <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Tipo de comparación">
                <button type="button" onClick={() => setCompareMode("estrategia")} aria-pressed={compareMode === "estrategia"} className={`rounded-full border px-4 py-2 text-sm font-medium ${compareMode === "estrategia" ? "border-[#038dd3] bg-[#038dd3] text-white" : "bg-card hover:border-[#038dd3]/40"}`}>Modelos por entrada</button>
                <button type="button" onClick={() => setCompareMode("modelo")} aria-pressed={compareMode === "modelo"} className={`rounded-full border px-4 py-2 text-sm font-medium ${compareMode === "modelo" ? "border-[#038dd3] bg-[#038dd3] text-white" : "bg-card hover:border-[#038dd3]/40"}`}>Entradas por modelo</button>
              </div>
              {compareMode === "estrategia" ? (
                <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Entrada para comparar">{(["Inicial", "Concatenado", "Multimodal"] as const).map((item) => <button key={item} type="button" onClick={() => setResultStrategy(item)} aria-pressed={resultStrategy === item} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${resultStrategy === item ? "border-[#33b3a9] bg-[#33b3a9]/15 text-[#164e4b]" : "bg-card text-muted-foreground"}`}>{item}</button>)}</div>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Modelo para comparar">{modelNames.map((item) => <button key={item} type="button" onClick={() => setModel(item)} aria-pressed={model === item} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${model === item ? "border-[#33b3a9] bg-[#33b3a9]/15 text-[#164e4b]" : "bg-card text-muted-foreground"}`}>{item}</button>)}</div>
              )}
              <div className="mt-4 rounded-2xl border bg-card p-5 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{compareMode === "estrategia" ? resultStrategy : model} · mejor resultado de la vista</p><h3 className="mt-1 text-xl font-semibold">{compareMode === "estrategia" ? best.name : best.strategy}</h3></div>
                  <div className="flex flex-wrap rounded-lg border bg-background p-1" role="group" aria-label="Métrica">
                    {(["accuracy", "f1", "micro", "weighted"] as Metric[]).map((item) => <button key={item} type="button" onClick={() => setMetric(item)} aria-pressed={metric === item} className={`rounded-md px-3 py-1.5 text-xs font-medium ${metric === item ? "bg-[#33b3a9]/20 text-[#164e4b]" : "text-muted-foreground"}`}>{item === "accuracy" ? "Accuracy" : item === "f1" ? "F1 macro" : item === "micro" ? "F1 micro" : "F1 ponderado"}</button>)}
                  </div>
                </div>
                <div className="mt-6 space-y-4" aria-live="polite">{shownResults.map((result) => <div key={`${result.name}-${result.strategy}`}><div className="mb-1.5 flex justify-between gap-3 text-sm"><span className={result === best ? "font-semibold" : "text-muted-foreground"}>{compareMode === "estrategia" ? result.name : result.strategy}</span><span className="font-semibold tabular-nums">{formatMetric(result[metric])} %</span></div><div className="h-3 overflow-hidden rounded-full bg-muted" aria-hidden="true"><motion.div key={`${compareMode}-${resultStrategy}-${model}-${metric}-${result.name}-${result.strategy}`} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.55, ease: "easeOut" }} className={`h-full origin-left rounded-full ${result === best ? "bg-[#038dd3]" : "bg-[#33b3a9]"}`} style={{ width: `${result[metric]}%` }} /></div></div>)}</div>
                <p className="mt-6 text-xs leading-relaxed text-muted-foreground">{metric === "accuracy" ? "Accuracy: proporción de códigos acertados." : metric === "f1" ? "F1 macro: da el mismo peso a cada clase, incluidas las menos frecuentes." : metric === "micro" ? "F1 micro: reúne las decisiones de todas las clases; aquí queda casi igual que accuracy." : "F1 ponderado: considera cuántos registros tiene cada clase."}</p>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Los conjuntos finales pueden variar ligeramente entre variantes tras el filtrado; compara las cifras como resultados de cada experimento.</p>
            </Step>

            <Step id="conclusiones" number="07" eyebrow="Lo que aprendimos" title="Qué muestran los resultados para usar el clasificador">
              <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl border bg-card p-5"><CheckCircle2 className="size-5 text-[#33b3a9]" /><p className="mt-3 text-2xl font-semibold text-[#08638d]">90,85 %</p><p className="mt-1 text-sm text-muted-foreground">SVM multimodal: mejor accuracy entre los clásicos.</p></div><div className="rounded-xl border bg-card p-5"><CheckCircle2 className="size-5 text-[#33b3a9]" /><p className="mt-3 text-2xl font-semibold text-[#08638d]">94,48 %</p><p className="mt-1 text-sm text-muted-foreground">BETO concatenado: mayor accuracy del estudio.</p></div><div className="rounded-xl border bg-card p-5"><CheckCircle2 className="size-5 text-[#33b3a9]" /><p className="mt-3 text-2xl font-semibold text-[#08638d]">61,76 %</p><p className="mt-1 text-sm text-muted-foreground">BERTIN concatenado: mayor F1 macro.</p></div></div>
              <div className="mt-5 rounded-xl border border-[#8383fd]/30 bg-[#8383fd]/8 p-5"><h3 className="font-semibold">La confianza también importa</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Las clases poco frecuentes y las respuestas breves o ambiguas siguen siendo difíciles. Por eso las predicciones inciertas deben poder revisarse antes de usarse como códigos definitivos.</p></div>
              <div className="mt-7 flex flex-wrap items-center gap-4"><Link href="/dashboard" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#08638d] px-5 py-2 text-sm font-semibold text-white hover:bg-[#075373]">Ir al clasificador <ArrowRight className="size-4" /></Link><span className="text-xs text-muted-foreground">Cifras de la evaluación del proyecto ENAHO 2020–2024.</span></div>
            </Step>
          </div>
        </div>
      </main>
    </div>
    </MotionConfig>
  );
}
