import os
import io
import json
import uuid
import pickle
from pathlib import Path
from typing import Optional

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.nn.functional as F
from safetensors.torch import load_file  # 👈 para .safetensors

from flask import (
    Flask,
    render_template,
    request,
    send_from_directory,
    jsonify,
    send_file,
)
from flask_cors import CORS
from dotenv import load_dotenv
from transformers import AutoTokenizer, AutoModel, AutoModelForSequenceClassification

# =============================================================================
# ⚙️ CONFIGURACIÓN DE RUTAS Y CARPETAS
# =============================================================================

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
PROCESSED_DIR = BASE_DIR / "processed"
VALID_DIR = PROCESSED_DIR / "valid"
INVALID_DIR = PROCESSED_DIR / "invalid"
MODELS_DIR = BASE_DIR / "models"

for d in [UPLOAD_DIR, VALID_DIR, INVALID_DIR]:
    d.mkdir(exist_ok=True, parents=True)

ALLOWED_EXT = {".csv", ".xlsx", ".xls", ".parquet", ".dta"}

# Plantilla estándar ENAHO
TEMPLATE_COLUMNS = [
    "año",
    "conglome",
    "vivienda",
    "hogar",
    "codperso",
    "p207",
    "p207_label",
    "p208a",
    "p301a",
    "p301a_label",
    "p301a1",
    "p301a1_label",
    "p505r4",
    "p505r4_label",
    "txt505",
    "txt505b",
    "p506r4",
    "p506r4_label",
    "txt506",
    "p507",
    "p507_label",
    "p510",
    "p510_label",
    "txt505_clean",
    "txt505b_clean",
    "txt506_clean",
    "texto_final",
]

# Ruta del parquet del chatbot
CNO_PARQUET_PATH = BASE_DIR / "DataChatbot.parquet"

# 🔑 API KEY para Gemini (configurable desde variable de entorno)
load_dotenv(BASE_DIR / ".env", override=False, encoding="utf-8-sig")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()

app = Flask(__name__)

# CORS para frontend en localhost
CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [
                "http://localhost:3000",
                "http://127.0.0.1:3000",
                "http://localhost:3001",
                "http://127.0.0.1:3001",
            ]
        },
        r"/download/*": {
            "origins": [
                "http://localhost:3000",
                "http://127.0.0.1:3000",
                "http://localhost:3001",
                "http://127.0.0.1:3001",
            ]
        },
    },
)


# from flask_cors import CORS

# CORS(
#     app,
#     resources={
#         r"/api/*": {
#             "origins": "*",
#             "allow_headers": "*",
#             "expose_headers": "*",
#             "methods": ["GET", "POST", "OPTIONS"]
#         },
#         r"/download/*": {
#             "origins": "*",
#             "allow_headers": "*",
#             "expose_headers": "*",
#             "methods": ["GET", "POST", "OPTIONS"]
#         }
#     }
# )


models_cache = {}
files_cache = {}

# =============================================================================
# 🧠 FLAGS / ESTADO DEL CHATBOT
# =============================================================================

try:
    from sentence_transformers import SentenceTransformer
    import faiss  # type: ignore

    CHATBOT_DEPS_OK = True
except ImportError:
    CHATBOT_DEPS_OK = False

CHATBOT_READY: bool = False
CHATBOT_ERROR: Optional[str] = None

df_cno = None
embed_model = None
faiss_index = None

# =============================================================================
# 🔧 CONFIGURACIONES BASE
# =============================================================================


class MultimodalConfig:
    """Config para modelo multimodal"""

    def __init__(self, cfg_dict):
        self.MODEL_NAME = cfg_dict["model_name"]
        self.TEXT_COLUMN = cfg_dict["text_column"]
        self.NUMERIC_FEATURES = cfg_dict["numeric_features"]
        self.CATEGORICAL_FEATURES = cfg_dict["categorical_features"]
        self.CATEGORICAL_EMBEDDING_DIM = cfg_dict["categorical_embedding_dim"]
        self.FUSION_HIDDEN_DIM = cfg_dict["fusion_hidden_dim"]
        self.DROPOUT_RATE = cfg_dict["dropout_rate"]
        self.MAX_LENGTH = cfg_dict["max_length"]


class ConcatenationConfig:
    """Config para modelo de concatenación"""

    def __init__(self, artifacts_dict):
        # Los datos vienen de artifacts.pkl
        self.MODEL_NAME = artifacts_dict.get("model_name", "bert-base-uncased")
        self.TEXT_COLUMN = artifacts_dict["text_column"]
        self.EDAD_COLUMN = artifacts_dict["edad_column"]
        self.NIVEL_COLUMN = artifacts_dict["nivel_column"]
        self.DESEMPENO_COLUMN = artifacts_dict["desempeno_column"]
        self.MAX_LENGTH = artifacts_dict["max_length"]
        self.INCLUDE_LABELS = artifacts_dict["include_labels"]
        self.SEPARATOR = artifacts_dict["separator"]
        self.NIVEL_EDUCATIVO_MAP = artifacts_dict["nivel_educativo_map"]
        self.DESEMPENO_MAP = artifacts_dict["desempeno_map"]


# =============================================================================
# 🧠 MODELO MULTIMODAL COMPLETO
# =============================================================================


