# ============================
#   STAGE 1 — BUILD
# ============================
FROM node:20-slim AS build

# Crear directorio de trabajo
WORKDIR /app

# Copiamos solo package.json y lock para aprovechar cache
COPY package*.json ./

# Instalamos dependencias (más estable que Alpine)
RUN npm install

# Copiamos todo el frontend
COPY . .

# Build de producción (Next.js 16)
RUN npm run build


# ============================
#   STAGE 2 — RUNTIME
# ============================
FROM node:20-slim AS production

WORKDIR /app

# Copiamos el build completo desde la etapa anterior
COPY --from=build /app ./

# Variables de entorno para Next.js
ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

# Iniciar Next en modo producción
CMD ["npm", "run", "start"]
