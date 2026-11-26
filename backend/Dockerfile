FROM node:22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --chown=node:node src ./src
COPY --chown=node:node data ./data
USER node
ENV PORT=8080
EXPOSE 8080
CMD ["node", "src/server.js"]
