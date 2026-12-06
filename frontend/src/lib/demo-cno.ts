import { demoAsset } from "./demo-config";

export type CnoEntry = {
  code: string;
  title: string;
  description: string;
  tasks: string;
  examples: string;
  groupCode: string;
  groupTitle: string;
};

export type DemoPrediction = {
  prediccion: string;
  confianza: number;
  es_confiable: boolean;
  demo: true;
};

let cnoPromise: Promise<CnoEntry[]> | null = null;

export function loadDemoCno(): Promise<CnoEntry[]> {
  if (!cnoPromise) {
    cnoPromise = fetch(demoAsset("/demo/cno.json"))
      .then((response) => {
        if (!response.ok) throw new Error("No se pudo cargar la base CNO de la demo.");
        return response.json() as Promise<CnoEntry[]>;
      })
      .catch((error) => {
        cnoPromise = null;
        throw error;
      });
  }
  return cnoPromise;
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const stopwords = new Set([
  "a", "al", "con", "de", "del", "el", "en", "es", "la", "las", "lo", "los",
  "para", "por", "que", "se", "su", "sus", "un", "una", "unas", "unos", "y",
  "hace", "ocupacion", "ocupaciones", "codigo", "cno", "trabajo", "trabaja",
]);

function tokens(value: string): string[] {
  return [...new Set(normalize(value).split(" ").filter((word) => word.length > 2 && !stopwords.has(word)))];
}

function scoreEntry(entry: CnoEntry, query: string, words: string[]): number {
  const title = normalize(entry.title);
  const examples = normalize(entry.examples);
  const description = normalize(entry.description);
  const tasks = normalize(entry.tasks);
  let score = 0;
  for (const word of words) {
    if (title.includes(word)) score += 8;
    if (examples.includes(word)) score += 5;
    if (description.includes(word)) score += 2;
    if (tasks.includes(word)) score += 1;
  }
  if (query.length > 4 && title.includes(query)) score += 20;
  if (query.length > 4 && examples.includes(query)) score += 12;
  return score;
}

export function searchDemoCno(entries: CnoEntry[], text: string, limit = 3) {
  const code = text.match(/\b\d{3,4}\b/)?.[0];
  const exact = code ? entries.find((entry) => entry.code === code) : undefined;
  if (exact) return [{ entry: exact, score: 100 }];

  const query = normalize(text);
  const words = tokens(text);
  if (!words.length) return [];
  return entries
    .map((entry) => ({ entry, score: scoreEntry(entry, query, words) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.code.localeCompare(b.entry.code))
    .slice(0, limit);
}

export async function predictDemo(text: string): Promise<DemoPrediction> {
  const entries = await loadDemoCno();
  const match = searchDemoCno(entries, text, 1)[0];
  if (!match) {
    throw new Error("No se encontró una coincidencia CNO para esta descripción en la demo.");
  }

  // Indicador de coincidencia ilustrativo; no representa la confianza del modelo.
  const score = Math.min(0.94, 0.58 + (match.score / (match.score + 25)) * 0.36);
  return {
    prediccion: match.entry.code,
    confianza: Number(score.toFixed(3)),
    es_confiable: score >= 0.7,
    demo: true,
  };
}

export async function getDemoDescription(code: string): Promise<string | null> {
  const entries = await loadDemoCno();
  return entries.find((entry) => entry.code === code)?.title ?? null;
}

function describe(entry: CnoEntry): string {
  const detail = entry.description || entry.tasks || entry.examples;
  return `**${entry.code} · ${entry.title}**\n\n${detail ? detail.slice(0, 850) : "Sin descripción ampliada en la base CNO de esta demo."}`;
}

export async function answerDemoQuestion(question: string): Promise<string> {
  const entries = await loadDemoCno();
  const codes = [...new Set(question.match(/\b\d{3,4}\b/g) ?? [])];
  const found = codes.map((code) => entries.find((entry) => entry.code === code)).filter((entry): entry is CnoEntry => Boolean(entry));
  const notice = "*Respuesta de demostración basada en la base CNO; no utiliza Gemini.*";

  if (found.length >= 2) {
    return `${notice}\n\n${found.slice(0, 2).map(describe).join("\n\n---\n\n")}`;
  }
  if (found.length === 1) return `${notice}\n\n${describe(found[0])}`;

  const group = question.match(/(?:grupo|grupo ocupacional)\s*(?:n[uú]mero\s*)?([0-9])/i)?.[1];
  if (group) {
    const members = entries.filter((entry) => entry.groupCode === group).slice(0, 10);
    if (members.length) {
      return `${notice}\n\n**Grupo ${group}: ${members[0].groupTitle}**\n\n${members.map((entry) => `- ${entry.code}: ${entry.title}`).join("\n")}\n\nSe muestran hasta 10 ocupaciones de este grupo.`;
    }
  }

  const matches = searchDemoCno(entries, question, 3);
  if (!matches.length) {
    return `${notice}\n\nNo encontré una coincidencia clara. Prueba con un código CNO de cuatro dígitos o describe una ocupación concreta.`;
  }
  return `${notice}\n\nEncontré estas ocupaciones relacionadas:\n\n${matches.map(({ entry }) => `- **${entry.code} · ${entry.title}**`).join("\n")}\n\n${matches[0].entry.description.slice(0, 500)}`;
}
