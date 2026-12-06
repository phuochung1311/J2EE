# ---------- Giai đoạn 1: build React bằng Vite ----------
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
# package-lock.json tạo trên Windows đôi khi thiếu gói rollup cho Linux: khi đó cài lại từ package.json
RUN npm ci --no-audit --no-fund || (rm -f package-lock.json && npm install --no-audit --no-fund)
COPY . .
# Địa chỉ API được "đóng" vào file JS lúc build (trình duyệt gọi thẳng backend)
ARG VITE_API_URL=http://localhost:8080/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---------- Giai đoạn 2: nginx phục vụ file tĩnh ----------
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
