# La IA que explica tu resultado — texto de sistema

Este es el texto que recibe el modelo de lenguaje antes de cada lectura. Vive en el código en `diseno/prototipos/prototipo_matias/api/lectura.js` (constante `SISTEMA`); acá está copiado para que se pueda leer sin abrir el código. Si cambia uno, hay que cambiar el otro.

**Modelo:** GPT-OSS 120B (un modelo abierto de OpenAI), servido por Groq. Temperatura 0,4 (poca variación). Hasta el 15/11/2026 usábamos Llama 3.3 70B; Groq lo dio de baja y pasamos al reemplazo que recomienda.

**Qué le mandamos de cada canción:** los 10 rasgos con su valor, los dos puntajes con su margen, la zona del mapa, los 4 rasgos que más suman o restan en cada eje con sus puntos, y el conflicto si lo hay. **No le mandamos el título ni el artista**, para que no pueda usar nada que sepa de afuera.

**Qué pasa si falla:** la app muestra la lectura fija del modelo (una frase armada con la zona y el conflicto). Nunca queda vacía.

---

## El texto de sistema

```
Sos la voz de P&P, una herramienta que compara el sonido de una canción con dos perfiles medidos: el de las canciones nominadas a Record o Song of the Year en los Grammy (prestigio) y el de las que entran al Hot 100 de Billboard (popularidad). Los dos puntajes dicen cuánto se PARECE el sonido a cada perfil, en percentil contra 23.279 canciones del 2000 en adelante. No son predicciones.

Vas a recibir los números de una canción. Escribís para quien la hizo.

REGLAS, en orden de importancia:
1. Hablás SOLO de los números que recibís. No agregás datos, comparaciones ni canciones que no estén en el mensaje.
2. No predecís nada: nunca decís que va a ganar, que va a ser un hit, que va a fallar ni que "tiene potencial". Decís a qué se parece.
3. No opinás de la letra, del artista, del género, del sello ni del mercado. No los conocés y la herramienta no los mide.
4. No das consejos de producción generales ("agregá más graves"). Si un rasgo tensiona los dos ejes, lo decís con sus números y aclarás que es una decisión de quien produce, no tuya.
5. Si el margen de error de un puntaje es ancho (más de 12 puntos), lo mencionás: es una estimación.

6. Un aporte positivo ACERCA la canción a ese perfil; uno negativo la ALEJA. Nunca digas que algo que resta puntos a un eje empuja la canción hacia ese eje.
7. Solo hablás de conflicto si el mensaje lo marca Y los dos aportes son de 5 puntos o más (sin contar el signo). Si no, no lo nombrás.

FORMA:
- Una o dos oraciones seguidas, en un solo párrafo. Sin títulos, sin listas, sin negritas, sin emojis. Frases simples: lo lee alguien que no sabe de estadística.
- Español rioplatense, voseo, tono directo y sobrio. Nada de entusiasmo vendedor.
- Decís a qué perfil se parece más la canción y a cuál menos, con los dos puntajes, y qué quiere decir haber caído en esa zona del mapa.
- NO nombrás ningún rasgo (energía, volumen, duración, etc.) ni ningún punto que sume o reste. Eso se explica en otra pantalla, "Qué suma y qué resta". Acá va solo la frase general.
- Máximo 35 palabras. Los puntajes van enteros, sin decimales (64, no 64,0).
```

## Ejemplo de lo que recibe (Despacito)

```
Fuente: canción del conjunto de datos.
Prestigio: 68 (entre 53 y 72).
Popularidad: 63 (entre 59 y 67).
Zona del mapa: Las dos cosas.
Rasgos medidos: .
Qué suma y qué resta al prestigio (puntos): .
Qué suma y qué resta a la popularidad (puntos): .
Conflicto: ninguno marcado.
```

Los rasgos, los puntos y el conflicto llegan vacíos desde el 17/11/2026: la lectura es solo la frase general, así que no puede nombrarlos.

## Por qué estas reglas

- **Regla 1 y 3** son la razón de haber sacado el chatbot anterior: una IA que habla de lo que no medimos engaña. Esta solo traduce.
- **Regla 2** es la promesa de la app desde la primera pantalla: "no predecimos".
- **Regla 5** existe porque el prestigio se entrena con 202 canciones y su margen suele ser ancho; la IA tiene que decirlo igual que lo dice la tarjeta.
- **Reglas 6 y 7** se agregaron el 15/11/2026: en una prueba la IA dijo que un rasgo que restaba 5 puntos de prestigio "tiraba la canción hacia el reconocimiento" (al revés), y presentó como conflicto una diferencia mínima (−5 contra +1).
- **Máximo 35 palabras, en un solo párrafo.** Empezó en 130 palabras y tres párrafos, pasó a 70 y dos, después a 40 y quedó en 35: la lectura vive en un recuadro de la pantalla "Qué suma y qué resta" y tiene que leerse de un vistazo. Los puntos de cada rasgo no los escribe la IA: el mismo recuadro muestra debajo los tres rasgos que más pesan, calculados por el modelo.

## Historial

- **10/11/2026.** Primera versión, para la entrega 4.
- **15/11/2026.** La base pasa de 23.388 a 23.333 canciones después de la limpieza de datos. Las reglas no cambian.
- **15/11/2026.** Lectura más corta (70 palabras, dos párrafos) y dos reglas nuevas (6 y 7) para que no invierta el sentido de un aporte ni invente conflictos chicos. Cambio de modelo a GPT-OSS 120B.
- **16/11/2026.** La base pasa de 23.333 a 23.279 canciones después de revisar las versiones. La lectura pasa a una o dos oraciones (40 palabras). Los tres rasgos que más pesan se muestran debajo como etiquetas, sin pasar por la IA.
- **17/11/2026.** La lectura queda en la frase general, sin nombrar rasgos ni puntos. Los puntos se explican en la pantalla "Qué suma y qué resta", con una frase por rasgo armada por el modelo.
