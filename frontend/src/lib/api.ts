// src/lib/api.ts
// Utilidades para hablar con el backend Flask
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
  return `${API_URL}/api/template?format=${encodeURIComponent(format)}`;
}

// GET /download/<kind>/<filename>
export function getDownloadUrl(kind: "valid" | "invalid", filename: string) {
  return `${API_URL}/download/${kind}/${encodeURIComponent(filename)}`;
}

// =====================
// CHATBOT CNO-2015
// =====================

// POST /api/chatbot
export async function sendChatMessage(
  question: string,
  top_k: number = 15
): Promise<ChatApiResponse> {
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
