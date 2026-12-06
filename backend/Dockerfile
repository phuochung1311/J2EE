# ---------- Giai đoạn 1: build file jar bằng Maven ----------
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /src
# Tải thư viện trước (được cache, lần build sau nhanh hơn nếu pom.xml không đổi)
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
# Test đã chạy riêng bằng "mvnw test"; ở đây chỉ đóng gói
RUN mvn -q -B package -DskipTests

# ---------- Giai đoạn 2: image chạy, chỉ có JRE + file jar ----------
FROM eclipse-temurin:17-jre
WORKDIR /app
ENV TZ=Asia/Ho_Chi_Minh
COPY --from=build /src/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
