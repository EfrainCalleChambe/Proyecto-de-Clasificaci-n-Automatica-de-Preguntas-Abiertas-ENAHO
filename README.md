# Clasificador de ocupaciones CNO-2015

Aplicación del proyecto ENAHO para clasificar ocupaciones de forma individual o por archivo. Incluye una interfaz Next.js, una API Flask y un asistente que consulta la base CNO-2015. La sección del proyecto explica el entrenamiento de los clasificadores y la construcción del chatbot.

## Estructura

- `frontend/`: interfaz y dashboard.
- `backend/`: API, plantillas y base CNO del chatbot (`DataChatbot.parquet`).
- `backend/models/`: modelos entrenados para inferencia. Se distribuyen por separado y **no están en Git**.

## Preparación local

Se necesita Node.js para el frontend y Python 3.12 para el backend. En PowerShell:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python configurar_gemini.py
python app.py
```

`configurar_gemini.py` solicita la clave en la terminal sin mostrarla y la guarda en `backend/.env`. Reinicia el backend tras cambiarla. La variable de entorno `GEMINI_API_KEY`, si ya existe, tiene prioridad sobre el archivo. La clave es compartida por el servidor; **nunca debe ir en el frontend ni en una variable `NEXT_PUBLIC_*`**.

En otra terminal:

```powershell
cd frontend
Copy-Item .env.example .env.local
npm ci
npm run dev
```

Abre `http://localhost:3000`. La URL del backend se configura con `NEXT_PUBLIC_API_URL` en `frontend/.env.local`; el valor de ejemplo es `http://localhost:5000`. Para alojar el frontend en otro equipo, cambia esa URL por una dirección accesible desde el navegador y configura el origen permitido en Flask.

## Modelos fuera de Git

Después de clonar, coloca las carpetas completas `BERTIN`, `BETO` y `BETO-C` dentro de `backend/models/`, conservando los archivos de pesos, configuración, tokenizador y `artifacts.pkl` de cada una. Obtén estos archivos del almacenamiento autorizado del proyecto. El backend busca los modelos al iniciar; sin ellos, la clasificación no estará disponible.

El chatbot usa `backend/DataChatbot.parquet`, incluido en el repositorio con autorización del proyecto. Su primera ejecución también puede descargar `sentence-transformers/paraphrase-multilingual-mpnet-base-v2` y generar `cno_embeddings.npy` y `cno_faiss.index` localmente. Estos índices derivados se ignoran en Git.

## Archivos excluidos

Los archivos `.env`, las dependencias instaladas, los modelos, las cargas de usuarios (`backend/uploads/`), los resultados procesados y las cachés están excluidos de Git. Los Dockerfiles se conservan para crear imágenes cuando se disponga de los modelos y de la configuración de despliegue. No incluyas claves en imágenes Docker ni en archivos públicos.

Este repositorio no incluye una licencia de reutilización. Antes de añadir datos o artefactos nuevos a un repositorio público, verifica su autorización de publicación.
