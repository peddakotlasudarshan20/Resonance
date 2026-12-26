# The API as Vercel runs it, and any other container host can. Build from this folder: docker build -t resonance-api .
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
# Serial collector and one compiler tier: a quick start matters more here than peak speed, because the service sleeps when idle.
CMD ["java", "-XX:MaxRAMPercentage=65", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-jar", "app.jar"]
