FROM python:3.12-slim

# Dependencias del sistema necesarias para PyTorch, NumPy, etc.
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    build-essential \
    wget \
    curl \
    libssl-dev \
    libffi-dev \
    libglib2.0-0 \
    libgl1 \
    && rm -rf /var/lib/apt/lists/*

# Directorio de trabajo
WORKDIR /app

# Copiamos primero requirements para aprovechar la cache
COPY requirements.txt .

# Actualizamos herramientas base de Python
RUN pip install --upgrade pip setuptools wheel

# Instalamos dependencias de Python
RUN pip install --no-cache-dir -r requirements.txt

# Copiamos el resto del backend (incluye app.py, modelos, etc.)
COPY . .

# Asegúrate que en app.py tu Flask corra en host 0.0.0.0 y puerto 5000, por ej:
# app.run(host="0.0.0.0", port=5000)

EXPOSE 5000

CMD ["python", "app.py"]
