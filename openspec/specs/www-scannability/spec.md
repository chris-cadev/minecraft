# www-scannability Specification

## Purpose

Organiza el contenido de las páginas públicas en niveles de lectura pensados para visitantes que escanean en lugar de leer: escaneo rápido, resumen y detalle con disclosure progresiva, sin eliminar secciones existentes.

## Requirements

### Requirement: Tres niveles de lectura sin eliminar secciones
The system SHALL organizar la landing en tres niveles — escaneo (Hero: `h1`, subtítulo de máximo 30 palabras y una acción primaria), resumen (lista de 3 pasos y datos clave) y detalle (pasos de la guía, normas y FAQ bajo `<details>` u orden colapsable) — y SHALL conservarse todas las secciones actuales de `/` sin mover su funcionalidad a otras rutas.

#### Scenario: Visitante que solo escanea encabezados
- **WHEN** un visitante lee únicamente el `h1`, los botones y los 3 pasos del Hero (patrón layer-cake)
- **THEN** en 10 segundos sabe qué es el server, cuál es la acción principal (`Pedir acceso`) y que existe una guía de entrada, sin haber leído párrafos

#### Scenario: Nadie pierde contenido
- **WHEN** se compara la lista de secciones de `/` antes y después del reencuadre
- **THEN** Directo, Servidores, Donar, Discord, guía, launchers, plugins, normas, FAQ y whitelist siguen presentes en la misma página y anclas

### Requirement: Entrada directa para quien ya tiene acceso
The system SHALL mostrar un bloque compacto `Entrada rápida` con la versión del server, las direcciones de cada mundo copiables y el recordatorio del comando `/register`, disponible para un visitante que ya está en la whitelist sin tener que leer los pasos de la guía.

#### Scenario: Regular ya apuntado conecta sin leer la guía
- **WHEN** un amigo que ya tiene acceso abre `/`
- **THEN** encuentra versión, dirección Java/Bedrock copiable y el recordatorio `/register` en un solo bloque, sin desplazarse por los pasos

#### Scenario: Sin servidores configurados
- **WHEN** no hay `SERVERS_JSON` configurado
- **THEN** el bloque `Entrada rápida` muestra el mismo tono de vacío que Servidores (`pregunta en Discord`) sin mostrar direcciones vacías ni contradecir la guía

### Requirement: Navegación de saltos dentro de la guía
The system SHALL presentar al inicio de la sección de la guía una barra compacta de saltos a Paso 0–4, Normas y FAQ con anclas existentes, preservando jerarquía de encabezados y foco del teclado.

#### Scenario: Salto por nombre de paso
- **WHEN** un visitante activa `Paso 3` en la barra de saltos
- **THEN** la página se desplaza a ese paso sin recarga, y el enlace recibe foco o la región anuncia su destino para tecnología de apoyo

### Requirement: Palabras informativas al inicio de encabezados y labels
The system SHALL iniciar los labels visibles de enlaces, botones y encabezados de navegación con la palabra de mayor carga informativa (`Entrar`, `Acceso`, `Mundos`, `Discord`), y SHALL NOT depender de verbos genéricos (`Empezar`, `Ayuda`, `Ver más`) como única señal del destino.

#### Scenario: Escaneo de las primeras dos palabras
- **WHEN** un visitante escanea solo las primeras dos palabras de cada enlace del Header, Footer y 404
- **THEN** puede predecir correctamente a qué sección lleva cada uno (scent de información)

#### Scenario: Title de la landing coherente con el reencuadre
- **WHEN** un buscador o preview de Discord/WhatsApp muestra `/`
- **THEN** el `<title>` y la `description` usan la familia `entrar a nuestros mundos` en lugar de `Cómo jugar con nosotros`
