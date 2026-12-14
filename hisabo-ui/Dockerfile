
# Stage 1: Build Angular application
FROM node:22-alpine AS build

WORKDIR /app

# Copy dependency files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy application source
COPY . .

# Build Angular application
RUN npm run build

# Stage 2: Serve using Nginx
FROM nginx:alpine

# Copy Angular build output
COPY --from=build /app/dist/hisabo-ui/browser /usr/share/nginx/html

# Copy Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
