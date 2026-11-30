/* =========================================================
   P&P — la IA que explica tu resultado (función del servidor)

   Corre en Vercel, no en el navegador. Es la única parte de la app
   que ve la clave de Groq: la lee de la variable de entorno
   GROQ_API_KEY. Si no hay clave, responde que la lectura no está
   disponible y la app muestra la lectura fija del modelo.

   Recibe por POST los números de UNA canción (nunca el nombre ni el
   artista) y devuelve una o dos oraciones que hablan solo de esos
   números. El texto de sistema está también en prompts/lectura_ia.md.
   ========================================================= */

const MODELO = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

const SISTEMA = `Sos la voz de P&P, una herramienta que compara el sonido de una canción con dos perfiles medidos: el de las canciones nominadas a Record o Song of the Year en los Grammy (prestigio) y el de las que entran al Hot 100 de Billboard (popularidad). Los dos puntajes dicen cuánto se PARECE el sonido a cada perfil, en percentil contra 23.279 canciones del 2000 en adelante. No son predicciones.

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
- Máximo 35 palabras. Los puntajes van enteros, sin decimales (64, no 64,0).`;

function texto(d) {
  const f = x => (x > 0 ? '+' : '') + Math.round(x);
  const lista = a => a.map(x => `${x.nombre} ${x.valor}: ${f(x.pts)}`).join('; ');
  return [
    `Fuente: ${d.fuente === 'medido' ? 'archivo de audio medido en el navegador' : 'canción del conjunto de datos'}.`,
    `Prestigio: ${Math.round(d.pres.v)} (entre ${Math.round(d.pres.lo)} y ${Math.round(d.pres.hi)}).`,
    `Popularidad: ${Math.round(d.pop.v)} (entre ${Math.round(d.pop.lo)} y ${Math.round(d.pop.hi)}).`,
    `Zona del mapa: ${d.zona}.`,
    `Rasgos medidos: ${d.rasgos.map(r => `${r.nombre} ${r.valor}`).join('; ')}.`,
    `Qué suma y qué resta al prestigio (puntos): ${lista(d.aportesPres)}.`,
    `Qué suma y qué resta a la popularidad (puntos): ${lista(d.aportesPop)}.`,
    d.conflicto
      ? `Conflicto: ${d.conflicto.nombre} (${d.conflicto.valor}) aporta ${f(d.conflicto.ap)} al prestigio y ${f(d.conflicto.aq)} a la popularidad.`
      : 'Conflicto: ninguno marcado.',
  ].join('\n');
}

// Que solo la propia página pueda gastar la clave, y con un tope por persona
// (aproximado: cada instancia del servidor lleva su cuenta). Igual que en asistente.js.
function origenOk(req) {
  const o = req.headers.origin || req.headers.referer || '';
  let h; try { h = new URL(o).hostname; } catch { return false; }
  const propios = (process.env.ORIGENES_PERMITIDOS || 'pyp-loco.vercel.app,pyp-ashy.vercel.app').split(',').map(s => s.trim()).filter(Boolean);
  if (process.env.VERCEL_URL) propios.push(process.env.VERCEL_URL);
  return h === 'localhost' || h === '127.0.0.1' || propios.some(p => h === p);
}
const VENTANA_MS = 10 * 60 * 1000, MAX_POR_VENTANA = 40, MAX_POR_HORA = 1500, visitas = new Map();
let horaIni = Date.now(), pedidosHora = 0;
function limitado(req) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'sin-ip';
  const ahora = Date.now();
  const v = (visitas.get(ip) || []).filter(t => ahora - t < VENTANA_MS);
  v.push(ahora); visitas.set(ip, v);
  if (visitas.size > 500) visitas.clear();
  if (ahora - horaIni > 3600000) { horaIni = ahora; pedidosHora = 0; }
  return ++pedidosHora > MAX_POR_HORA || v.length > MAX_POR_VENTANA;
}

function valido(d) {
  const num = x => x && typeof x.v === 'number' && typeof x.lo === 'number' && typeof x.hi === 'number';
  return d && num(d.pres) && num(d.pop) && typeof d.zona === 'string' && d.zona.length <= 60
    && JSON.stringify(d).length <= 6000
    && Array.isArray(d.rasgos) && d.rasgos.length <= 12
    && Array.isArray(d.aportesPres) && Array.isArray(d.aportesPop);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'metodo' });

  if (!origenOk(req)) return res.status(403).json({ error: 'origen' });

  const clave = process.env.GROQ_API_KEY;
  if (!clave) return res.status(200).json({ disponible: false, motivo: 'sin_clave' });
  if (limitado(req)) return res.status(200).json({ disponible: false, motivo: 'limite' });

  let d = req.body;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = null; } }
  if (!valido(d)) return res.status(400).json({ error: 'datos' });

  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${clave}` },
      body: JSON.stringify({
        model: MODELO,
        temperature: 0.4,
        // este modelo "piensa" antes de escribir: le pedimos que piense poco
        // y dejamos lugar para que el texto no se corte
        reasoning_effort: 'low',
        max_completion_tokens: 1200,
        messages: [
          { role: 'system', content: SISTEMA },
          { role: 'user', content: texto(d) },
        ],
      }),
    });
    if (!r.ok) {
      const cuerpo = await r.text().catch(() => '');
      console.error('[P&P] Groq respondió', r.status, cuerpo.slice(0, 300));
      return res.status(200).json({ disponible: false, motivo: 'groq_' + r.status });
    }
    const j = await r.json();
    const contenido = j.choices?.[0]?.message?.content?.trim();
    if (!contenido) return res.status(200).json({ disponible: false, motivo: 'vacio' });
    return res.status(200).json({ disponible: true, texto: contenido, modelo: MODELO });
  } catch (e) {
    console.error('[P&P] error llamando a Groq:', e.message);
    return res.status(200).json({ disponible: false, motivo: 'red' });
  }
};

module.exports.SISTEMA = SISTEMA;
module.exports.texto = texto;
