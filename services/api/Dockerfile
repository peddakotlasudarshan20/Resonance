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
COPY --from=build /src/build/libs/*.jar resonance.jar
# Spread out, so the classes can be prepared in advance. The practice run stops at the missing database, after loading most of them.
# Its Java options must stay the same as those of the real run below.
RUN java -Djarmode=tools -jar resonance.jar extract --destination run && rm resonance.jar && cd run \
 && (SPRING_DATASOURCE_HIKARI_CONNECTION_TIMEOUT=1000 java -XX:AOTCacheOutput=resonance.aot -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -jar resonance.jar > /dev/null 2>&1 || true) \
 && test -s resonance.aot
WORKDIR /app/run
USER resonance
EXPOSE 8080
# Serial collector and one compiler tier: a quick start matters more here than peak speed, because the service sleeps when idle.
CMD ["java", "-XX:AOTCache=resonance.aot", "-XX:MaxRAMPercentage=65", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-jar", "resonance.jar"]
