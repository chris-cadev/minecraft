# www-login-guidance Specification

## Purpose

Fija lo que el sitio público le debe decir a un jugador sobre teclear su contraseña: que el texto se ve en pantalla, que eso no se puede ocultar en Minecraft, qué hacer al respecto y que aplica igual en Java, Bedrock y móvil.

## Requirements

### Requirement: Aviso de texto visible en el paso de la contraseña
El sitio SHALL advertir al jugador, dentro del paso donde crea o teclea su contraseña, que Minecraft muestra los caracteres en pantalla mientras escribe y que no hay forma de ocultarlos; el aviso queda al mismo nivel de lectura que las instrucciones del paso, sin que haya que expandir nada.

#### Scenario: Aviso dentro del paso, sin interacción
- **WHEN** un visitante abre la portada y llega al paso de crear su contraseña
- **THEN** ve la advertencia junto a las instrucciones, sin expandir un detalle, sin clic y sin tener que bajar a la FAQ

#### Scenario: Los dos caminos del paso
- **WHEN** un visitante lee el camino de la ventana de registro y el camino del chat
- **THEN** ambos le dicen que lo que teclea se ve en pantalla, no solo uno de los dos

#### Scenario: La captura coincide con el aviso
- **WHEN** un visitante ve la captura del formulario de registro de ese paso
- **THEN** su descripción acompaña el punto (el texto se ve mientras se escribe) en lugar de insinuar un campo oculto

### Requirement: Riesgo descrito como exposición de la pantalla
La advertencia SHALL describir el riesgo como exposición de lo que otros ven en la pantalla de quien teclea y SHALL aclarar que el comando no se difunde en el chat del mundo; MUST NO afirmar que el campo se oculta, que nadie más puede leerla, que hay una opción del server para ocultarla o que hace falta instalar algo para estar cubierto.

#### Scenario: Transmisión y pantalla compartida nombradas
- **WHEN** un visitante que transmite en vivo, graba o comparte pantalla lee el aviso
- **THEN** entiende que quien ve su pantalla ve su contraseña y que esto pasa aunque nadie más en el mundo la reciba

#### Scenario: El comando no se envía al chat
- **WHEN** un visitante lee el aviso o su versión corta
- **THEN** aparece claro que lo que teclea en el chat no lo ven los demás jugadores, así que el riesgo es su pantalla

#### Scenario: Sin promesas falsas ni opción inexistente
- **WHEN** se revisa el copy del aviso en el HTML renderizado
- **THEN** no contiene ninguna afirmación de que el campo queda oculto o cifrado, ni ofrece una opción de servidor o un mod como solución

### Requirement: Qué hacer antes y después de exponerla
El aviso SHALL decir qué hacer: una acción concreta antes de teclear cuando hay pantalla de por medio, y qué hacer si alguien ya la vio, sin pedirle al jugador que instale nada ni que espere un cambio del server.

#### Scenario: Acción antes de teclear
- **WHEN** un visitante está a punto de teclear mientras comparte pantalla o está en un lugar con gente alrededor
- **THEN** el aviso le da una acción inmediata (cubrir o teclear aparte, cortar la transmisión un momento) escrita en imperativo corto

#### Scenario: Acción si alguien la alcanzó a ver
- **WHEN** un jugador cree que alguien leyó su contraseña
- **THEN** el aviso lo manda a pedir el reset por Discord y refuerza que no cree otra cuenta con otro nick

#### Scenario: Sin culpabilizar
- **WHEN** un jugador ya tecleó su contraseña en un stream o una llamada
- **THEN** el copy lo trata como cosa normal de la banda y no lo regaña ni usa lenguaje de alarma

### Requirement: Versión corta en los otros puntos del comando
La misma información, condensada a una línea, SHALL aparecer en los otros dos lugares donde el sitio muestra el comando de entrada: el bloque de conexión directa para quien ya tiene acceso y la FAQ que explica por qué no puede moverse al entrar o cómo recuperar la cuenta.

#### Scenario: Entrada directa sin leer la guía
- **WHEN** un amigo ya whitelisteado usa el bloque de conexión directa y ve el recordatorio del comando
- **THEN** lee ahí mismo una línea que resume que la contraseña se ve en pantalla

#### Scenario: FAQ del login y de la contraseña
- **WHEN** un visitante busca en la FAQ por qué no puede moverse al entrar o qué hacer si olvidó su contraseña
- **THEN** la respuesta incluye el dato de que el texto se ve mientras teclea, sin contradecir al aviso del paso

#### Scenario: Hechos consistentes entre largos
- **WHEN** se comparan la versión larga del paso y las versiones cortas del bloque y la FAQ
- **THEN** las tres afirman lo mismo (se ve en pantalla, no se difunde en el chat, se pide reset por Discord) y ninguna promete más seguridad

### Requirement: Copy que aplica a Java, Bedrock y móvil
El aviso SHALL redactarse de forma que aplique al formulario gráfico, al formulario de Bedrock y al chat por igual, sin depender solo de la palabra "ventana" ni del camino que no sale en algunos móviles.

#### Scenario: Jugador de Bedrock o móvil
- **WHEN** un visitante que juega en Bedrock o en el teléfono lee el paso o su versión corta
- **THEN** entiende que la advertencia aplica a su pantalla, aunque a él le salga formulario en vez de ventana

#### Scenario: Camino de chat sin ventana
- **WHEN** un jugador nunca recibe la ventana y entra solo por chat
- **THEN** sigue recibiendo la advertencia, porque el texto no cuelga únicamente del camino gráfico

#### Scenario: Un solo texto, sin bifurcación
- **WHEN** se revisa cómo está escrito el aviso
- **THEN** existe una sola redacción que sirve para las dos ediciones, no una copia por edición que haya que mantener sincronizada

### Requirement: Aviso con el estilo y tono existentes
El aviso SHALL reutilizar el patrón visual de avisos ya presente en la guía y el tono casual de tuteo del sitio, con frases cortas, sin tokens de color nuevos y legible en un viewport angosto.

#### Scenario: Tono de la banda, sin ustedeo ni alarma
- **WHEN** se revisa el copy del aviso
- **THEN** usa tuteo casual del sitio, sin "usted", "deberá" ni "se recomienda", sin MAYÚSCULAS de alarma y con una idea por frase

#### Scenario: Sin estilo nuevo
- **WHEN** se revisa el marcado y el CSS del bloque
- **THEN** el aviso se ve como los avisos existentes de la guía y no introduce colores, radios o tipografías fuera de los tokens ya usados

#### Scenario: Ancho angosto
- **WHEN** la sección se ve a 390px de ancho
- **THEN** el aviso se completa sin cortar la dirección del mundo, sin solaparse con el botón de copiar y sin scroll horizontal de página
