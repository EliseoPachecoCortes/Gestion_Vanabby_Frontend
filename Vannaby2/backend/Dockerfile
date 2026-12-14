FROM docker.io/library/maven:3.9-eclipse-temurin-21 AS compilacion

WORKDIR /app

COPY pom.xml .
COPY src/ src/

RUN mvn -B compile dependency:copy-dependencies -DincludeScope=runtime

FROM docker.io/library/eclipse-temurin:21-jre

WORKDIR /app

COPY --from=compilacion /app/target/classes ./classes
COPY --from=compilacion /app/target/dependency ./lib
COPY uploads/ uploads/

ENV HTTP_BIND=0.0.0.0

EXPOSE 8083

CMD ["java", "-cp", "classes:lib/*", "Servidor"]
