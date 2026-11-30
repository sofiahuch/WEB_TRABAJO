# Imagen base fijada (builds reproducibles). "slim" = Debian ligero, compatible con bcrypt.
FROM node:22-slim

ENV NODE_ENV=production
WORKDIR /app

# 1) Primero solo los manifiestos: la capa de dependencias se cachea si no cambian
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# 2) Después el código de la aplicación
COPY --chown=node:node . .

# Ejecutar como usuario sin privilegios (no root)
USER node

EXPOSE 3000

# Comprueba que la API responde
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
