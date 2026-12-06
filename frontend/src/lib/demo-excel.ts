import { demoAsset } from "./demo-config";

type ExcelRow = {
  getCell(index: number): { text: string };
  font: { bold?: boolean };
};

export type ExcelWorksheet = {
  columnCount: number;
  rowCount: number;
  getRow(index: number): ExcelRow;
  addRow(values: unknown[]): ExcelRow;
};

export type ExcelWorkbook = {
  worksheets: ExcelWorksheet[];
  addWorksheet(name: string): ExcelWorksheet;
  xlsx: {
    load(data: Uint8Array): Promise<void>;
    writeBuffer(): Promise<ArrayBuffer | Uint8Array>;
  };
};

type ExcelJSBrowser = { Workbook: new () => ExcelWorkbook };
type ExcelWindow = Window & { ExcelJS?: ExcelJSBrowser };

let loader: Promise<ExcelJSBrowser> | null = null;

export function loadDemoExcel(): Promise<ExcelJSBrowser> {
  if (typeof window === "undefined") return Promise.reject(new Error("Excel solo está disponible en el navegador."));
  const current = (window as ExcelWindow).ExcelJS;
  if (current) return Promise.resolve(current);
  if (loader) return loader;

  const pending = new Promise<ExcelJSBrowser>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = demoAsset("/vendor/exceljs.min.js");
    script.async = true;
    script.onload = () => {
      const loaded = (window as ExcelWindow).ExcelJS;
      if (loaded) resolve(loaded);
      else reject(new Error("No se pudo iniciar el lector de Excel."));
    };
    script.onerror = () => reject(new Error("No se pudo cargar el lector de Excel."));
    document.head.appendChild(script);
  }).catch((error) => {
    loader = null;
    throw error;
  });
  loader = pending;
  return pending;
}
