FROM node:24-alpine AS frontend-assets

WORKDIR /build

COPY package.json package-lock.json ./
RUN npm ci

COPY tailwind.config.js index.html ./
COPY src/ ./src/
COPY js/ ./js/
RUN npm run build:css

FROM nginx:stable-alpine

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY index.html style.css /usr/share/nginx/html/
COPY js/ /usr/share/nginx/html/js/
COPY assets/ /usr/share/nginx/html/assets/
RUN mkdir -p /usr/share/nginx/html/vendor
COPY --from=frontend-assets /build/tailwind.generated.css /usr/share/nginx/html/
COPY --from=frontend-assets /build/node_modules/chart.js/dist/chart.umd.js /usr/share/nginx/html/vendor/
COPY --from=frontend-assets /build/node_modules/chartjs-plugin-datalabels/dist/chartjs-plugin-datalabels.min.js /usr/share/nginx/html/vendor/
