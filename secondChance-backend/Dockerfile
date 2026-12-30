FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY app.js logger.js ./
COPY models ./models
COPY middleware ./middleware
COPY services ./services
COPY routes ./routes
COPY util ./util
COPY public ./public

RUN mkdir -p /app/public/images/uploads \
  && addgroup -S appgroup \
  && adduser -S appuser -G appgroup \
  && chown -R appuser:appgroup /app/public

USER appuser

ENV NODE_ENV=production
ENV PORT=3060

EXPOSE 3060

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3060/health || exit 1

CMD ["node", "app.js"]
