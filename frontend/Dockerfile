# --- Estágio 1: Build da Aplicação ---
FROM node:22-alpine AS builder

# 1. Declare o ARG que virá do Easypanel
ARG VITE_API_URL

# 2. Defina a ENV var para que o build do Vite possa acessá-la
ENV VITE_API_URL=$VITE_API_URL

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .

# 3. Agora o 'npm run build' vai "queimar" a URL correta no código
RUN npm run build

# --- Estágio 2: Servidor de Produção ---
FROM nginx:stable-alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d

# O resto do seu Dockerfile estava perfeito
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]