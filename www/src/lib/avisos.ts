// Aviso de la contraseña visible al teclear (change add-password-visibility-warning).
// Fuente única del copy: lo consumen el componente de la guía (paso 4), el listado de
// mundos (nota de conexión directa) y la FAQ (dos respuestas). Si cambia la redacción,
// cambia aquí y las tres apariciones siguen afirmando lo mismo.
//
// Por qué existe: el control `minecraft:text` de los diálogos (1.21.6 → 26.3) no tiene
// opción de máscara y AuthMe 6.0.1 tampoco expone ninguna, así que la contraseña se ve
// en pantalla mientras se escribe —en la ventana, en el formulario de Bedrock y en el
// chat. No hay arreglo server-side posible, así que el sitio lo dice.
//
// Reglas del copy (ver specs/www-login-guidance/spec.md): sin promesas de que el campo
// se esconde o de que la contraseña viaja a salvo, sin mods ni opciones del server como
// solución, tuteo casual sin trato formal, y una redacción que sirva igual
// para Java, Bedrock y móvil.

// Cláusula mínima, sin pronombre: va pegada a cada instrucción donde se teclea
// (párrafo introductorio del paso, camino 4A de la ventana y camino 4B del chat).
export const CLAUSULA_CAMINOS = 'se ve mientras tecleas';

// Bloque `.aviso` del paso 4: el único lugar con espacio para el "qué hacer"
// (cubrir/teclear aparte si hay pantalla de por medio, reset por Discord si alguien la leyó).
export const AVISO_CONTRASENA_VISIBLE =
  `Ojo con la pantalla: Minecraft no trae un campo que oculte tu contraseña, así que ${CLAUSULA_CAMINOS}, te salga ventana, formulario de Bedrock o el chat. ` +
  'Si transmites, grabas o hay alguien detrás de ti, cubre tu pantalla o tecla aparte antes de escribirla. ' +
  'Quédate tranqui: el comando no sale en el chat del mundo, lo que se ve es tu pantalla. ' +
  '¿Alguien la alcanzó a leer? Pide reset en Discord y no crees otra cuenta.';

// Línea corta para los puntos que solo recuerdan el comando (nota de conexión y FAQ):
// los mismos hechos, en una oración.
export const AVISO_CORTO =
  `Ojo: la contraseña ${CLAUSULA_CAMINOS} (Minecraft no trae campo oculto) y no sale en el chat del mundo; si alguien la leyó en tu pantalla, pide reset en Discord.`;
