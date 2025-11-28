# --- Etapa 1: Construcción (Builder) ---
# Usamos una imagen de Node.js para construir el proyecto de React.
# 'alpine' es una versión ligera, ideal para mantener el tamaño bajo.
FROM node:18-alpine AS builder

# Establecemos el directorio de trabajo dentro del contenedor.
WORKDIR /app

# Copiamos package.json y package-lock.json (si existe) para instalar dependencias.
# Hacemos esto primero para aprovechar el caché de capas de Docker.
COPY package*.json ./

# Instalamos todas las dependencias necesarias para la construcción.
RUN npm install

# Copiamos el resto del código fuente del proyecto.
COPY . .

# Ejecutamos el script de construcción de Vite. Esto creará la carpeta /dist.
RUN npm run build

# --- Etapa 2: Producción (Production) ---
# Usamos una imagen de Nginx muy ligera para servir los archivos estáticos.
FROM nginx:stable-alpine

# Copiamos los archivos estáticos generados en la etapa de construcción
# desde la carpeta /app/dist del builder a la carpeta de Nginx que sirve contenido web.
COPY --from=builder /app/dist /usr/share/nginx/html

# Exponemos el puerto 80, que es el puerto por defecto de Nginx.
EXPOSE 80

# El comando por defecto de la imagen de Nginx se encargará de iniciar el servidor.