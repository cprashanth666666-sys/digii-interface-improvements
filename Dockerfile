# Website for the student portal prototype.
# Stage 1 builds the prototype and the Vite + Tailwind site; stage 2 serves the static files with nginx.
FROM node:22.12.0-alpine AS build
WORKDIR /app
COPY prototypes/help-centre-app/build.mjs prototypes/help-centre-app/index.html ./prototypes/help-centre-app/
COPY prototypes/help-centre-app/src ./prototypes/help-centre-app/src
COPY prototypes/help-centre-app/data ./prototypes/help-centre-app/data
COPY site/package.json site/package-lock.json ./site/
RUN cd site && npm ci --no-audit --no-fund
COPY site ./site
RUN cd site && npm run build

FROM nginx:1.27.3-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/site/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
