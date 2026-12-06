import type { ProcessResult, SummaryData } from "./api";
import { demoAsset } from "./demo-config";
import { predictDemo, type DemoPrediction } from "./demo-cno";
import { loadDemoExcel } from "./demo-excel";

type DemoRow = Record<string, string | number | boolean | null>;
type DemoFile = { filename: string; extension: string; rows: DemoRow[] };

const files = new Map<string, DemoFile>();
const downloads = new Map<string, string>();
const exampleFiles = new WeakSet<File>();
const requiredColumns = ["txt505", "p208a", "p301a", "p507"];
const MAX_ROWS = 10_000;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function markDemoExample(file: File) {
  exampleFiles.add(file);
}

function parseCsv(content: string): DemoRow[] {
  const text = content.replace(/^\uFEFF/, "");
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const table: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      row.push(value);
      value = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(value);
      if (row.some((cell) => cell.trim())) table.push(row);
      row = [];
      value = "";
    } else {
      value += char;
    }
  }
  row.push(value);
  if (row.some((cell) => cell.trim())) table.push(row);
  if (!table.length) throw new Error("El archivo CSV está vacío.");
  const headers = table[0].map((cell) => cell.trim());
  if (headers.some((cell) => !cell)) throw new Error("El CSV tiene una columna sin nombre.");
  return table.slice(1).map((cells) => Object.fromEntries(headers.map((header, index) => [header, cells[index]?.trim() ?? ""])));
}

async function readXlsx(file: File): Promise<DemoRow[]> {
  const ExcelJS = await loadDemoExcel();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(new Uint8Array(await file.arrayBuffer()));
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("El archivo Excel no contiene hojas.");
  const headers = Array.from({ length: sheet.columnCount }, (_, index) => sheet.getRow(1).getCell(index + 1).text.trim());
  if (headers.some((header) => !header)) throw new Error("La primera fila de Excel debe contener todos los nombres de columna.");
  const rows: DemoRow[] = [];
  for (let index = 2; index <= sheet.rowCount; index++) {
    const row = sheet.getRow(index);
    const values = headers.map((_, column) => row.getCell(column + 1).text.trim());
    if (values.some(Boolean)) rows.push(Object.fromEntries(headers.map((header, column) => [header, values[column]])));
  }
  return rows;
}

function validateRows(rows: DemoRow[]) {
  if (!rows.length) throw new Error("El archivo no contiene registros.");
  if (rows.length > MAX_ROWS) throw new Error(`La demo admite hasta ${MAX_ROWS.toLocaleString("es-PE")} registros por archivo.`);
  const missing = requiredColumns.filter((column) => !(column in rows[0]));
  if (missing.length) throw new Error(`Faltan columnas: ${missing.join(", ")}. Descarga el ejemplo de carga.`);
}

export async function uploadDemoFile(modelName: string, file: File) {
  if (!modelName) throw new Error("Selecciona un modelo.");
  if (file.size > MAX_FILE_BYTES) throw new Error("La demo admite archivos de hasta 10 MB.");
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  let rows: DemoRow[];
  if (extension === "csv") {
    rows = parseCsv(await file.text());
  } else if (extension === "xlsx") {
    rows = await readXlsx(file);
  } else if ((extension === "parquet" || extension === "dta") && exampleFiles.has(file)) {
    const response = await fetch(demoAsset("/demo/ejemplo-enaho.json"));
    if (!response.ok) throw new Error("No se pudo abrir el ejemplo de la demo.");
    rows = await response.json() as DemoRow[];
  } else if (extension === "parquet" || extension === "dta") {
    throw new Error("En la demo, Parquet y Stata solo están disponibles mediante los ejemplos precargados.");
  } else {
    throw new Error("La demo admite archivos propios CSV y Excel (.xlsx).");
  }
  validateRows(rows);
  const fileId = crypto.randomUUID();
  files.set(fileId, { filename: file.name, extension, rows });
  return {
    success: true,
    file_id: fileId,
    filename: file.name,
    rows: rows.length,
    columns: Object.keys(rows[0]),
    preview: rows.slice(0, 20),
  };
}

function addCount(target: Record<string, number>, value: unknown) {
  const key = String(value ?? "").trim();
  if (key) target[key] = (target[key] ?? 0) + 1;
}

