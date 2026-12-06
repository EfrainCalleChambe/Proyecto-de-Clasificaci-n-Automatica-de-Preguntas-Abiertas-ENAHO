// Adaptador compartido: Flask en la aplicación real, navegador en GitHub Pages.
import { DEMO_MODE } from "./demo-config";
import { answerDemoQuestion, getDemoDescription, predictDemo, type DemoPrediction } from "./demo-cno";
import { createDemoManualExcel, getDemoDownloadUrl, getDemoTemplateUrl, processDemoFile, uploadDemoFile } from "./demo-files";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

// =====================
// Tipos
// =====================

export type BackendModel = {
  name: string;
  type: "multimodal" | "concatenation" | string;
  required_columns: string[];
  num_classes: number;
};

export type SummaryData = {
  by_year: Record<string, number>;
  by_sex: Record<string, number>;
  by_education: Record<string, number>;
  by_category: Record<string, number>;
};

export type ProcessResult = {
  success: boolean;
  error?: string;
  model_name: string;
  model_type: string;
  valid_rows: number;
  invalid_rows: number;
  valid_file: string | null;
  invalid_file: string | null;
  high_file: string | null;
  low_file: string | null;
  valid_preview: any[];
  invalid_preview: any[];
  summary: SummaryData;
};

export type HealthResponse = {
  status: string;
  models_loaded: number;
  models: string[];
  chatbot_ready: boolean;
  gemini_configured: boolean;
  chatbot_error: string | null;
};

export type ChatApiResponse = {
  success: boolean;
  answer?: string;
  error?: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

// =====================
// Helpers internos
// =====================

async function safeJson(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    // No es JSON válido
    return { raw: text };
  }
}

// =====================
// ENDPOINTS DEL BACKEND
// =====================

// GET /api/health
export async function getHealth(): Promise<HealthResponse> {
  if (DEMO_MODE) {
    return { status: "demo", models_loaded: 0, models: [], chatbot_ready: true, gemini_configured: false, chatbot_error: null };
  }
  const res = await fetch(`${API_URL}/api/health`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("No se pudo obtener el estado del backend.");
  }
  const data = await res.json();
  return data as HealthResponse;
}

// GET /api/models
export async function getModels(): Promise<{
  success: boolean;
  models: BackendModel[];
}> {
  if (DEMO_MODE) {
    return { success: true, models: ["BERTIN", "BETO", "BETO-C"].map((name) => ({ name, type: "demo", required_columns: ["txt505", "p208a", "p301a", "p507"], num_classes: 473 })) };
  }
  const res = await fetch(`${API_URL}/api/models`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Error en /api/models");
  }
  const data = await res.json();
  return {
    success: data.success,
    models: (data.models ?? []) as BackendModel[],
  };
}

// POST /api/upload
export async function uploadFile(modelName: string, file: File): Promise<any> {
  if (DEMO_MODE) return uploadDemoFile(modelName, file);
  const formData = new FormData();
  formData.append("model", modelName);
  formData.append("file", file);

  const res = await fetch(`${API_URL}/api/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const detail = await safeJson(res);
    const errorDetail =
      typeof detail?.error === "string" ? detail.error : JSON.stringify(detail);
    throw new Error(`Error en /api/upload: ${errorDetail}`);
  }

  return res.json();
}

// POST /api/process
export async function processFile(
  fileId: string,
  threshold: number
): Promise<ProcessResult> {
  if (DEMO_MODE) return processDemoFile(fileId, threshold);
  const res = await fetch(`${API_URL}/api/process`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ file_id: fileId, threshold }),
  });

  if (!res.ok) {
    const detail = await safeJson(res);
    const errorDetail =
      typeof detail?.error === "string" ? detail.error : JSON.stringify(detail);
    throw new Error(`Error en /api/process: ${errorDetail}`);
  }

  const data = await res.json();
  return data as ProcessResult;
}

// GET /api/template?format=...
export function getTemplateUrl(format: "csv" | "xlsx" | "parquet" | "dta") {
  if (DEMO_MODE) return getDemoTemplateUrl(format);
  return `${API_URL}/api/template?format=${encodeURIComponent(format)}`;
}

// GET /download/<kind>/<filename>
export function getDownloadUrl(kind: "valid" | "invalid", filename: string) {
  if (DEMO_MODE) return getDemoDownloadUrl(filename);
  return `${API_URL}/download/${kind}/${encodeURIComponent(filename)}`;
}

export async function predictSingle(modelName: string, features: Record<string, string>): Promise<{ success: boolean; result?: DemoPrediction | { prediccion: string; confianza: number; es_confiable: boolean }; error?: string }> {
  if (DEMO_MODE) {
    try {
      return { success: true, result: await predictDemo(features.txt505) };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Sin coincidencia CNO" };
    }
  }
  try {
    const response = await fetch(`${API_URL}/api/predict_single`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: modelName, features }),
    });
    return await response.json();
  } catch {
    return { success: false, error: "Error de conexión con el servidor" };
  }
}

export async function getOccupationDescription(code: string): Promise<string | null> {
  if (DEMO_MODE) return getDemoDescription(code);
  try {
    const response = await fetch(`${API_URL}/api/get_occupation_description`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codigo: code }),
    });
    const data = await response.json();
    return data.success ? data.descripcion : null;
  } catch {
    return null;
  }
}

export async function downloadSingle(input: Record<string, string>, result: DemoPrediction): Promise<Blob> {
  if (DEMO_MODE) return createDemoManualExcel(input, result);
  const response = await fetch(`${API_URL}/api/download_single`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input_data: input, result_data: result }),
  });
  if (!response.ok) throw new Error("Error generando archivo");
  return response.blob();
}

// =====================
// CHATBOT CNO-2015
// =====================

// POST /api/chatbot
export async function sendChatMessage(
  question: string,
  top_k: number = 15
): Promise<ChatApiResponse> {
  if (DEMO_MODE) return { success: true, answer: await answerDemoQuestion(question) };
  const res = await fetch(`${API_URL}/api/chatbot`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, top_k }),
  });

  if (!res.ok) {
    const detail = await safeJson(res);
    const errorDetail =
      typeof detail?.error === "string" ? detail.error : JSON.stringify(detail);
    throw new Error(`Error en /api/chatbot: ${errorDetail}`);
  }

  const data = await res.json();
  return data as ChatApiResponse;
}
