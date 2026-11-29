# Qué hace cada pantalla

Guía corta de la aplicación, para alguien que la abre por primera vez.

**Qué es.** Una herramienta web donde subís una canción y te dice a cuál de dos mundos se parece: el que premia la Academia del Grammy y el que triunfa en el ranking de Billboard. No predice si vas a ganar un premio ni si vas a ser un éxito. Te dice dónde estás parado.

**Cómo abrirla.** Doble clic en `index.html`. No necesita servidor ni instalar nada.

---

## El recorrido, pantalla por pantalla

### 1 · Ingresar

El logo, un botón y, alrededor, una galaxia de canciones que gira despacio.

Cada punto es una canción real de la base: **azul si fue nominada al Grammy, ámbar si entró al Hot 100**, gris si no logró ninguna de las dos. Si pasás el mouse por un punto, te dice qué canción es. Con el botón "Activar sonido" suena una melodía lenta: una nota por vez, a ritmo parejo, y cada nota enciende una canción.

Esos dos colores son el código de toda la app: **azul es prestigio, ámbar es popularidad.** Aparecen acá para que el ojo ya los reconozca cuando los vuelva a ver.

### 2 · Los dos mundos

Antes de pedirte nada, te mostramos qué vamos a medir.

Dos pilas de tarjetas. A la izquierda, un video de cada mundo: un teatro con una cantante sola para el prestigio y un estadio lleno para la popularidad. A la derecha, el texto: lo que premia la Academia —más largo, menos enérgico, más acústico— y lo que escucha el público —más corto, más fuerte, más enérgico—, cada uno con tres canciones de ejemplo que vas a reconocer.

**Tocá la tarjeta de atrás** y ese mundo pasa adelante en las dos pilas a la vez. Abajo, en una línea, lo que la herramienta no hace, y el botón para seguir.

### 3 · Crear cuenta

Dos campos: cómo querés que te llamemos y tu email. Sirve para guardar tus canciones en el historial. Alrededor del formulario siguen girando las canciones de la portada, para que la pantalla no quede en blanco.

**El email se revisa.** Si le falta la @ o el dominio, la pantalla lo dice abajo del campo. Si el dominio parece mal tipeado (*gmial.com*), te sugiere el correcto. Si ya tenés cuenta, tocás "Entrar" y alcanza con el email.

**Y se verifica.** Al crear la cuenta te llega al mail un código de 6 números, que vence en 10 minutos. Lo escribís y la cuenta queda creada. Si no te llegó, podés pedir otro o cambiar el email.

La cuenta y el historial se guardan **en este navegador**: desde otra computadora no aparecen.

No te pedimos el género ni a qué te dedicás, y está dicho en la pantalla: el análisis mide solo cómo suena la canción, así que esos datos no cambiarían el resultado.

### 4 · Subir la canción

Arrastrás un archivo o elegís una canción que ya analizamos.

Puede ser un demo sin publicar.

Si en vez de subir algo preferís probar con una canción conocida, el buscador tiene las que ya analizamos. Son todas **del 2000 en adelante**, que es la ventana con la que trabaja la herramienta.

Toda la pantalla se ve de una vez, sin bajar. A la derecha, el recuadro para arrastrar el archivo, que es lo más grande, y el buscador. A la izquierda, el proceso en tres pasos, para que sepas qué va a pasar: medimos 10 rasgos del sonido con ReccoBeats y Essentia, calculamos los dos puntajes con su margen, y te mostramos qué suma y qué resta en cada uno.

### 5 · Resultado

La pantalla principal.

**Los dos puntajes**, cada uno con su margen de error. El margen no es un detalle: con 202 canciones premiadas, el puntaje de prestigio es una estimación y la app lo dice.

**El mapa**, que ocupa la mayor parte de la pantalla, con un título que es una pregunta: *¿Tu canción suena más a premio o a hit?* Muestra tu canción entre **100 canciones reales**: 30 nominadas o ganadoras del Grammy (en azul), 40 hits que nunca fueron nominados (en ámbar) y 30 que no entraron al ranking (en gris). Cada una está ubicada según sus dos puntajes. Tu canción es el punto negro. Abajo hay una leyenda con los colores, y cualquier punto se puede tocar para escuchar esa canción.

