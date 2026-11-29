/* =========================================================
   P&P — código de verificación por mail (función del servidor)

   Corre en Vercel. Cuando alguien crea una cuenta, le manda un código de
   6 números al mail con Resend, y después comprueba que el código que
   escribe la persona sea el mismo.

   No guarda nada: el código no queda en ningún lado. Lo que vuelve al
   navegador es una firma (un sello) que solo este servidor puede fabricar,
   hecha con el mail, el código y la hora de vencimiento. Para comprobar,
   se vuelve a fabricar el sello con lo que escribe la persona y se compara.

   Variables de entorno (se cargan en Vercel, nunca en el repositorio):
     RESEND_API_KEY   la clave de Resend
     CODIGO_SECRETO   una frase larga al azar para firmar los códigos
     MAIL_REMITENTE   quién manda el mail, por ejemplo "P&P <codigo@nuestrodominio.com>"
                      Sin dominio propio, Resend solo deja mandar desde
                      onboarding@resend.dev y solo al mail de la cuenta de Resend.

   Si falta la clave o el secreto, responde { disponible: false } y la app
   crea la cuenta sin código, como antes.
   ========================================================= */

const crypto = require('crypto');

const VENCE_MIN = 10;                 // el código sirve 10 minutos
const MAX_ENVIOS = 5;                 // mails por persona cada 10 minutos
const MAX_INTENTOS = 10;              // códigos probados por persona cada 10 minutos
const VENTANA_MS = 10 * 60 * 1000;
const REMITENTE = process.env.MAIL_REMITENTE || 'P&P <onboarding@resend.dev>';

const MAIL_OK = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

// Tope por persona (aproximado: cada instancia del servidor lleva su cuenta)
const visitas = { enviar: new Map(), verificar: new Map() };
function limitado(req, tipo, max) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'sin-ip';
  const ahora = Date.now(), m = visitas[tipo];
  const v = (m.get(ip) || []).filter(t => ahora - t < VENTANA_MS);
  v.push(ahora); m.set(ip, v);
  if (m.size > 500) m.clear();
  return v.length > max;
}

// Que solo la propia página pueda usarlo
function origenOk(req) {
  const o = req.headers.origin || req.headers.referer || '';
  let h; try { h = new URL(o).hostname; } catch { return false; }
  const propios = (process.env.ORIGENES_PERMITIDOS || 'pyp-loco.vercel.app,pyp-ashy.vercel.app').split(',').map(s => s.trim()).filter(Boolean);
  if (process.env.VERCEL_URL) propios.push(process.env.VERCEL_URL);
  return h === 'localhost' || h === '127.0.0.1' || propios.some(p => h === p);
}

const firmar = (secreto, email, codigo, vence) =>
  crypto.createHmac('sha256', secreto).update(`${email}|${codigo}|${vence}`).digest('hex');

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function cuerpoMail(nombre, codigo) {
  const saludo = nombre ? `Hola, ${esc(nombre)}.` : 'Hola.';
  return {
    text: `${saludo}\n\nTu código para crear tu cuenta en P&P es: ${codigo}\n\nVence en ${VENCE_MIN} minutos. Si no fuiste vos, ignorá este mail.\n\nP&P — Prestigio & Popularidad`,
    html: `<div style="font-family:Arial,sans-serif;color:#12110f;max-width:440px;margin:0 auto;padding:24px">
      <p style="font-size:22px;font-family:Georgia,serif;margin:0 0 20px">P&amp;P</p>
      <p style="font-size:15px;margin:0 0 16px">${saludo} Este es tu código para crear tu cuenta:</p>
      <p style="font-size:34px;letter-spacing:8px;font-weight:bold;margin:0 0 16px">${codigo}</p>
      <p style="font-size:13px;color:#6b6862;margin:0">Vence en ${VENCE_MIN} minutos. Si no fuiste vos, ignorá este mail.</p>
    </div>`,
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'metodo' });
  if (!origenOk(req)) return res.status(403).json({ error: 'origen' });

  const clave = process.env.RESEND_API_KEY, secreto = process.env.CODIGO_SECRETO;
  if (!clave || !secreto) return res.status(200).json({ disponible: false, motivo: 'sin_configurar' });

  let d = req.body;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = null; } }
  const email = String(d && d.email || '').trim().toLowerCase().slice(0, 120);
  if (!MAIL_OK.test(email)) return res.status(400).json({ ok: false, motivo: 'mail' });

  if (d.accion === 'enviar') {
    if (limitado(req, 'enviar', MAX_ENVIOS)) return res.status(429).json({ ok: false, motivo: 'limite' });
    const codigo = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const vence = Date.now() + VENCE_MIN * 60 * 1000;
    const nombre = String(d.nombre || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 60);
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: REMITENTE, to: [email], subject: `Tu código de P&P: ${codigo}`, ...cuerpoMail(nombre, codigo) }),
      });
      if (!r.ok) {
        console.error('[codigo] Resend respondió', r.status, (await r.text()).slice(0, 200));
        return res.status(200).json({ ok: false, motivo: `envio_${r.status}` });
      }
    } catch (e) {
      console.error('[codigo] error al enviar', e && e.name);
      return res.status(200).json({ ok: false, motivo: 'envio' });
    }
    return res.status(200).json({ disponible: true, ok: true, token: `${vence}.${firmar(secreto, email, codigo, vence)}` });
  }

  if (d.accion === 'verificar') {
    if (limitado(req, 'verificar', MAX_INTENTOS)) return res.status(429).json({ ok: false, motivo: 'limite' });
    const codigo = String(d.codigo || '').replace(/\D/g, '');
    const [vence, firma] = String(d.token || '').split('.');
    if (!/^\d+$/.test(vence || '') || !/^[0-9a-f]{64}$/.test(firma || '')) return res.status(400).json({ ok: false, motivo: 'token' });
    if (Date.now() > +vence) return res.status(200).json({ ok: false, motivo: 'vencido' });
    const esperada = Buffer.from(firmar(secreto, email, codigo, vence), 'hex');
    const ok = codigo.length === 6 && crypto.timingSafeEqual(esperada, Buffer.from(firma, 'hex'));
    return res.status(200).json({ ok, motivo: ok ? null : 'incorrecto' });
  }

  return res.status(400).json({ error: 'accion' });
};
