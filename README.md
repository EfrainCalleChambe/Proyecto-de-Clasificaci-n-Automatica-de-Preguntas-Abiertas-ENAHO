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

## Demo pública en GitHub Pages

La demo reutiliza el frontend de este repositorio. El workflow [`.github/workflows/demo-pages.yml`](.github/workflows/demo-pages.yml) construye una exportación estática de Next.js y la publica desde GitHub Actions. En **Settings → Pages → Build and deployment**, selecciona **GitHub Actions** como origen para activar el despliegue. La URL prevista es `https://efraincallechambe.github.io/Proyecto-de-Clasificaci-n-Automatica-de-Preguntas-Abiertas-ENAHO/`.

La demo funciona sin Flask ni clave Gemini: consulta una copia estática de la base CNO y muestra clasificaciones **ilustrativas**, no inferencias de BERTIN, BETO o BETO-C. Permite ingreso manual, búsqueda en el asistente CNO, carga y validación de CSV/Excel propios, filtros, gráficos y descargas. Los archivos propios se procesan en el navegador y no se envían a un servidor. Parquet y Stata se recorren con ejemplos sintéticos precargados. Los porcentajes de coincidencia tampoco son medidas de confianza de los modelos.

Para probar la compilación de la demo localmente en PowerShell:

```powershell
cd frontend
$env:NEXT_PUBLIC_DEMO_MODE = "true"
npm ci
npm run build
```

La salida estática se genera en `frontend/.next-demo/`. Para volver a la aplicación real en la misma terminal, elimina la variable con `Remove-Item Env:NEXT_PUBLIC_DEMO_MODE` antes de ejecutar `npm run dev`.

Para revisar la exportación con la misma ruta que tendrá en Pages, vuelve a la raíz del repositorio y ejecuta `python frontend/scripts/preview_pages.py`. Abre la dirección local que muestra el servidor.