**Qué significa cada número.** Al lado de cada puntaje hay una palabra y una frase: "Muy parecida al sonido de las nominadas al Grammy. Le gana a 88 de cada 100 canciones." Nada más. El detalle de cómo se calcula está en el racional.

**El margen.** Cada puntaje dice entre qué valores puede estar. Si la canción la subiste como archivo, el margen es más ancho, porque medir un audio es menos preciso que usar una canción de la base, y la pantalla lo avisa.

La columna de la derecha tiene solo cuatro cosas, repartidas en todo el alto: el nombre de la canción con su artista y su año, los dos puntajes, el botón "Ver qué suma y qué resta" y el historial.

**El menú.** Arriba a la derecha hay dos menús que se despliegan: **Menú**, con las pantallas de la app, y **El origen**, con Historia, Cómo lo hicimos y Nosotros. Si abrís uno, se cierra el otro. Es igual en las cuatro pantallas de la canción.

**El historial de canciones**, abajo a la derecha: una lista corta con todas las que analizaste, con sus dos puntajes. Tocás una y pasás a su resultado. Si subiste la misma canción más de una vez, cada una lleva su número de versión (v1, v2…), y cada una guarda los cambios que le hiciste en el simulador.

### 6 · Qué suma y qué resta

Diez columnas, una por cada rasgo del sonido, como los controles de una consola de mezcla.

En cada columna: el nombre del rasgo arriba con su valor, una barra vertical en el medio, y abajo cuántos puntos aporta. **La barra sube llena si ese rasgo te suma, y baja rayada si te resta.** El color es el del puntaje que estás mirando: azul para el prestigio, ámbar para la popularidad.

Al costado, arriba, un solo recuadro, **"Por qué te da este número"**: primero una o dos oraciones, escritas por una IA, que dicen a qué perfil se parece más tu canción, y después los tres rasgos que más pesan, cada uno en una línea con sus puntos. Debajo, **el conflicto**: el rasgo que te suma en un puntaje y te resta en el otro. Solo se marca si mueve 5 puntos o más en los dos; pasa en la mitad de las canciones, más o menos. Si no hay, la pantalla nombra el rasgo que más pesa.

Abajo, dos botones iguales: **Probar un cambio**, que lleva al simulador, y **Pedirle una idea a The Engineer**, con un ícono de una persona y una chispa.

### 7 · Simular cambios

Movés los controles y los dos puntajes se recalculan en vivo con el mismo modelo.

Es la pantalla donde se entiende el proyecto: **no hay una sola dirección que mejore los dos puntajes.** Subir la acústica te acerca al premio y te saca del chart.

### 8 · The Engineer

Un asistente de IA con el que conversás sobre tu resultado: te lo explica, te arma un plan si querés subir un puntaje, te da ideas para una canción o te ayuda con una letra. Los números no los inventa: si preguntás "¿y si bajo la energía?", la cuenta la hace el modelo y la IA solo la explica.

**Lo que lee la IA.** En la columna de la izquierda hay un recuadro con ese nombre. El botón "Ver todo lo que recibe" abre un panel con todo lo que The Engineer sabe de tu canción: tus dos puntajes con su margen, la zona del mapa, las 10 medidas del sonido, las cuatro que más suman o restan en cada puntaje y el conflicto. Al final, el texto tal cual se lo manda la app. También dice lo que no recibe: el audio, el título, el artista ni tus datos. El panel se cierra con la X o con la tecla Escape.

### Historial

La lista completa de las canciones que analizaste, de la más nueva a la más vieja, con sus puntajes y la fecha. Arriba a la derecha, los datos de tu cuenta: tu nombre y tu mail, cuándo la creaste y cuántas canciones analizaste. Ahí también está el botón para salir de la cuenta.

Se llega desde "Historial", en el menú de arriba de cualquier pantalla, cuando tenés la cuenta abierta.

---

## Tres cosas que la app nunca hace

**No predice.** Dice cuánto se parece tu canción a cada perfil. Un Grammy depende además del sello, la campaña y el momento, y un hit también.

**No inventa lo que no mide.** No mira la letra, ni quién sos, ni cuántos seguidores tenés. Solo cómo suena.

**No inventa números.** Todo número que aparece sale del modelo, también los que menciona The Engineer. Lo que la IA aporta son palabras e ideas, y la pantalla separa lo que es medido de lo que es una idea.
