FROM node:22-alpine

ENV NODE_ENV=production
ENV PORT=5000

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --chown=node:node src ./src
COPY --chown=node:node scripts ./scripts
RUN mkdir -p reports && chown node:node reports

USER node

EXPOSE 5000

CMD ["node", "src/server.js"]
