"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";

const modelDetails = [
  { name: "Logit", family: "Aprendizaje clásico", base: "TF-IDF", language: "Texto preparado", detail: "Estima probabilidades para los códigos a partir de los pesos del texto. Sirvió como referencia para comparar las tres entradas.", more: "Se ajustó con los ejemplos etiquetados del proyecto; no utiliza un modelo de lenguaje preentrenado." },
  { name: "SVM", family: "Aprendizaje clásico", base: "TF-IDF", language: "Texto preparado", detail: "Busca fronteras que separen ocupaciones en el espacio de características. Fue el clásico con mejor accuracy.", more: "El entrenamiento favorece una separación amplia entre clases y usa pesos de clase para atender el desequilibrio." },
  { name: "BETO", family: "Transformer", base: "BERT", language: "Español", detail: "Modelo preentrenado para español y ajustado a los grupos CNO. Con entrada concatenada logró la mayor accuracy del estudio.", more: "Su preentrenamiento en español utilizó Wikipedia y otros textos; el proyecto añadió una capa de clasificación para CNO." },
  { name: "XLM-RoBERTa", family: "Transformer", base: "RoBERTa", language: "Multilingüe", detail: "Modelo preentrenado con textos de muchas lenguas. Contrasta una representación multilingüe con las opciones en español.", more: "El PPT lo describe como multilingüe de 100 idiomas, entrenado con CC100 y Wikipedia multilingüe." },
  { name: "BERTIN", family: "Transformer", base: "RoBERTa", language: "Español", detail: "Modelo preentrenado para español. Su variante concatenada alcanzó el mejor F1 macro del estudio.", more: "El PPT destaca su preentrenamiento con C4 en español y Wikipedia antes del ajuste para ocupaciones." },
] as const;

export function ModelExplorer() {
  const [active, setActive] = useState<(typeof modelDetails)[number]["name"]>("SVM");
  const reduceMotion = useReducedMotion();
  const selected = modelDetails.find((item) => item.name === active) ?? modelDetails[0];

  return (
    <div className="mt-5 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-semibold">Conoce cada candidato</h3><span className="text-xs text-muted-foreground">Selecciona un modelo</span></div>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Modelos entrenados">
        {modelDetails.map((item) => <motion.button key={item.name} type="button" onClick={() => setActive(item.name)} aria-pressed={active === item.name} whileTap={reduceMotion ? undefined : { scale: 0.97 }} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${active === item.name ? "border-[#038dd3] bg-[#038dd3] text-white" : "hover:border-[#038dd3]/40"}`}>{item.name}</motion.button>)}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={active} initial={reduceMotion ? false : { opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -7 }} transition={{ duration: reduceMotion ? 0 : 0.23, ease: "easeOut" }} className="mt-4 grid gap-3 rounded-xl bg-muted/40 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-5" aria-live="polite">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-[#0878aa]">{selected.family}</p><h4 className="mt-1 text-lg font-semibold">{selected.name}</h4><p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{selected.detail}</p><details className="mt-3 text-xs"><summary className="cursor-pointer font-semibold text-[#08638d]">Cómo se preparó este enfoque</summary><p className="mt-2 leading-relaxed text-muted-foreground">{selected.more}</p></details></div>
          <div className="flex flex-wrap content-start gap-2 text-xs sm:max-w-36 sm:flex-col"><span className="rounded-lg border bg-card px-2.5 py-1.5">Base: {selected.base}</span><span className="rounded-lg border bg-card px-2.5 py-1.5">{selected.language}</span></div>
        </motion.div>
      </AnimatePresence>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><ArrowRight className="size-3.5 text-[#33b3a9]" /> La etapa 06 compara sus resultados.</p>
    </div>
  );
}
