#!/usr/bin/env bash
# build.sh — compila MxTributes con javac contra paper-api 26.3 (sin Gradle/Maven).
# Reusa libs de mx-event-chest si existen. DecentHolograms se usa SOLO por
# reflexion (HoloBridge), asi que no es dependencia dura de compilacion; el pin
# DECENTHOLOGRAMS_VERSION documenta la version probada en deploy.
set -euo pipefail
cd "$(dirname "$0")"

PAPER_VERSION="26.3.build.273-stable"
ADVENTURE_VERSION="5.2.0"
EXAMINATION_VERSION="1.3.0"
GUAVA_VERSION="33.6.0-jre"
BUNGEE_VERSION="1.21-R0.2-deprecated+build.21"
BUNGEE_URL_VERSION="1.21-R0.2-deprecated%2Bbuild.21"
# Pin probado de DecentHolograms para deploy (GAMEPLAY_PLUGINS pair).
DECENTHOLOGRAMS_VERSION="2.10.2"
mkdir -p libs

fetch() { # <url> <dest>
  if [ -f "$2" ]; then return 0; fi
  echo "descargando $2 ..."
  curl -fsSL --max-time 120 -o "$2.tmp" "$1"
  mv "$2.tmp" "$2"
}

# Reusa lo ya bajado por mx-event-chest para no duplicar.
if [ -d ../mx-event-chest/libs ]; then
  cp -n ../mx-event-chest/libs/*.jar libs/ 2>/dev/null || true
fi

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
javac -Xlint:all -Werror --release 21 -cp "$CP" -d build $(find src -name "*.java")
cp plugin.yml config.yml build/
rm -f mx-tributes.jar
jar --create --file mx-tributes.jar -C build .
echo "build OK: mx-tributes.jar (DH pin $DECENTHOLOGRAMS_VERSION, via reflexion)"
# Test de logica pura (sin Bukkit): compila y corre LogicTest contra build/.
java -cp build mx.cadev.tributes.LogicTest
