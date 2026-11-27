FROM node:20-alpine

WORKDIR /app

# Copy package descriptors first for Docker layer caching
COPY package*.json ./

# Install only production dependencies
RUN npm install --omit=dev

# Copy the rest of the application
COPY . .

# Ensure data directory exists
RUN mkdir -p /app/data

EXPOSE 3000

# Docker healthcheck using node fetch (curl is absent in alpine)
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.PORT || 3000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server/index.js"]