function createSummary(rows: DemoRow[]): SummaryData {
  const summary: SummaryData = { by_year: {}, by_sex: {}, by_education: {}, by_category: {} };
  rows.forEach((row) => {
    addCount(summary.by_year, row["año"]);
    addCount(summary.by_sex, row.p207_label ?? row.p207);
    addCount(summary.by_education, row.p301a_label ?? row.p301a);
    addCount(summary.by_category, row.prediccion);
  });
  return summary;
}

function csvBlob(rows: DemoRow[]): Blob {
  const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const escape = (value: unknown) => {
    const raw = String(value ?? "");
    const text = /^[\s]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
    return /[",\r\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = [headers.map(escape).join(","), ...rows.map((row) => headers.map((header) => escape(row[header])).join(","))];
  return new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
}

async function xlsxBlob(rows: DemoRow[]): Promise<Blob> {
  const ExcelJS = await loadDemoExcel();
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Resultados demo");
  const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  sheet.addRow(headers);
  rows.forEach((row) => sheet.addRow(headers.map((header) => row[header])));
  sheet.getRow(1).font = { bold: true };
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

async function registerDownload(name: string, rows: DemoRow[], excel: boolean): Promise<string | null> {
  if (!rows.length) return null;
  const blob = excel ? await xlsxBlob(rows) : csvBlob(rows);
  const old = downloads.get(name);
  if (old) URL.revokeObjectURL(old);
  downloads.set(name, URL.createObjectURL(blob));
  return name;
}

export async function processDemoFile(fileId: string, threshold: number): Promise<ProcessResult> {
  const source = files.get(fileId);
  if (!source) throw new Error("El archivo de la demo ya no está disponible. Vuelve a cargarlo.");
  const valid: DemoRow[] = [];
  const invalid: DemoRow[] = [];
  for (const row of source.rows) {
    const text = String(row.txt505 ?? row.texto_final ?? "").trim();
    const age = Number(row.p208a);
    if (!text || !Number.isFinite(age) || age < 14 || !row.p301a || !row.p507) {
      invalid.push({ ...row, motivo_error: "Descripción, edad (mínimo 14), educación o categoría inválidas" });
      continue;
    }
    try {
      const prediction = await predictDemo(text);
      valid.push({ ...row, prediccion: prediction.prediccion, confianza: prediction.confianza, es_confiable: prediction.confianza >= threshold, origen: "SIMULACIÓN DEMO" });
    } catch (error) {
      invalid.push({ ...row, motivo_error: error instanceof Error ? error.message : "Sin coincidencia CNO" });
    }
  }

  const high = valid.filter((row) => Number(row.confianza) >= threshold);
  const low = valid.filter((row) => Number(row.confianza) < threshold);
  const excel = source.extension === "xlsx";
  const ext = excel ? "xlsx" : "csv";
  const suffix = fileId.slice(0, 8);
  const [validFile, invalidFile, highFile, lowFile] = await Promise.all([
    registerDownload(`demo_clasificados_${suffix}.${ext}`, valid, excel),
    registerDownload(`demo_revision_${suffix}.${ext}`, invalid, excel),
    registerDownload(`demo_alta_confianza_${suffix}.${ext}`, high, excel),
    registerDownload(`demo_baja_confianza_${suffix}.${ext}`, [...low, ...invalid], excel),
  ]);
  return {
    success: true,
    model_name: "Simulación CNO",
    model_type: "demo",
    valid_rows: valid.length,
    invalid_rows: invalid.length,
    valid_file: validFile,
    invalid_file: invalidFile,
    high_file: highFile,
    low_file: lowFile,
    valid_preview: valid.slice(0, 20),
    invalid_preview: invalid.slice(0, 20),
    summary: createSummary(valid),
  };
}

export function getDemoDownloadUrl(filename: string): string {
  return downloads.get(filename) ?? "#";
}

export function getDemoTemplateUrl(format: string): string {
  const extension = format === "parquet" || format === "dta" ? format : format === "xlsx" ? "xlsx" : "csv";
  return demoAsset(`/demo/ejemplo-enaho.${extension}`);
}

export async function createDemoManualExcel(input: Record<string, string>, result: DemoPrediction): Promise<Blob> {
  return xlsxBlob([{ ...input, PREDICCION_DEMO: result.prediccion, COINCIDENCIA_DEMO: result.confianza, ORIGEN: "SIMULACIÓN DEMO" }]);
}
