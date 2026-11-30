# La versión conjunta: la app publicada

Esta carpeta es la versión final de P&P, la que está en **https://pyp-ashy.vercel.app**.

Es una **copia** de la versión conjunta que armó Diógenes, que está en `../prototipo_matias/entrega-1/`. Él sigue trabajando en la suya; acá se hicieron los cambios del 17 de noviembre (la lectura con la frase sola, la explicación de los puntos, los enlaces para volver a Historia y Nosotros, y la página Nosotros). Cuando termine, hay que juntar las dos.

Junta el trabajo de los tres:

- **De Matías:** las pantallas de la app, el mapa, el modelo y la medición del audio. Viene de `../prototipo_matias/`.
- **De Diógenes:** la portada con video, las animaciones entre pantallas, las páginas Historia, Cómo lo hicimos y Nosotros, y The Engineer, el asistente de IA. También la investigación de Essentia y ReccoBeats con la que se mide el audio.
- **De Tomás:** prototipos y validación.

**Cómo abrirla en tu computadora:** doble clic en `index.html`. Funciona todo menos la lectura y el asistente con IA, que necesitan el servidor de Vercel; en ese caso la app muestra una lectura fija, el asistente contesta con reglas simples y nada se rompe.

## Las pantallas

| Pantalla | Qué tiene |
|---|---|
| Portada | El nombre sobre tres videos que pasan solos cada 4 segundos |
| Los dos mundos | Dos pilas de tarjetas: los videos del teatro y del estadio, y qué premia la Academia y qué escucha el público. Tocar una tarjeta pasa ese mundo adelante |
| Crear cuenta | Nombre y mail, con el mail revisado y un código de 6 números que llega al mail (con Resend). O "Entrar" con el mail, si ya hay cuenta |
| Subir la canción | Arrastrar un archivo o buscar una de las 760 canciones conocidas |
| Resultado | El mapa con 100 canciones reales, los dos puntajes y el historial de canciones. Arriba, dos menús desplegables: "Menú" (la app) y "El origen" (el proyecto), uno abierto a la vez |
| Qué suma y qué resta | Una columna por rasgo, la lectura escrita por la IA y un recuadro que explica por qué cada uno suma o resta puntos |
| Simular | Se mueve un control y el punto se mueve en el mapa |
| The Engineer | Un asistente de IA para conversar sobre el resultado. El recuadro "Lo que lee la IA" abre un panel con todo lo que recibe, ordenado y en palabras |
| Historial | Todas las canciones analizadas con la cuenta, con el mail, la fecha de creación y cuántas canciones hay. Aparece en el menú cuando hay una cuenta abierta |
| Historia, Cómo lo hicimos, Nosotros | Las páginas sobre el proyecto. Están en el menú de todas las pantallas menos la portada |

**Las cuentas y el historial se guardan en el navegador** (`localStorage`): `pp_cuentas` tiene una entrada por mail, con sus datos de ingreso y su historial (los rasgos de cada canción y los cambios del simulador, nunca el audio), y `pp_sesion` dice qué cuenta está abierta. No hay servidor de cuentas.

## Archivos

Los archivos del modelo, el mapa y la medición son los mismos que los de `../prototipo_matias/`, y están explicados en su `readme.md`. Estos son los propios de esta versión:

| Archivo | Qué es |
|---|---|
| `loco.js` | Las animaciones: pantalla de carga, telón entre pantallas, títulos que suben y letras que se mezclan al pasar el mouse |
| `videos.js`, `videos.css`, `videos/` | Los videos de fondo de la portada. En `videos/` también están `fondo_prestigio` y `fondo_popularidad` (video e imagen fija), los de "Los dos mundos", hechos con Higgsfield |
| `engineer.js` | The Engineer, del lado del navegador: arma lo que se le manda a la IA, lo muestra en el panel "Lo que lee la IA" y contesta con reglas simples si la IA no responde. El panel muestra los mismos datos que arma `bloqueAnalisis` en `api/asistente.js`: si se agrega un dato ahí, hay que sumarlo al panel |
| `entrega.js`, `entrega.css` | Lo que une las tres versiones: el diseño de las páginas nuevas y los enlaces para ir y volver |
| `api/lectura.js` | La función del servidor que escribe la lectura. Lee la clave de Groq de una variable de entorno |
| `api/asistente.js` | La función del servidor de The Engineer: las instrucciones de la IA, arriba de todo. Lee la clave de Claude de una variable de entorno |
| `api/codigo.js` | La función del servidor que manda el código de verificación por mail con Resend y lo comprueba. No guarda nada: devuelve una firma con el mail, el código y el vencimiento |
| `racional.html` y las demás páginas `.html` | Las páginas de documentos. Se generan en `../prototipo_matias/` con `node armar_documentos.js` y se copian acá |

## Las claves

La app usa dos servicios de IA y uno de mail. Las claves se cargan en Vercel como variables de entorno y no se suben al repositorio:

- `GROQ_API_KEY`, para la lectura del resultado.
- `ANTHROPIC_API_KEY`, para The Engineer.
- `RESEND_API_KEY` y `CODIGO_SECRETO` (una frase larga al azar), para el código por mail. Opcional: `MAIL_REMITENTE`, quién manda el mail. Sin dominio propio, Resend solo manda desde `onboarding@resend.dev` y solo al mail de la cuenta de Resend.

Si falta alguna, la app no se rompe: muestra una lectura fija, contesta con reglas simples o crea la cuenta sin código.

## En qué se diferencia de la carpeta de Diógenes

En `index.html`, `app.js`, `lectura.js`, `entrega.js`, `entrega.css`, `videos.js`, `loco.js` y `engineer.js`, que tienen los cambios del 17, el 24, el 28 y el 29 de noviembre; en `api/codigo.js`; en los dos videos nuevos de `videos/`, y en las páginas de documentos, regeneradas con el racional nuevo. Todo lo demás es idéntico.

## Cómo se publica

Desde esta carpeta:

```
vercel deploy --prod
```
