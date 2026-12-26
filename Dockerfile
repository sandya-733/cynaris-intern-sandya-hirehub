# One image that serves the API and the built React app (used for deployment, e.g. Render)
FROM node:22-alpine AS client
WORKDIR /client
COPY client/package*.json ./
RUN npm install
COPY client .
RUN npm run build

FROM node:22-alpine
WORKDIR /app/server
COPY server/package*.json ./
RUN npm install --omit=dev
COPY server .
COPY --from=client /client/dist /app/client/dist
CMD ["node", "index.js"]
