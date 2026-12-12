// Cloudflare Pages Function: POST /api/contacto
// Hace lo mismo que el /api/contacto de app.py (Render): valida los datos,
// frena bots con el campo trampa "empresa" y manda la consulta por Resend.
// Variables que hay que cargar en Cloudflare Pages (Settings > Variables):
//   RESEND_API_KEY (secreta), RESEND_FROM_EMAIL, CONTACT_TO_EMAIL

const LIMITS = {
  nombre: [2, 80],
  contacto: [5, 120],
  rubro: [0, 80],
  mensaje: [5, 1000],
  empresa: [0, 200],
};

// Límite simple por IP. Cloudflare puede repartir los pedidos entre varias
// copias de la función, así que es un freno básico, no una garantía.
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const hits = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT;
}

function escapeHtml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function fail(status, detail) {
  return json({ detail }, status);
}

export async function onRequestPost({ request, env }) {
  let raw;
  try {
    raw = await request.json();
  } catch {
    return fail(422, "Revisá los datos del formulario.");
  }
  if (!raw || typeof raw !== "object") return fail(422, "Revisá los datos del formulario.");

  const data = {};
  for (const [field, [min, max]] of Object.entries(LIMITS)) {
    const value = raw[field] == null ? "" : raw[field];
    if (typeof value !== "string" || value.length < min || value.length > max) {
      return fail(422, "Revisá los datos del formulario.");
    }
    data[field] = value;
  }

  // Campo trampa: una persona no lo ve, un bot lo completa.
  if (data.empresa.trim()) return json({ ok: true });

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (isRateLimited(ip)) {
    return fail(429, "Demasiadas solicitudes. Probá de nuevo en un rato, o escribinos directo por WhatsApp.");
  }

  if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL) {
    return fail(503, "El formulario no está disponible en este momento. Escribinos por WhatsApp.");
  }

  const from = env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
  const html = `
    <h2>Nuevo pedido de presupuesto — EscalaPro</h2>
    <p><strong>Nombre:</strong> ${escapeHtml(data.nombre)}</p>
    <p><strong>Contacto:</strong> ${escapeHtml(data.contacto)}</p>
    <p><strong>Rubro:</strong> ${escapeHtml(data.rubro) || "-"}</p>
    <p><strong>Mensaje:</strong><br>${escapeHtml(data.mensaje).replace(/\n/g, "<br>")}</p>
  `;

  let resp;
  try {
    resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `EscalaPro <${from}>`,
        to: [env.CONTACT_TO_EMAIL],
        subject: `Nuevo pedido de presupuesto de ${data.nombre}`,
        html,
      }),
    });
  } catch {
    return fail(502, "No pudimos enviar tu mensaje. Probá por WhatsApp.");
  }
  if (resp.status >= 400) return fail(502, "No pudimos enviar tu mensaje. Probá por WhatsApp.");

  return json({ ok: true });
}

export function onRequest() {
  return fail(405, "Método no permitido.");
}
