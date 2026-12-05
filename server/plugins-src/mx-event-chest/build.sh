#!/usr/bin/env bash
# build.sh — compila MxEventChest con javac contra paper-api 26.3 (sin Gradle/Maven).
# Baja paper-api + sus deps de compilación si faltan en libs/. Sale con error
# ante cualquier warning (-Werror): el build limpio es el gate de la tarea 1.1.
set -euo pipefail
cd "$(dirname "$0")"

PAPER_VERSION="26.3.build.273-stable"
ADVENTURE_VERSION="5.2.0"
EXAMINATION_VERSION="1.3.0"
GUAVA_VERSION="33.6.0-jre"
BUNGEE_VERSION="1.21-R0.2-deprecated+build.21"
BUNGEE_URL_VERSION="1.21-R0.2-deprecated%2Bbuild.21"
mkdir -p libs

fetch() { # <url> <dest>
  if [ -f "$2" ]; then return 0; fi
  echo "descargando $2 ..."
  curl -fsSL --max-time 120 -o "$2.tmp" "$1"
  mv "$2.tmp" "$2"
}

fetch "https://repo.papermc.io/repository/maven-public/io/papermc/paper/paper-api/$PAPER_VERSION/paper-api-$PAPER_VERSION.jar" \
  "libs/paper-api-26.3.jar"
fetch "https://repo1.maven.org/maven2/net/kyori/adventure-api/$ADVENTURE_VERSION/adventure-api-$ADVENTURE_VERSION.jar" \
  "libs/adventure-api.jar"
fetch "https://repo1.maven.org/maven2/net/kyori/adventure-key/$ADVENTURE_VERSION/adventure-key-$ADVENTURE_VERSION.jar" \
  "libs/adventure-key.jar"
fetch "https://repo1.maven.org/maven2/net/kyori/adventure-text-serializer-legacy/$ADVENTURE_VERSION/adventure-text-serializer-legacy-$ADVENTURE_VERSION.jar" \
  "libs/adventure-text-serializer-legacy.jar"
fetch "https://repo1.maven.org/maven2/net/kyori/examination-api/$EXAMINATION_VERSION/examination-api-$EXAMINATION_VERSION.jar" \
  "libs/examination-api.jar"
fetch "https://repo1.maven.org/maven2/com/google/guava/guava/$GUAVA_VERSION/guava-$GUAVA_VERSION.jar" \
  "libs/guava.jar"
fetch "https://repo.papermc.io/repository/maven-public/net/md-5/bungeecord-chat/$BUNGEE_URL_VERSION/bungeecord-chat-$BUNGEE_VERSION.jar" \
  "libs/bungeecord-chat.jar"

CP="$(ls libs/*.jar | tr '\n' ':')"
rm -rf build
mkdir -p build
# Nota: libs/*.jar está gitignored; todo se reconstruye con este script.
javac -Xlint:all -Werror --release 25 -cp "$CP" -d build $(find src -name "*.java")
cp plugin.yml config.yml build/
rm -f mx-event-chest.jar
jar --create --file mx-event-chest.jar -C build .
echo "build OK: mx-event-chest.jar"