class MultimodalTransformerClassifier(nn.Module):
    """
    Modelo multimodal: BERT + numéricas + categóricas
    """

    def __init__(self, config, model_name, num_labels, categorical_cardinalities):
        super().__init__()

        self.config = config
        self.transformer = AutoModel.from_pretrained(model_name)
        self.transformer_dim = self.transformer.config.hidden_size

        # Embeddings categóricas
        self.categorical_embeddings = nn.ModuleList(
            [
                nn.Embedding(
                    num_embeddings=categorical_cardinalities[col] + 1,
                    embedding_dim=config.CATEGORICAL_EMBEDDING_DIM,
                )
                for col in config.CATEGORICAL_FEATURES
            ]
        )

        self.num_numeric = len(config.NUMERIC_FEATURES)
        self.num_categorical = len(config.CATEGORICAL_FEATURES)
        self.total_cat_dim = self.num_categorical * config.CATEGORICAL_EMBEDDING_DIM

        self.fusion_input_dim = (
            self.transformer_dim + self.num_numeric + self.total_cat_dim
        )

        self.fusion_layers = nn.Sequential(
            nn.Linear(self.fusion_input_dim, config.FUSION_HIDDEN_DIM),
            nn.LayerNorm(config.FUSION_HIDDEN_DIM),
            nn.ReLU(),
            nn.Dropout(config.DROPOUT_RATE),
            nn.Linear(config.FUSION_HIDDEN_DIM, config.FUSION_HIDDEN_DIM // 2),
            nn.LayerNorm(config.FUSION_HIDDEN_DIM // 2),
            nn.ReLU(),
            nn.Dropout(config.DROPOUT_RATE),
        )

        self.classifier = nn.Linear(config.FUSION_HIDDEN_DIM // 2, num_labels)
        self.dropout = nn.Dropout(config.DROPOUT_RATE)

    def forward(self, input_ids, attention_mask, numeric_features, categorical_features):
        # BERT
        tr_out = self.transformer(input_ids=input_ids, attention_mask=attention_mask)
        text_rep = tr_out.last_hidden_state[:, 0, :]
        text_rep = self.dropout(text_rep)

        # Categóricas → embeddings
        cat_embs = []
        for i, emb in enumerate(self.categorical_embeddings):
            val = categorical_features[:, i]
            cat_embs.append(emb(val))

        cat_rep = torch.cat(cat_embs, dim=1)

        # Fusión
        fused = torch.cat([text_rep, numeric_features, cat_rep], dim=1)
        fused = self.fusion_layers(fused)

        # Clasificación
        logits = self.classifier(fused)
        return logits


# =============================================================================
# 🧠 WRAPPERS DE MODELOS
# =============================================================================


class MultimodalModelWrapper:
    """Wrapper para modelo multimodal"""

    def __init__(self, name, path: Path):
        self.name = name
        self.path = path
        self.model_type = "multimodal"

        # Leer config.json
        with open(path / "config.json", "r", encoding="utf-8") as f:
            cfg = json.load(f)
        self.config = MultimodalConfig(cfg)

        # Artifacts
        with open(path / "artifacts.pkl", "rb") as f:
            artifacts = pickle.load(f)

        self.id2label = artifacts["id2label"]
        self.label2id = artifacts["label2id"]
        self.categorical_cardinalities = artifacts["categorical_cardinalities"]

        num_labels = len(self.id2label)

        # Tokenizer
        self.tokenizer = AutoTokenizer.from_pretrained(path)

        # Modelo multimodal
        self.model = MultimodalTransformerClassifier(
            config=self.config,
            model_name=self.config.MODEL_NAME,
            num_labels=num_labels,
            categorical_cardinalities=self.categorical_cardinalities,
        )

        # ================================
        # 🔄 CARGA DE PESOS BIN + SAFETENSORS
        # ================================
        bin_path = path / "pytorch_model.bin"
        safe_path = path / "pytorch_model.safetensors"

        if safe_path.exists():
            # Carga segura desde .safetensors
            state = load_file(str(safe_path), device="cpu")
        elif bin_path.exists():
            # Carga clásica desde .bin
            state = torch.load(bin_path, map_location="cpu")
        else:
            raise FileNotFoundError(
                f"No se encontraron pesos ni en {bin_path.name} ni en {safe_path.name}"
            )

        # Si se guardó como {"model_state_dict": ...}, respétalo
        if isinstance(state, dict) and "model_state_dict" in state:
            model_state = state["model_state_dict"]
        else:
            model_state = state

        self.model.load_state_dict(model_state, strict=False)
        self.model.eval()

        print(f"\n✅ Modelo Multimodal Cargado: {name}")

    def validate_row(self, row: pd.Series):
        """
        Valida SOLO columnas requeridas por el modelo:
        - texto
        - numéricas
        - categóricas
        Otras columnas (del esquema ENAHO) pueden tener nulos sin problema.
        """
        issues = []
        cfg = self.config

        # texto
        if cfg.TEXT_COLUMN not in row.index or pd.isna(row[cfg.TEXT_COLUMN]):
            issues.append(f"Texto vacío o faltante en columna: {cfg.TEXT_COLUMN}")

        # numéricas
        for col in cfg.NUMERIC_FEATURES:
            if col not in row.index or pd.isna(row[col]):
                issues.append(f"Falta numérica requerida: {col}")

        # categóricas
        for col in cfg.CATEGORICAL_FEATURES:
            if col not in row.index or pd.isna(row[col]):
                issues.append(f"Falta categórica requerida: {col}")

        return (len(issues) == 0), "; ".join(issues)

    def predict_df(self, df: pd.DataFrame):
        cfg = self.config

        # Texto
        enc = self.tokenizer(
            df[cfg.TEXT_COLUMN].astype(str).tolist(),
            padding=True,
            truncation=True,
            max_length=cfg.MAX_LENGTH,
            return_tensors="pt",
        )

        # Numéricas
        num_feats = torch.tensor(
            df[cfg.NUMERIC_FEATURES].astype(float).values, dtype=torch.float32
        )

        # Categóricas
        cat_feats = torch.tensor(
            df[cfg.CATEGORICAL_FEATURES].astype(int).values, dtype=torch.long
        )

        with torch.no_grad():
            logits = self.model(
                input_ids=enc["input_ids"],
                attention_mask=enc["attention_mask"],
                numeric_features=num_feats,
                categorical_features=cat_feats,
            )
        probs = F.softmax(logits, dim=1).cpu().numpy()

        pred_ids = probs.argmax(axis=1)
        preds = [self.id2label[int(p)] for p in pred_ids]
        confs = probs.max(axis=1)

        return preds, confs.tolist()


class ConcatenationModelWrapper:
    """Wrapper para modelo de concatenación"""

    def __init__(self, name, path: Path):
        self.name = name
        self.path = path
        self.model_type = "concatenation"

        # Cargar artifacts primero
        with open(path / "artifacts.pkl", "rb") as f:
            artifacts = pickle.load(f)

        # Crear config desde artifacts
        self.config = ConcatenationConfig(artifacts)

        # Labels
        self.id2label = artifacts["id2label"]
        self.label2id = artifacts["label2id"]

        # Normalizar claves a int si estuvieran en str
        if isinstance(list(self.id2label.keys())[0], str):
            self.id2label = {int(k): v for k, v in self.id2label.items()}

        if isinstance(list(self.label2id.values())[0], str):
            self.label2id = {k: int(v) for k, v in self.label2id.items()}

        # Tokenizer
        self.tokenizer = AutoTokenizer.from_pretrained(path)

        # Modelo simple de HuggingFace
        self.model = AutoModelForSequenceClassification.from_pretrained(path)
        self.model.eval()

        print(f"\n✅ Modelo de Concatenación Cargado: {name}")
        print(f"   Columnas requeridas:")
        print(f"     • {self.config.TEXT_COLUMN} (texto)")
        print(f"     • {self.config.EDAD_COLUMN} (edad)")
        print(f"     • {self.config.NIVEL_COLUMN} (nivel educativo)")
        print(f"     • {self.config.DESEMPENO_COLUMN} (desempeno)")
        print(f"   Número de clases: {len(self.id2label)}")

    def concatenate_features(self, row: pd.Series) -> str:
        """Concatena features en un solo string como en entrenamiento"""
        cfg = self.config

        text = str(row[cfg.TEXT_COLUMN])
        edad = int(row[cfg.EDAD_COLUMN])

        nivel = int(row[cfg.NIVEL_COLUMN])
        desempeno = int(row[cfg.DESEMPENO_COLUMN])

        if cfg.INCLUDE_LABELS:
            nivel_str = str(nivel)
            desempeno_str = str(desempeno)

            nivel_text = cfg.NIVEL_EDUCATIVO_MAP.get(
                nivel_str,
                cfg.NIVEL_EDUCATIVO_MAP.get(nivel, f"nivel {nivel}"),
            )
            desempeno_text = cfg.DESEMPENO_MAP.get(
                desempeno_str,
                cfg.DESEMPENO_MAP.get(desempeno, f"desempeño {desempeno}"),
            )

            concatenated = (
                f"{text}{cfg.SEPARATOR}"
                f"edad: {edad} años{cfg.SEPARATOR}"
                f"educación: {nivel_text}{cfg.SEPARATOR}"
                f"desempeño: {desempeno_text}"
            )
        else:
            concatenated = (
                f"{text}{cfg.SEPARATOR}"
                f"{edad}{cfg.SEPARATOR}"
                f"{nivel}{cfg.SEPARATOR}"
                f"{desempeno}"
            )

        return concatenated

    def validate_row(self, row: pd.Series):
        """Valida que una fila tenga todos los campos necesarios"""
        issues = []
        cfg = self.config

        required_cols = [
            cfg.TEXT_COLUMN,
            cfg.EDAD_COLUMN,
            cfg.NIVEL_COLUMN,
            cfg.DESEMPENO_COLUMN,
        ]

        for col in required_cols:
            if col not in row.index:
                issues.append(f"Falta columna requerida: {col}")
                continue

            if pd.isna(row[col]):
                issues.append(f"Valor vacío en columna requerida: {col}")

        return (len(issues) == 0), "; ".join(issues)

    def predict_df(self, df: pd.DataFrame):
        """Realiza predicciones en un DataFrame completo"""
        concatenated_texts = df.apply(self.concatenate_features, axis=1).tolist()

        enc = self.tokenizer(
            concatenated_texts,
            padding=True,
            truncation=True,
            max_length=self.config.MAX_LENGTH,
            return_tensors="pt",
        )

        with torch.no_grad():
            outputs = self.model(**enc)
            logits = outputs.logits

        probs = F.softmax(logits, dim=1).cpu().numpy()
        pred_ids = probs.argmax(axis=1)

        preds = [self.id2label[int(p)] for p in pred_ids]
        confs = probs.max(axis=1).tolist()

        return preds, confs


# =============================================================================
# 🔍 CARGA DE MODELOS
# =============================================================================


def detect_model_type(folder: Path):
    """Detecta si el modelo es multimodal o de concatenación"""

    artifacts_path = folder / "artifacts.pkl"
    if artifacts_path.exists():
        try:
            with open(artifacts_path, "rb") as f:
                artifacts = pickle.load(f)

            if "approach" in artifacts:
                if artifacts["approach"] == "concatenation":
                    return "concatenation"
                elif artifacts["approach"] == "multimodal":
                    return "multimodal"

            if "edad_column" in artifacts and "nivel_column" in artifacts:
                return "concatenation"

            if "categorical_cardinalities" in artifacts:
                return "multimodal"

        except Exception as e:
            print(f"⚠️  Error leyendo artifacts de {folder.name}: {e}")

    config_path = folder / "config.json"
    if config_path.exists():
        try:
            with open(config_path, "r", encoding="utf-8") as f:
                cfg = json.load(f)

            if "numeric_features" in cfg and "categorical_features" in cfg:
                return "multimodal"

        except Exception as e:
            print(f"⚠️  Error leyendo config de {folder.name}: {e}")

    return None


def load_models():
    """Carga todos los modelos disponibles"""
    print("\n" + "=" * 80)
    print("🔍 BUSCANDO Y CARGANDO MODELOS")
    print("=" * 80 + "\n")

    if not MODELS_DIR.exists():
        print(f"⚠️  Directorio de modelos no existe: {MODELS_DIR}")
        print(f"   Creando directorio...")
        MODELS_DIR.mkdir(parents=True, exist_ok=True)
        return

    found_models = list(MODELS_DIR.iterdir())
    if not found_models:
        print(f"⚠️  No se encontraron modelos en: {MODELS_DIR}")
        return

    print(f"📂 Buscando en: {MODELS_DIR}")
    print(f"   Carpetas encontradas: {len(found_models)}\n")

    for folder in found_models:
        if not folder.is_dir():
            continue

        print(f"📦 Analizando: {folder.name}")

        model_type = detect_model_type(folder)

        if model_type is None:
            print(f"   ❌ No se pudo detectar tipo de modelo\n")
            continue

        try:
            if model_type == "multimodal":
                # ✅ Aceptar pesos en .bin o .safetensors
                weight_ok = (folder / "pytorch_model.bin").exists() or (
                    folder / "pytorch_model.safetensors"
                ).exists()
                missing = []

                if not weight_ok:
                    missing.append("pytorch_model.bin o pytorch_model.safetensors")
                if not (folder / "config.json").exists():
                    missing.append("config.json")
                if not (folder / "artifacts.pkl").exists():
                    missing.append("artifacts.pkl")

                if missing:
                    print(f"   ❌ Faltan archivos: {', '.join(missing)}\n")
                    continue

                m = MultimodalModelWrapper(folder.name, folder)
                models_cache[folder.name] = m

            elif model_type == "concatenation":
                needed = ["artifacts.pkl"]
                missing = [f for f in needed if not (folder / f).exists()]

                if missing:
                    print(f"   ❌ Faltan archivos: {', '.join(missing)}\n")
                    continue

                m = ConcatenationModelWrapper(folder.name, folder)
                models_cache[folder.name] = m

        except Exception as e:
            print(f"   ❌ Error al cargar: {str(e)}\n")
            import traceback

            traceback.print_exc()
            continue

    print("\n" + "=" * 80)
    print(f"✅ MODELOS CARGADOS: {len(models_cache)}")
    print("=" * 80 + "\n")

    if models_cache:
        for name, model in models_cache.items():
            print(f"   • {name:<40} [{model.model_type}]")
    else:
        print("   ⚠️  No se cargó ningún modelo")
        print(f"\n💡 Asegúrate de que los modelos estén en: {MODELS_DIR}")
        print(f"   Estructura esperada:")
        print(f"     models/")
        print(f"       └── nombre_modelo/")
        print(f"           ├── pytorch_model.bin  (o pytorch_model.safetensors)")
        print(f"           ├── config.json")
        print(f"           ├── artifacts.pkl")
        print(f"           └── tokenizer files...\n")


load_models()

# =============================================================================
# 📥 LECTURA / ESCRITURA DE ARCHIVOS
# =============================================================================


def read_file_to_df(path: Path, ext: str) -> pd.DataFrame:
    if ext == ".csv":
        return pd.read_csv(path, encoding="utf-8")
    if ext in [".xlsx", ".xls"]:
        return pd.read_excel(path)
    if ext == ".parquet":
        return pd.read_parquet(path)
    if ext == ".dta":
        import pyreadstat

        df, _ = pyreadstat.read_dta(path)
        return df
    raise ValueError(f"Formato no soportado: {ext}")


def save_file(df: pd.DataFrame, path: Path, ext: str):
    if ext == ".csv":
        df.to_csv(path, index=False, encoding="utf-8")
    elif ext in [".xlsx", ".xls"]:
        df.to_excel(path, index=False)
    elif ext == ".parquet":
        df.to_parquet(path, index=False)
    elif ext == ".dta":
        import pyreadstat

        pyreadstat.write_dta(df, path)
    else:
        raise ValueError(f"Formato no soportado: {ext}")


def df_preview(df: Optional[pd.DataFrame], n: int = 20):
    """Devuelve una vista previa JSON-safe (sin NaN)."""
    if df is None or df.empty:
        return []
    df_small = df.head(n).copy()
    df_small = df_small.replace({np.nan: None})
    return df_small.to_dict(orient="records")


# =============================================================================
# 🧠 INICIALIZACIÓN DEL CHATBOT CNO-2015
# =============================================================================


def init_chatbot():
    global CHATBOT_READY, CHATBOT_ERROR, df_cno, embed_model, faiss_index

    if not CHATBOT_DEPS_OK:
        CHATBOT_READY = False
        CHATBOT_ERROR = "Faltan dependencias sentence-transformers o faiss-cpu"
        print(f"⚠️ Chatbot desactivado: {CHATBOT_ERROR}")
        return

    if not CNO_PARQUET_PATH.exists():
        CHATBOT_READY = False
        CHATBOT_ERROR = f"No se encontró DataChatbot.parquet en: {CNO_PARQUET_PATH}"
        print(f"⚠️ Chatbot desactivado: {CHATBOT_ERROR}")
        return

    try:
        import faiss  # type: ignore

        print("\n" + "=" * 80)
        print("🤖 INICIALIZANDO CHATBOT CNO-2015")
        print("=" * 80)

        print(f"📂 Cargando {CNO_PARQUET_PATH.name} ...")
        df = pd.read_parquet(CNO_PARQUET_PATH)
        print("   Filas:", len(df))
        print("   Columnas:", df.columns.tolist())

        # renombrar descripción detallada si viene sin tilde
        if (
            "Descripcion_Detallada" in df.columns
            and "Descripción_Detallada" not in df.columns
        ):
            df = df.rename(columns={"Descripcion_Detallada": "Descripción_Detallada"})

        code_cols = [
            "Cod_Gran_grupo",
            "Cod_Sub_grupo_principal",
            "Cod_Sub_grupo",
            "Cod_Grupo_primario",
        ]

        text_cols = [
            "Gran_grupo_label",
            "Descripcion_Gran_grupo",
            "Sub_grupo_principal_label",
            "Descripcion_grupo_principal",
            "Sub_grupo_label",
            "Descripcion_Sub_grupo",
            "Grupo_primario_label",
            "Descripción_Detallada",
            "Tareas",
            "Ocupaciones_Clasificadas",
        ]

        for col in code_cols:
            if col in df.columns:
                df[col] = df[col].astype(str).str.strip()
            else:
                print(f"⚠️ Columna de código faltante en el parquet: {col}")

        for col in text_cols:
            if col in df.columns:
                df[col] = df[col].astype(str).fillna("").str.strip()
            else:
                print(f"⚠️ Columna de texto faltante en el parquet: {col}")

        def build_texto_cno(row):
            """
            Construye texto optimizado para búsqueda semántica.
            PRIORIZA: Código exacto, título de ocupación, descripción detallada.
            """
            partes = []

            # 1. CÓDIGO EXACTO Y TÍTULO (lo más importante)
            cod_primario = str(row.get("Cod_Grupo_primario", "")).strip()
            titulo_primario = str(row.get("Grupo_primario_label", "")).strip()

            partes.append(f"CÓDIGO: {cod_primario} | OCUPACIÓN: {titulo_primario}")

            # 2. DESCRIPCIÓN DETALLADA (información clave)
            desc_detallada = str(row.get("Descripción_Detallada", "")).strip()
            if desc_detallada:
                partes.append(f"DESCRIPCIÓN: {desc_detallada}")

            # 3. TAREAS (contexto operativo)
            tareas = str(row.get("Tareas", "")).strip()
            if tareas:
                partes.append(f"TAREAS: {tareas}")

            # 4. EJEMPLOS DE OCUPACIONES
            ejemplos = str(row.get("Ocupaciones_Clasificadas", "")).strip()
            if ejemplos:
                partes.append(f"EJEMPLOS: {ejemplos}")

            # 5. JERARQUÍA (contexto clasificatorio)
            cod_subgrupo = str(row.get("Cod_Sub_grupo", "")).strip()
            titulo_subgrupo = str(row.get("Sub_grupo_label", "")).strip()
            desc_subgrupo = str(row.get("Descripcion_Sub_grupo", "")).strip()

            if cod_subgrupo and titulo_subgrupo:
                partes.append(f"SUBGRUPO: {cod_subgrupo} - {titulo_subgrupo}")
                if desc_subgrupo:
                    partes.append(f"Descripción del subgrupo: {desc_subgrupo}")

            cod_gran_grupo = str(row.get("Cod_Gran_grupo", "")).strip()
            titulo_gran_grupo = str(row.get("Gran_grupo_label", "")).strip()
            desc_gran_grupo = str(row.get("Descripcion_Gran_grupo", "")).strip()

            if cod_gran_grupo and titulo_gran_grupo:
                partes.append(f"GRAN GRUPO: {cod_gran_grupo} - {titulo_gran_grupo}")
                if desc_gran_grupo:
                    partes.append(f"Descripción del gran grupo: {desc_gran_grupo}")

            return " | ".join([p for p in partes if p])

        print("🔧 Construyendo columna 'texto_cno'...")
        df["texto_cno"] = df.apply(build_texto_cno, axis=1)

        print("\n🔍 Ejemplo de texto_cno:")
        print(df[["Cod_Grupo_primario", "Grupo_primario_label", "texto_cno"]].head())

        print(
            "\n🧠 Cargando modelo de embeddings: sentence-transformers/paraphrase-multilingual-mpnet-base-v2"
        )
        embed = SentenceTransformer(
            "sentence-transformers/paraphrase-multilingual-mpnet-base-v2"
        )

        emb_path = BASE_DIR / "cno_embeddings.npy"
        index_path = BASE_DIR / "cno_faiss.index"

        if emb_path.exists() and index_path.exists():
            print("📦 Cargando embeddings e índice FAISS desde disco...")
            embs = np.load(emb_path)
            idx = faiss.read_index(str(index_path))
        else:
            print("🔄 Generando embeddings del CNO...")
            cno_texts = df["texto_cno"].tolist()
            embs = embed.encode(
                cno_texts,
                batch_size=32,
                convert_to_numpy=True,
                normalize_embeddings=True,
                show_progress_bar=True,
            )
            print("✅ Embeddings shape:", embs.shape)

            dim = embs.shape[1]
            idx = faiss.IndexFlatIP(dim)
            idx.add(embs)

            np.save(emb_path, embs)
            faiss.write_index(idx, str(index_path))

        df_cno = df
        embed_model = embed
        faiss_index = idx

        CHATBOT_READY = True
        CHATBOT_ERROR = None
        print("\n✅ Chatbot CNO inicializado correctamente.\n")

    except Exception as e:
        CHATBOT_READY = False
        CHATBOT_ERROR = str(e)
        print(f"⚠️ Error inicializando chatbot CNO: {e}")
        import traceback

        traceback.print_exc()


# =============================================================================
# 🔎 BÚSQUEDA HÍBRIDA: KEYWORD + SEMÁNTICA
# =============================================================================


def extract_cno_codes_from_query(query: str):
    """
    Extrae códigos CNO de la consulta del usuario.
    Detecta códigos de 1, 2, 3 o 4 dígitos.
    """
    import re

    # Prioridad: 4, 3, 2, 1 dígitos
    codes = []

    pattern_4 = r"\b(\d{4})\b"
    pattern_3 = r"\b(\d{3})\b"
    pattern_2 = r"\b(\d{2})\b"
    pattern_1 = r"(?:gran\s+grupo\s+|grupo\s+)?(\d{1})(?!\d)"

    codes_4 = re.findall(pattern_4, query)
    codes_3 = re.findall(pattern_3, query)
    codes_2 = re.findall(pattern_2, query)
    codes_1 = re.findall(pattern_1, query.lower())

    all_codes = codes_4 + codes_3 + codes_2 + codes_1

    # Eliminar duplicados manteniendo el orden
    seen = set()
    unique_codes = []
    for c in all_codes:
        if c not in seen:
            seen.add(c)
            unique_codes.append(c)

    return unique_codes


def keyword_search_cno(df_cno, codes, max_per_code: int = 3):
    """
    Búsqueda exacta por códigos CNO.
    """
    if not codes:
        return pd.DataFrame()

    results = []

    for code in codes:
        if len(code) == 4:
            matches = df_cno[df_cno["Cod_Grupo_primario"] == code].copy()
            if not matches.empty:
                matches["match_type"] = "exact_4"
                matches["match_score"] = 1.0
                results.append(matches.head(max_per_code))

        elif len(code) == 3:
            matches = df_cno[df_cno["Cod_Grupo_primario"].str.startswith(code)].copy()
            if not matches.empty:
                matches["match_type"] = "starts_with_3"
                matches["match_score"] = 0.9
                results.append(matches.head(max_per_code))

        elif len(code) == 2:
            matches = df_cno[df_cno["Cod_Grupo_primario"].str.startswith(code)].copy()
            if not matches.empty:
                matches["match_type"] = "starts_with_2"
                matches["match_score"] = 0.8
                results.append(matches.head(max_per_code))

        elif len(code) == 1:
            matches = df_cno[df_cno["Cod_Gran_grupo"] == code].copy()
            if not matches.empty:
                matches["match_type"] = "gran_grupo"
                matches["match_score"] = 0.7
                results.append(matches.head(max_per_code))

    if not results:
        return pd.DataFrame()

    combined = pd.concat(results, ignore_index=True)
    combined = combined.sort_values("match_score", ascending=False)
    combined = combined.drop_duplicates(subset=["Cod_Grupo_primario"], keep="first")

    return combined


def hybrid_retrieve_cno(query: str, top_k: int = 8):
    """
    Búsqueda HÍBRIDA: keyword (códigos exactos) + semántica (contexto).
    """
    global df_cno, embed_model, faiss_index

    if df_cno is None or embed_model is None or faiss_index is None:
        raise RuntimeError("Chatbot CNO no inicializado correctamente.")

    print(f"\n🔍 Búsqueda híbrida para: '{query}'")

    # 1. Keyword por códigos
    codes = extract_cno_codes_from_query(query)
    keyword_results = pd.DataFrame()

    if codes:
        print(f"   📋 Códigos detectados: {codes}")
        keyword_results = keyword_search_cno(df_cno, codes, max_per_code=3)
        print(f"   ✅ Keyword: {len(keyword_results)} resultado(s)")
    else:
        print("   ℹ️ No se detectaron códigos en la consulta")

    # 2. Búsqueda semántica
    print("   🔎 Realizando búsqueda semántica...")
    q_emb = embed_model.encode(
        [query],
        convert_to_numpy=True,
        normalize_embeddings=True,
    )

    if keyword_results.empty:
        semantic_k = top_k
    else:
        semantic_k = max(5, top_k - len(keyword_results))

    D, I = faiss_index.search(q_emb, semantic_k)
    sims = D[0]
    idxs = I[0]

    semantic_results = df_cno.iloc[idxs].copy()
    semantic_results["score_sim"] = sims
    semantic_results["match_type"] = "semantic"

    print(f"   ✅ Semántica: {len(semantic_results)} resultado(s)")

    # 3. Fusión
    if not keyword_results.empty:
        if "score_sim" not in keyword_results.columns:
            keyword_results["score_sim"] = 1.0

        keyword_codes = set(keyword_results["Cod_Grupo_primario"].values)
        semantic_unique = semantic_results[
            ~semantic_results["Cod_Grupo_primario"].isin(keyword_codes)
        ]

        final_results = pd.concat(
            [keyword_results, semantic_unique], ignore_index=True
        )
        final_results = final_results.head(top_k)

        return final_results

    else:
        return semantic_results.head(top_k)


def build_rag_prompt_v3(user_question: str, retrieved_rows: pd.DataFrame) -> str:
    """
    Prompt mejorado v3 que comunica al LLM qué tan relevante es cada resultado.
    """
    has_exact_matches = "match_type" in retrieved_rows.columns and any(
        retrieved_rows["match_type"] == "exact_4"
    )

    context_parts = []

    for _, r in retrieved_rows.iterrows():
        cod_primario = str(r.get("Cod_Grupo_primario", "")).strip()
        titulo_primario = str(r.get("Grupo_primario_label", "")).strip()
        desc_detallada = str(r.get("Descripción_Detallada", "")).strip()
        tareas = str(r.get("Tareas", "")).strip()
        ejemplos = str(r.get("Ocupaciones_Clasificadas", "")).strip()

        cod_subgrupo = str(r.get("Cod_Sub_grupo", "")).strip()
        titulo_subgrupo = str(r.get("Sub_grupo_label", "")).strip()
        cod_gran_grupo = str(r.get("Cod_Gran_grupo", "")).strip()
        titulo_gran_grupo = str(r.get("Gran_grupo_label", "")).strip()

        relevancia = ""
        if "match_type" in r.index:
            match_type = r["match_type"]
            if match_type == "exact_4":
                relevancia = " ⭐⭐⭐ [COINCIDENCIA EXACTA - USA ESTA INFORMACIÓN]"
            elif "starts_with" in str(match_type):
                relevancia = " ⭐⭐ [COINCIDENCIA PARCIAL]"
            elif match_type == "semantic":
                relevancia = " ⭐ [Relacionado semánticamente]"

        ocupacion_text = f"""
{'='*70}
CÓDIGO CNO: {cod_primario}{relevancia}
OCUPACIÓN: {titulo_primario}
{'-'*70}

📝 DESCRIPCIÓN DETALLADA (INFORMACIÓN PRINCIPAL):
{desc_detallada if desc_detallada else 'No disponible'}

🔧 TAREAS TÍPICAS:
{tareas if tareas else 'No disponible'}

💼 EJEMPLOS DE OCUPACIONES INCLUIDAS:
{ejemplos if ejemplos else 'No disponible'}

📊 JERARQUÍA:
• Subgrupo: {cod_subgrupo} - {titulo_subgrupo}
• Gran Grupo: {cod_gran_grupo} - {titulo_gran_grupo}
{'='*70}
"""
        context_parts.append(ocupacion_text)

    context = "\n".join(context_parts)

    exact_instruction = ""
    if has_exact_matches:
        exact_instruction = """
🎯 INSTRUCCIÓN CRÍTICA: Se encontraron COINCIDENCIAS EXACTAS marcadas con ⭐⭐⭐.
   Estas son las más relevantes. Usa PRINCIPALMENTE esa información.
"""

    prompt = f"""Eres un experto en la Clasificación Nacional de Ocupaciones del Perú (CNO-2015).

{exact_instruction}

REGLAS PARA RESPONDER:

1. ⭐⭐⭐ PRIORIDAD MÁXIMA: Si ves una [COINCIDENCIA EXACTA], usa ESA información.

2. 📝 USA LA "DESCRIPCIÓN DETALLADA": Es la fuente MÁS CONFIABLE de información.
   - Los "*_label" son solo títulos
   - La "Descripción_Detallada" tiene la información completa

3. ✅ VERIFICA EL CÓDIGO: Si preguntan por código "3511", tu respuesta DEBE ser sobre "3511".
   NO menciones códigos diferentes a menos que no lo encuentres.

4. ❌ SI NO ENCUENTRAS EL CÓDIGO EXACTO, di:
   "No encontré el código [XXXX] en el contexto. Sin embargo, encontré información relacionada..."

5. 📋 ESTRUCTURA TU RESPUESTA:
   • Código CNO y nombre
   • Descripción (de "Descripción_Detallada")
   • Tareas principales (de "Tareas")
   • Ejemplos (de "Ocupaciones_Clasificadas")

6. 🚫 NO INVENTES información que no esté en el contexto.

7. 💬 Responde en ESPAÑOL CLARO y conciso.

==================== CONTEXTO CNO-2015 ====================
{context}
============================================================

PREGUNTA: {user_question}

ANTES DE RESPONDER:
✓ ¿Hay coincidencias exactas? -> Úsalas primero
✓ ¿Estoy usando "Descripción_Detallada"? -> Es la más importante
✓ ¿Mi respuesta coincide con el código preguntado? -> Verificar

RESPUESTA:"""

    return prompt.strip()


def chatbot_responder(user_question: str, top_k: int = 8, backend: str = "gemini"):
    """
    Versión mejorada con búsqueda híbrida (keyword + semántica).
    """
    if not CHATBOT_READY:
        raise RuntimeError(f"Chatbot no listo: {CHATBOT_ERROR or 'estado desconocido'}")

    retrieved = hybrid_retrieve_cno(query=user_question, top_k=top_k)

    if retrieved.empty:
        return "No encontré información relevante en el CNO-2015 para tu consulta. Por favor, verifica el código o reformula la pregunta."

    prompt = build_rag_prompt_v3(user_question, retrieved)

    if backend == "gemini":
        try:
            import google.generativeai as genai

            genai.configure(api_key=GEMINI_API_KEY)

            generation_config = {
                "temperature": 0.15,
                "top_p": 0.9,
                "top_k": 40,
                "max_output_tokens": 2048,
            }

            model = genai.GenerativeModel(
                model_name="gemini-2.5-flash",
                generation_config=generation_config,
            )

            response = model.generate_content(prompt)
            return response.text.strip()

        except Exception:
            raise RuntimeError("Gemini no pudo responder. Verifica la clave y la disponibilidad del servicio.") from None

    elif backend == "mistral":
        import subprocess

        cmd = ["ollama", "run", "mistral"]
        process = subprocess.Popen(
            cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )

        out_bytes, err_bytes = process.communicate(
            input=prompt.encode("utf-8", "ignore")
        )

        if process.returncode != 0:
            raise RuntimeError(f"Ollama error: {err_bytes.decode('utf-8', 'ignore')}")

        return out_bytes.decode("utf-8", "ignore").strip()

    else:
        raise ValueError(f"Backend no soportado: {backend}. Usa 'gemini' o 'mistral'.")


# =============================================================================
# 🌐 RUTAS FLASK (MODELOS)
# =============================================================================


def get_required_columns(model):
    """Obtiene las columnas requeridas por un modelo"""
    if model.model_type == "multimodal":
        return [
            model.config.TEXT_COLUMN,
            *model.config.NUMERIC_FEATURES,
            *model.config.CATEGORICAL_FEATURES,
        ]
    elif model.model_type == "concatenation":
        return [
            model.config.TEXT_COLUMN,
            model.config.EDAD_COLUMN,
            model.config.NIVEL_COLUMN,
            model.config.DESEMPENO_COLUMN,
        ]
    return []


@app.route("/api/models", methods=["GET"])
def get_models():
    """Endpoint para obtener información de modelos disponibles"""
    models_info = []
    for name, model in models_cache.items():
        models_info.append(
            {
                "name": name,
                "type": model.model_type,
                "required_columns": get_required_columns(model),
                "num_classes": len(model.id2label),
            }
        )

    return jsonify({"success": True, "models": models_info, "total": len(models_info)})


@app.route("/api/upload", methods=["POST"])
def upload():
    try:
        model_name = request.form.get("model")
        file = request.files.get("file")

        if not model_name or model_name not in models_cache:
            return jsonify({"success": False, "error": "Modelo no válido"}), 400

        if not file:
            return (
                jsonify({"success": False, "error": "No se subió ningún archivo"}),
                400,
            )

        ext = Path(file.filename).suffix.lower()
        if ext not in ALLOWED_EXT:
            return (
                jsonify(
                    {
                        "success": False,
                        "error": f"Formato no permitido. Use: {', '.join(ALLOWED_EXT)}",
                    }
                ),
                400,
            )

        file_id = str(uuid.uuid4())
        save_path = UPLOAD_DIR / f"{file_id}{ext}"
        file.save(save_path)

        df = read_file_to_df(save_path, ext)

        # Validar formato estándar
        missing_template_cols = [c for c in TEMPLATE_COLUMNS if c not in df.columns]
        if missing_template_cols:
            return (
                jsonify(
                    {
                        "success": False,
                        "error": (
                            "El archivo no cumple con el formato esperado. "
                            f"Faltan columnas: {', '.join(missing_template_cols)}"
                        ),
                        "required_template_columns": TEMPLATE_COLUMNS,
                        "found": list(df.columns),
                    }
                ),
                400,
            )

        # Reordenar y quedarnos solo con las columnas de la plantilla
        df = df[TEMPLATE_COLUMNS].copy()

        # Validar columnas requeridas por el modelo
        model = models_cache[model_name]
        required_cols = get_required_columns(model)
        missing_cols = [col for col in required_cols if col not in df.columns]

        if missing_cols:
            return (
                jsonify(
                    {
                        "success": False,
                        "error": f"Faltan columnas requeridas: {', '.join(missing_cols)}",
                        "required": required_cols,
                        "found": list(df.columns),
                    }
                ),
                400,
            )

        files_cache[file_id] = {
            "df": df,
            "filename": file.filename,
            "ext": ext,
            "model": model_name,
        }

        return jsonify(
            {
                "success": True,
                "file_id": file_id,
                "filename": file.filename,
                "rows": len(df),
                "columns": list(df.columns),
                "preview": df_preview(df, n=20),
            }
        )

    except Exception as e:
        import traceback

        return (
            jsonify(
                {
                    "success": False,
                    "error": str(e),
                    "traceback": traceback.format_exc(),
                }
            ),
            500,
        )


@app.route("/api/process", methods=["POST"])
def process():
    try:
        data = request.get_json()
        file_id = data.get("file_id")
        threshold = float(data.get("threshold", 0.7))

        if file_id not in files_cache:
            return jsonify({"success": False, "error": "Archivo no encontrado"}), 404

        entry = files_cache[file_id]
        df = entry["df"].copy()
        model_name = entry["model"]
        model = models_cache[model_name]
        ext = entry["ext"]

        valid_rows = []
        invalid_rows = []

        # Validar SOLO columnas requeridas por el modelo
        for _, row in df.iterrows():
            ok, msg = model.validate_row(row)
            if ok:
                valid_rows.append(row)
            else:
                r = row.to_dict()
                r["observaciones"] = msg
                invalid_rows.append(r)

        valid_df = pd.DataFrame(valid_rows) if valid_rows else pd.DataFrame()
        invalid_df = pd.DataFrame(invalid_rows) if invalid_rows else pd.DataFrame()

        if not valid_df.empty:
            preds, confs = model.predict_df(valid_df)
            valid_df["prediccion"] = preds
            valid_df["confianza"] = confs
            valid_df["es_confiable"] = valid_df["confianza"] >= threshold

        base = Path(entry["filename"]).stem

        valid_path = VALID_DIR / f"{base}_valid_{file_id}{ext}"
        invalid_path = INVALID_DIR / f"{base}_invalid_{file_id}{ext}"

        # Archivos de válidos / inválidos completos
        if not valid_df.empty:
            save_file(valid_df, valid_path, ext)
        if not invalid_df.empty:
            save_file(invalid_df, invalid_path, ext)

        # Archivos de > umbral y < umbral
        high_path = None
        low_path = None

        if not valid_df.empty:
            high_df = valid_df[valid_df["es_confiable"]].copy()
            low_df = valid_df[~valid_df["es_confiable"]].copy()

            if not high_df.empty:
                high_path = VALID_DIR / f"{base}_high_{file_id}{ext}"
                save_file(high_df, high_path, ext)

            # low_df + filas invalidas
            if not low_df.empty or not invalid_df.empty:
                low_full = (
                    pd.concat([low_df, invalid_df], ignore_index=True)
                    if not invalid_df.empty
                    else low_df
                )
                low_path = INVALID_DIR / f"{base}_low_{file_id}{ext}"
                save_file(low_full, low_path, ext)

        # ==========================##
        # 📊 RESUMEN PARA GRÁFICOS  ##
        # ==========================##
        summary = {
            "by_year": {},
            "by_sex": {},
            "by_education": {},
            "by_category": {},
        }

        if not valid_df.empty:
            # año
            if "año" in valid_df.columns:
                counts = valid_df["año"].value_counts(dropna=True)
                summary["by_year"] = {
                    str(k): int(v) for k, v in counts.to_dict().items()
                }

            # sexo (label primero, luego código)
            sex_series = None
            if "p207_label" in valid_df.columns:
                sex_series = valid_df["p207_label"]
            elif "p207" in valid_df.columns:
                sex_series = valid_df["p207"].astype(str)

            if sex_series is not None:
                counts = sex_series.value_counts(dropna=True)
                summary["by_sex"] = {
                    str(k): int(v) for k, v in counts.to_dict().items()
                }

            # educación
            if "p301a_label" in valid_df.columns:
                counts = valid_df["p301a_label"].value_counts(dropna=True)
                summary["by_education"] = {
                    str(k): int(v) for k, v in counts.to_dict().items()
                }

            # categoría de clasificación
            if "prediccion" in valid_df.columns:
                counts = valid_df["prediccion"].value_counts(dropna=True)
                summary["by_category"] = {
                    str(k): int(v) for k, v in counts.to_dict().items()
                }

        return jsonify(
            {
                "success": True,
                "model_name": model_name,
                "model_type": model.model_type,
                "valid_rows": int(len(valid_df)),
                "invalid_rows": int(len(invalid_df)),
                "valid_file": valid_path.name if not valid_df.empty else None,
                "invalid_file": invalid_path.name if not invalid_df.empty else None,
                "high_file": high_path.name if high_path is not None else None,
                "low_file": low_path.name if low_path is not None else None,
                "valid_preview": df_preview(valid_df, n=20),
                "invalid_preview": df_preview(invalid_df, n=20),
                "summary": summary,
            }
        )

    except Exception as e:
        import traceback

        return (
            jsonify(
                {
                    "success": False,
                    "error": str(e),
                    "traceback": traceback.format_exc(),
                }
            ),
            500,
        )


# ---------------------------------------------------------------------
# ⭐ NUEVO ENDPOINT: PREDICCIÓN INDIVIDUAL
# ---------------------------------------------------------------------
# @app.route("/api/predict_single", methods=["POST"])
# def predict_single():
#     try:
#         data = request.get_json()
#         model_name = data.get("model")
#         features = data.get("features", {})  # Diccionario con txt505, p208a, etc.

#         if not model_name or model_name not in models_cache:
#             return jsonify({"success": False, "error": "Modelo no válido"}), 400

#         model = models_cache[model_name]

#         # 1. Preparar fila con defaults de plantilla para no romper validaciones
#         # Asumimos columnas mínimas que envia el front: txt505, p208a, p301a, p510
#         row_data = {
#             "txt505": features.get("txt505", ""),
#             "p208a": features.get("p208a", 0),
#             "p301a": features.get("p301a", 1),
#             "p507": features.get("p507", 1),  # <--- AGREGAR ESTA LÍNEA
#             "p510": features.get("p510", 1),
#             # Campos dummy para cumplir con TEMPLATE_COLUMNS si fuera necesario
#             "p207": 1,
#             "año": 2024,
#             "txt505b": "",
#             "txt506": "",
#         }

#         # Asegurar tipos numéricos
#         try:
#             row_data["p208a"] = int(row_data["p208a"])
#             row_data["p301a"] = int(row_data["p301a"])
#             row_data["p510"] = int(row_data["p510"])
#         except ValueError:
#             return (
#                 jsonify(
#                     {"success": False, "error": "Edad, Nivel o Desempeño deben ser números"}
#                 ),
#                 400,
#             )

#         # Mapear texto a la columna que espere el modelo (ej: 'texto_final')
#         text_col = model.config.TEXT_COLUMN
#         if text_col not in row_data:
#             row_data[text_col] = row_data["txt505"]

#         # Crear DF de una fila
#         df_single = pd.DataFrame([row_data])

#         # 2. Validar
#         ok, msg = model.validate_row(df_single.iloc[0])
#         if not ok:
#             return (
#                 jsonify({"success": False, "error": f"Datos incompletos: {msg}"}),
#                 400,
#             )

#         # 3. Predecir
#         preds, confs = model.predict_df(df_single)

#         # 4. Resultado
#         result = {
#             "prediccion": str(preds[0]),
#             "confianza": float(confs[0]),
#             "es_confiable": float(confs[0]) >= 0.7,  # Umbral hardcodeado o parametrizable
#         }

#         return jsonify({"success": True, "result": result})

#     except Exception as e:
#         import traceback

#         traceback.print_exc()
#         return jsonify({"success": False, "error": str(e)}), 500

@app.route("/api/predict_single", methods=["POST"])
def predict_single():
    try:
        data = request.get_json()
        model_name = data.get("model")
        features = data.get("features", {})  # Diccionario con txt505, p208a, etc.

        if not model_name or model_name not in models_cache:
            return jsonify({"success": False, "error": "Modelo no válido"}), 400

        model = models_cache[model_name]

        # 1. Preparar fila con defaults de plantilla
        # Se incluyen campos dummy para cumplir con la estructura que espera el modelo
        row_data = {
            "txt505": features.get("txt505", ""),
            "p208a": features.get("p208a", 0),
            "p301a": features.get("p301a", 1),
            "p507": features.get("p507", 1),  # CRÍTICO: Campo de desempeño/categoría
            "p510": features.get("p510", 1),  # Mantenido por compatibilidad
            # Campos dummy adicionales para estabilidad
            "p207": 1,
            "año": 2024,
            "txt505b": "",
            "txt506": "",
        }

        # 2. Asegurar tipos numéricos (Crucial para modelos PyTorch)
        try:
            row_data["p208a"] = int(row_data["p208a"])
            row_data["p301a"] = int(row_data["p301a"])
            row_data["p507"] = int(row_data["p507"]) # Asegurar conversión de p507
            row_data["p510"] = int(row_data["p510"])
        except ValueError:
            return (
                jsonify(
                    {"success": False, "error": "Edad, Nivel o Desempeño deben ser números válidos"}
                ),
                400,
            )

        # 3. Mapear texto a la columna específica que espere el modelo
        text_col = model.config.TEXT_COLUMN
        if text_col not in row_data:
            row_data[text_col] = row_data["txt505"]

        # 4. Crear DataFrame de una fila
        df_single = pd.DataFrame([row_data])

        # 5. Validar contra la lógica del modelo
        ok, msg = model.validate_row(df_single.iloc[0])
        if not ok:
            return (
                jsonify({"success": False, "error": f"Datos incompletos para el modelo: {msg}"}),
                400,
            )

        # 6. Predecir
        preds, confs = model.predict_df(df_single)

        # 7. Resultado JSON
        result = {
            "prediccion": str(preds[0]),
            "confianza": float(confs[0]),
            "es_confiable": float(confs[0]) >= 0.7,
        }

        return jsonify({"success": True, "result": result})

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/api/download_single", methods=["POST"])
def download_single():
    try:
        data = request.get_json()

        # 1. Obtener datos del frontend
        input_data = data.get("input_data", {})
        result_data = data.get("result_data", {})

        # 2. Crear fila base con las columnas de la plantilla (para mantener orden)
        # TEMPLATE_COLUMNS está definido al inicio de tu app.py
        row_data = {col: None for col in TEMPLATE_COLUMNS}

        # 3. Llenar con la información del formulario manual
        row_data["txt505"] = input_data.get("txt505", "")
        row_data["p208a"] = input_data.get("p208a", "")
        row_data["p301a"] = input_data.get("p301a", "")
        row_data["p507"] = input_data.get("p507", "")

        # Valores por defecto para contexto
        row_data["año"] = 2024

        # 4. Crear DataFrame
        df = pd.DataFrame([row_data])

        # 5. Agregar columnas de resultado (Predicción y Confianza)
        # Las ponemos al principio o final según prefieras, aquí se agregan al final
        df["PREDICCION_MODELO"] = result_data.get("prediccion", "")
        df["CONFIANZA_MODELO"] = result_data.get("confianza", 0)

        # 6. Generar Excel en memoria
        output = io.BytesIO()
        # Requiere openpyxl instalado (pip install openpyxl)
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name='Resultado_Manual')

        output.seek(0)

        filename = f"prediccion_manual_{uuid.uuid4().hex[:8]}.xlsx"

        return send_file(
            output,
            as_attachment=True,
            download_name=filename,
            mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/api/get_occupation_description", methods=["POST"])
def get_occupation_description():
    try:
        data = request.get_json()
        codigo_cno = str(data.get("codigo", "")).strip()

        if not codigo_cno:
            return jsonify({"success": False, "error": "Código CNO requerido"}), 400

        parquet_path = os.path.join(os.path.dirname(__file__), "DataChatbot.parquet")

        if not os.path.exists(parquet_path):
            return jsonify({"success": False, "error": "Archivo DataChatbot.parquet no encontrado"}), 404

        df = pd.read_parquet(parquet_path)
        resultado = df[df["Cod_Grupo_primario"] == codigo_cno]

        if resultado.empty:
            return jsonify({
                "success": True,
                "descripcion": None,
                "message": f"No se encontró descripción para el código {codigo_cno}"
            })

        descripcion = resultado.iloc[0]["Grupo_primario_label"]

        return jsonify({
            "success": True,
            "descripcion": str(descripcion),
            "codigo": codigo_cno
        })

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/api/template")
def api_template():
    """
    Devuelve una plantilla vacía con las columnas estándar.
    Soporta formatos: csv, xlsx, parquet, dta.
    """
    fmt = request.args.get("format", "csv").lower()
    df = pd.DataFrame(columns=TEMPLATE_COLUMNS)
    buf = io.BytesIO()

    if fmt == "csv":
        df.to_csv(buf, index=False, encoding="utf-8")
        buf.seek(0)
        return send_file(
            buf,
            as_attachment=True,
            download_name="plantilla_clasificador.csv",
            mimetype="text/csv",
        )

    if fmt in ["xlsx", "xls"]:
        df.to_excel(buf, index=False)
        buf.seek(0)
        return send_file(
            buf,
            as_attachment=True,
            download_name="plantilla_clasificador.xlsx",
            mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )

    if fmt == "parquet":
        tmp_path = PROCESSED_DIR / "plantilla_clasificador.parquet"
        df.to_parquet(tmp_path, index=False)
        return send_from_directory(
            PROCESSED_DIR, "plantilla_clasificador.parquet", as_attachment=True
        )

    if fmt == "dta":
        import pyreadstat

        tmp_path = PROCESSED_DIR / "plantilla_clasificador.dta"
        pyreadstat.write_dta(df, tmp_path)
        return send_from_directory(
            PROCESSED_DIR, "plantilla_clasificador.dta", as_attachment=True
        )

    return jsonify({"success": False, "error": f"Formato no soportado: {fmt}"}), 400


@app.route("/download/<kind>/<filename>")
def download(kind, filename):
    if kind == "valid":
        folder = VALID_DIR
    else:
        folder = INVALID_DIR
    return send_from_directory(folder, filename, as_attachment=True)


# =============================================================================
# 🌐 RUTAS FLASK (HEALTH & CHATBOT)
# =============================================================================


@app.route("/api/health", methods=["GET"])
def health():
    """Health check endpoint"""
    return jsonify(
        {
            "status": "ok",
            "models_loaded": len(models_cache),
            "models": list(models_cache.keys()),
            "chatbot_ready": CHATBOT_READY,
            "chatbot_error": CHATBOT_ERROR,
            "gemini_configured": bool(GEMINI_API_KEY),
        }
    )


@app.route("/api/chatbot", methods=["POST"])
def api_chatbot():
    """
    Endpoint REST para el chatbot CNO.
    Espera JSON:
    {
        "question": "...",
        "top_k": 10,
        "backend": "gemini"  # o "mistral"
    }
    """
    if not CHATBOT_READY:
        return (
            jsonify(
                {
                    "success": False,
                    "error": CHATBOT_ERROR
                    or "El chatbot no está listo en el backend.",
                }
            ),
            503,
        )

    data = request.get_json() or {}
    question = (data.get("question") or "").strip()
    top_k = int(data.get("top_k", 10))
    backend = data.get("backend", "gemini").lower()

    if not question:
        return jsonify({"success": False, "error": "La pregunta no puede estar vacía."}), 400

    if backend not in ["gemini", "mistral"]:
        return (
            jsonify(
                {
                    "success": False,
                    "error": f"Backend '{backend}' no soportado. Usa 'gemini' o 'mistral'.",
                }
            ),
            400,
        )

    if backend == "gemini" and not GEMINI_API_KEY:
        return jsonify({"success": False, "error": "Falta configurar la clave institucional de Gemini."}), 503

    try:
        answer = chatbot_responder(question, top_k=top_k, backend=backend)
        return jsonify({"success": True, "answer": answer, "backend_used": backend})
    except Exception as e:
        import traceback

        print(f"⚠️ Error en /api/chatbot: {e}")
        traceback.print_exc()
        return (
            jsonify(
                {
                    "success": False,
                    "error": str(e),
                    "backend_attempted": backend,
                }
            ),
            500,
        )


# =============================================================================
# 🏁 EJECUTAR SERVIDOR
# =============================================================================

init_chatbot()

if __name__ == "__main__":
    print("\n" + "=" * 80)
    print("🚀 SERVIDOR FLASK INICIANDO")
    print("=" * 80)
    print(f"\n📂 Directorio base: {BASE_DIR}")
    print(f"📂 Modelos en: {MODELS_DIR}")
    print(f"📂 Uploads en: {UPLOAD_DIR}")
    print(f"📂 Procesados en: {PROCESSED_DIR}")
    print(f"\n🔑 Gemini API Key configurada: {'✅ Sí' if GEMINI_API_KEY else '❌ No'}")

    if not GEMINI_API_KEY:
        print("   Para configurar la clave institucional, ejecuta configurar_gemini.py desde una terminal.")

    if not models_cache:
        print("⚠️  ADVERTENCIA: No se cargaron modelos")
        print(f"   Coloca tus modelos en: {MODELS_DIR}\n")

    if not CHATBOT_READY:
        print(f"⚠️ Chatbot NO listo: {CHATBOT_ERROR}")

    print()
    app.run(debug=os.getenv("FLASK_DEBUG", "0") == "1", host="0.0.0.0", port=5000)
