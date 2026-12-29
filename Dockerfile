# Build the browser bundle natively. The runtime dependency (ws) is pure JS.
FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --omit=dev --no-audit --no-fund
COPY *.js *.css page.html features.json version.json CHANGELOG.md ./
COPY portraits/ ./portraits/
COPY sounds/ ./sounds/
COPY snake.webp ./
RUN node build.js

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=4173
COPY --from=build /app/index.html /app/server.js /app/features.json /app/protocol.js /app/race.js /app/room-life.js /app/series.js ./
COPY --from=build /app/node_modules/ws ./node_modules/ws
USER 1000:1000
EXPOSE 4173
CMD ["node", "server.js"]
