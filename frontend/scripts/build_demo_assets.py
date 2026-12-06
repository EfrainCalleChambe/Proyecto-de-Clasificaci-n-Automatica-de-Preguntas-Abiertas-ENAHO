"""Genera activos públicos de la demo a partir de la base CNO autorizada.

Ejecutar desde la raíz del repositorio con las dependencias Python del backend.
Los registros ENAHO de ejemplo son sintéticos; no provienen de encuestas.
"""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "frontend" / "public" / "demo"
OUT.mkdir(parents=True, exist_ok=True)

cno = pd.read_parquet(ROOT / "backend" / "DataChatbot.parquet").fillna("")
columns = {
    "Cod_Grupo_primario": "code",
    "Grupo_primario_label": "title",
    "Descripción_Detallada": "description",
    "Tareas": "tasks",
    "Ocupaciones_Clasificadas": "examples",
    "Cod_Gran_grupo": "groupCode",
    "Gran_grupo_label": "groupTitle",
}
if "Descripción_Detallada" not in cno.columns:
    cno = cno.rename(columns={"Descripcion_Detallada": "Descripción_Detallada"})

entries = []
for row in cno[list(columns)].rename(columns=columns).to_dict(orient="records"):
    entries.append({key: str(value).strip() for key, value in row.items()})
(OUT / "cno.json").write_text(
    json.dumps(entries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
)

occupations = [
    "Vendedor de frutas en mercado",
    "Profesora de educación primaria",
    "Programador de aplicaciones web",
    "Enfermera en centro de salud",
    "Agricultor de papa",
    "Conductor de taxi",
    "Cocinero de restaurante",
    "Albañil de viviendas",
    "Contador de empresa",
    "Carpintero de muebles",
    "Mecánico de automóviles",
    "Recepcionista de hotel",
    "Vendedora de ropa en tienda",
    "Electricista de edificios",
    "Pescador artesanal",
    "",
]

template_columns = [
    "año", "conglome", "vivienda", "hogar", "codperso", "p207", "p207_label",
    "p208a", "p301a", "p301a_label", "p301a1", "p301a1_label", "p505r4",
    "p505r4_label", "txt505", "txt505b", "p506r4", "p506r4_label", "txt506",
    "p507", "p507_label", "p510", "p510_label", "txt505_clean",
    "txt505b_clean", "txt506_clean", "texto_final",
]
rows = []
for i, occupation in enumerate(occupations):
    row = {column: "" for column in template_columns}
    row.update(
        {
            "año": 2023 + i % 2,
            "conglome": f"DEMO-{i + 1:03d}",
            "vivienda": 1,
            "hogar": 1,
            "codperso": i + 1,
            "p207": 1 + i % 2,
            "p207_label": "Hombre" if i % 2 == 0 else "Mujer",
            "p208a": 19 + (i * 3) % 43,
            "p301a": 4 + i % 7,
            "p301a_label": "Educación secundaria" if i % 2 == 0 else "Educación superior",
            "p507": 3 if i % 3 else 5,
            "p507_label": "Empleado" if i % 3 else "Independiente",
            "txt505": occupation,
            "txt505_clean": occupation.lower(),
            "texto_final": occupation,
        }
    )
    rows.append(row)

sample = pd.DataFrame(rows, columns=template_columns)
sample.to_csv(OUT / "ejemplo-enaho.csv", index=False, encoding="utf-8-sig")
sample.to_excel(OUT / "ejemplo-enaho.xlsx", index=False)
sample.to_parquet(OUT / "ejemplo-enaho.parquet", index=False)
sample[["año", "txt505", "p208a", "p301a", "p507", "p207"]].rename(
    columns={"año": "anio"}
).to_stata(OUT / "ejemplo-enaho.dta", write_index=False, version=118)

(OUT / "ejemplo-enaho.json").write_text(
    json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
)

print(f"Generados {len(entries)} códigos CNO y {len(rows)} registros sintéticos en {OUT}")
