# Use official Playwright image (Node + Chromium + all deps)
FROM mcr.microsoft.com/playwright:v1.44.1-jammy

# Create app directory
WORKDIR /app

# Copy package files first (better layer cache)
COPY package*.json ./

# Install only production deps
RUN npm install --production

# Copy the rest of the project
COPY . .

# Expose API port
EXPOSE 3000

# Start the API server
CMD ["node", "server.js"]
