# The API as Render runs it. Build from this folder: docker build -t resonance-api .
FROM eclipse-temurin:25-jdk AS build
WORKDIR /src
COPY gradlew settings.gradle.kts build.gradle.kts ./
COPY gradle gradle
# A checkout on Windows can give the wrapper line endings that sh refuses.
RUN sed -i 's/\r$//' gradlew && chmod +x gradlew && ./gradlew dependencies --configuration runtimeClasspath --console=plain -q > /dev/null
COPY src src
RUN ./gradlew bootJar --console=plain -q

FROM eclipse-temurin:25-jre
WORKDIR /app
RUN useradd --system resonance
COPY --from=build /src/build/libs/*.jar app.jar
USER resonance
EXPOSE 8080
# Render hands over the database in parts; the driver wants one address. An explicit DATABASE_URL wins.
CMD ["sh", "-c", "export DATABASE_URL=\"${DATABASE_URL:-jdbc:postgresql://$DB_HOST:$DB_PORT/$DB_NAME}\"; exec java -XX:MaxRAMPercentage=65 -XX:+UseSerialGC -jar app.jar"]
