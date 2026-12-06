export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEMO_BASE_PATH = DEMO_MODE
  ? "/Proyecto-de-Clasificaci-n-Automatica-de-Preguntas-Abiertas-ENAHO"
  : "";

export function demoAsset(path: string) {
  return `${DEMO_BASE_PATH}${path}`;
}
