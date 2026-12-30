// Cantine scolaire OFY — Worker Cloudflare (Entreprise OFY)
// Sert l'application depuis GitHub (entrepriseofy-ai/CANTINE-SCOLAIRE-, dossier public/)
// + API : connexion, sauvegardes, vérification des reçus + sauvegarde automatique chaque nuit.
const SRC = "https://raw.githubusercontent.com/entrepriseofy-ai/CANTINE-SCOLAIRE-/main/public";
const TYPES = { html: "text/html; charset=utf-8", js: "application/javascript; charset=utf-8", json: "application/json; charset=utf-8", webmanifest: "application/manifest+json", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", svg: "image/svg+xml", ico: "image/x-icon", css: "text/css; charset=utf-8" };

const hs53 = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const base = (env) => String(env.FIREBASE_URL || "").replace(/\/+$/, "") + "/c/" + encodeURIComponent(env.CANTINE_KEY || "");
const J = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => Math.round(n).toLocaleString("fr-FR") + " FCFA";
const fd = (d) => (d ? d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4) : "—");
const moL = (m) => ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"][+m.slice(5, 7) - 1] + " " + m.slice(0, 4);

async function sauvegarder(env, cle) {
  const r = await fetch(base(env) + ".json", { cf: { cacheTtl: 0 } });
  const txt = await r.text();
  if (!r.ok || !txt || txt === "null") throw new Error("Lecture impossible");
  await env.SAUV.put(cle, txt, { expirationTtl: 45 * 86400 });
  return cle;
}

async function connexion(req, env) {
  if (req.method !== "POST") return J({ ok: false }, 405);
  let u = "", c = "";
  try { const b = await req.json(); u = String(b.u || "").trim(); c = String(b.c || ""); } catch {}
  if (!u || !c) return J({ ok: false, err: "Nom ou code manquant" }, 400);
  const [rm, ru] = await Promise.all([fetch(base(env) + "/m.json"), fetch(base(env) + "/u.json")]);
  if (!rm.ok) return J({ ok: false, err: "Base inaccessible" }, 502);
  const m = (await rm.json()) || {}, us = (ru.ok && (await ru.json())) || {};
  const h = hs53("cv:" + c), k = u.toLowerCase();
  let nom = "", ad = false;
  if (m.mc && (m.an || "Admin").toLowerCase() === k && h === m.mc) { nom = m.an || "Admin"; ad = true; }
  else { const a = Object.values(us).find((x) => x && String(x.n).toLowerCase() === k); if (a && a.c === h) nom = a.n; }
  if (!nom) { await new Promise((r) => setTimeout(r, 1200)); return J({ ok: false, err: "Nom d’utilisateur ou code incorrect" }, 401); }
  return J({ ok: true, n: nom, ad, cloud: { u: String(env.FIREBASE_URL).replace(/\/+$/, ""), k: env.CANTINE_KEY } });
}

async function sauvegardes(req, env) {
  if (!env.CANTINE_KEY || req.headers.get("x-cle") !== env.CANTINE_KEY) return new Response("Accès refusé", { status: 403 });
  const u = new URL(req.url);
  if (req.method === "POST") {
    const ni = new Date(Date.now() + 3600e3).toISOString();
    const cle = await sauvegarder(env, ni.slice(0, 10) + "_manuelle_" + ni.slice(11, 16).replace(":", "h")).catch(() => null);
    return cle ? J({ ok: true, cle }) : new Response("Lecture impossible", { status: 502 });
  }
  const d = u.searchParams.get("d");
  if (d) { const t = await env.SAUV.get(d); return t == null ? new Response("Introuvable", { status: 404 }) : new Response(t, { headers: { "content-type": "application/json; charset=utf-8" } }); }
  const keys = []; let cur;
  do { const l = await env.SAUV.list({ cursor: cur }); l.keys.forEach((x) => keys.push(x.name)); cur = l.list_complete ? null : l.cursor; } while (cur);
  return J(keys.sort().reverse());
}

function page(ok, titre, corps) {
  return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vérification du reçu — Cantine OFY</title><style>body{margin:0;font-family:system-ui,Arial,sans-serif;background:#f4f6f1;color:#1d261d}main{max-width:480px;margin:24px auto;padding:16px}.c{background:#fff;border:3px solid ${ok ? "#1b7a2f" : "#b3261e"};border-radius:14px;padding:18px}h1{font-size:22px;margin:0 0 6px;color:${ok ? "#1b7a2f" : "#b3261e"}}.l{display:flex;justify-content:space-between;border-top:1px solid #e3e8df;padding:8px 0}.l b{text-align:right}.m{color:#667066;font-size:14px;margin-top:12px}</style></head><body><main><div class="c"><h1>${titre}</h1>${corps}<div class="m">Cantine scolaire OFY Livraison · Madaoua · 📞 96 24 70 13</div></div></main></body></html>`, { status: ok ? 200 : 404, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
async function verifier(req, env) {
  const u = new URL(req.url), n = +(u.searchParams.get("n") || 0), s = u.searchParams.get("s") || "";
  const faux = () => page(false, "❌ Reçu introuvable", "<p>Ce reçu n’existe pas dans le registre de la cantine, ou il a été modifié. Contactez la cantine pour vérifier.</p>");
  if (!n || !s || !env.CANTINE_KEY || hs53(env.CANTINE_KEY + "|" + n).slice(0, 8) !== s) return faux();
  const r = await fetch(base(env) + "/k.json");
  if (!r.ok) return page(false, "⚠ Vérification impossible", "<p>Le registre est momentanément inaccessible. Réessayez plus tard.</p>");
  const K = (await r.json()) || {};
  let k = null, h = null;
  for (const x of Object.values(K)) { const hs = x && (Array.isArray(x.h) ? x.h : Object.values(x.h || {})); const f = hs && hs.find((y) => y && y.no === n); if (f) { k = x; h = f; break; } }
  if (!h) return faux();
  return page(true, "✅ Reçu authentique", `<p>Ce reçu est bien enregistré dans le registre de la cantine.</p><div class="l"><span>N° du reçu</span><b>R-${String(n).padStart(4, "0")}</b></div><div class="l"><span>Élève</span><b>${esc(k.n)}</b></div><div class="l"><span>Montant</span><b>${fmt(h.a)}</b></div><div class="l"><span>Date du paiement</span><b>${fd(h.d)}</b></div><div class="l"><span>Mois de cantine</span><b>${moL(h.m)}</b></div>`);
}

// ===== WhatsApp automatique (service officiel WhatsApp Cloud API de Meta, payant) =====
// Éteint tant que les secrets WA_TOKEN et WA_PHONE_ID ne sont pas mis dans le Worker.
// Modèles de message à faire approuver par Meta (catégorie « Utilité », langue fr) : voir README.md.
const GRAPH = "https://graph.facebook.com/v21.0/";
const waOn = (env) => !!(env.WA_TOKEN && env.WA_PHONE_ID);
const td0 = () => new Date(Date.now() + 3600e3).toISOString().slice(0, 10); // date du jour à Niamey
const waAuth = (req, env) => env.CANTINE_KEY && req.headers.get("x-cle") === env.CANTINE_KEY;
async function waMedia(env, dataUrl) {
  const m = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
  if (!m) throw new Error("Image du reçu manquante");
  const bin = atob(m[2]), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  if (u8.length > 5e6) throw new Error("Image trop grande");
  const fd = new FormData();
  fd.append("messaging_product", "whatsapp"); fd.append("type", m[1]);
  fd.append("file", new Blob([u8], { type: m[1] }), m[1] === "image/png" ? "recu.png" : "recu.jpg");
  const r = await fetch(GRAPH + env.WA_PHONE_ID + "/media", { method: "POST", headers: { authorization: "Bearer " + env.WA_TOKEN }, body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.id) throw new Error("WhatsApp a refusé l’image" + (j.error ? " : " + j.error.message : ""));
  return j.id;
}
async function waTpl(env, to, name, image, vars) {
  const body = { messaging_product: "whatsapp", to: String(to).replace(/\D/g, ""), type: "template",
    template: { name, language: { code: env.WA_LANG || "fr" }, components: [
      { type: "header", parameters: [{ type: "image", image }] },
      { type: "body", parameters: vars.map((v) => ({ type: "text", text: String(v) })) }] } };
  const r = await fetch(GRAPH + env.WA_PHONE_ID + "/messages", { method: "POST", headers: { authorization: "Bearer " + env.WA_TOKEN, "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.messages) throw new Error(j.error ? j.error.message : "envoi refusé (" + r.status + ")");
  return j.messages[0].id;
}
const kGet = async (env, c) => { const r = await fetch(base(env) + "/k/" + c + ".json"); return r.ok ? await r.json() : null; };
// L'élève a-t-il toujours quelque chose à payer pour ce mois, et pas encore reçu l'avis ? (sinon on n'envoie rien)
const totPaye = (k) => (Array.isArray(k.h) ? k.h : Object.values(k.h || {})).reduce((s, h) => s + (h && h.a > 0 ? h.a : 0), 0);
// Rien ne part si un paiement a été noté depuis (sur n'importe quel mois), si le mois est payé, déjà avisé ou décoché « pas de rappel ».
const encoreDu = (k, it) => k && !k.qt && (+((k.p || {})[it.m] || 0)) === (+it.p || 0) && (it.tp == null || totPaye(k) === +it.tp) && (+((k.p || {})[it.m] || 0)) < (+(k.pr || it.pr) || 1) && !((k.av || {})[it.m]) && !((k.nr || {})[it.m]);
async function waRappel(env, origin, it) {
  const k = await kGet(env, it.c);
  if (!encoreDu(k, it)) return false;
  await waTpl(env, it.t, env.WA_TPL_RAPPEL || "rappel_cantine", { link: origin + "/avis.jpg" }, [k.n || it.n, fmt(it.r), it.e]);
  await fetch(base(env) + "/k/" + it.c + "/av.json", { method: "PATCH", body: JSON.stringify({ [it.m]: td0() }) });
  return true;
}
async function waApi(req, env, p) {
  if (p === "/api/wa/etat") return J({ relie: waOn(env) });
  if (req.method !== "POST" || !waAuth(req, env)) return J({ ok: false, err: "Accès refusé" }, 403);
  if (!waOn(env)) return J({ ok: false, err: "Le service WhatsApp automatique n’est pas encore relié" }, 503);
  const m = (await (await fetch(base(env) + "/m.json")).json()) || {};
  let b = {}; try { b = await req.json(); } catch {}
  if (p === "/api/wa/recu") {
    if (!m.wrc) return J({ ok: false, err: "Le reçu automatique est éteint" }, 409);
    if (!b.t || !b.c) return J({ ok: false, err: "Numéro manquant" }, 400);
    const id = await waMedia(env, b.img);
    const mid = await waTpl(env, b.t, env.WA_TPL_RECU || "recu_cantine", { id }, [b.n, fmt(+b.a || 0), "R-" + String(+b.no || 0).padStart(4, "0")]);
    return J({ ok: true, id: mid });
  }
  if (p === "/api/wa/rappels") {
    const origin = new URL(req.url).origin, ok_l = [], err_l = [];
    for (const it of (Array.isArray(b.l) ? b.l : []).slice(0, 300)) {
      try { if (await waRappel(env, origin, it)) ok_l.push(it.c); } catch (e) { err_l.push(it.n + " (" + e.message + ")"); }
    }
    return J({ ok: true, ok_l, err_l });
  }
  return J({ ok: false, err: "Inconnu" }, 404);
}
// Chaque matin : rappels automatiques (seulement si le service est relié ET l'option allumée dans l'appli)
async function waMatin(env) {
  if (!waOn(env)) return;
  const m = (await (await fetch(base(env) + "/m.json")).json()) || {};
  if (!m.wra || !Array.isArray(m.waq)) return;
  const hier = new Date(Date.now() + 3600e3 - 2 * 86400e3).toISOString().slice(0, 10);
  const origin = env.ORIGIN || "https://cantine-ofy.entrepriseofy.workers.dev";
  for (const it of m.waq) { if (!it || !it.c || !it.t || (it.j || "") < hier) continue; try { await waRappel(env, origin, it); } catch (e) {} }
}

async function fichier(req, ctx) {
  const u = new URL(req.url);
  let p = u.pathname;
  if (p === "/" || p === "") p = "/index.html";
  if (p.includes("..")) return new Response("Interdit", { status: 400 });
  const ext = (p.split(".").pop() || "").toLowerCase();
  const court = ext === "html" || ext === "json" || p === "/sw.js";
  const r = await fetch(SRC + p, { cf: { cacheTtl: court ? 30 : 3600, cacheEverything: true } });
  if (!r.ok) {
    if (!ext || ext === "html") { const i = await fetch(SRC + "/index.html", { cf: { cacheTtl: 30, cacheEverything: true } }); return new Response(i.body, { headers: { "content-type": TYPES.html, "cache-control": "no-cache" } }); }
    return new Response("Introuvable", { status: 404 });
  }
  return new Response(r.body, { headers: { "content-type": TYPES[ext] || "application/octet-stream", "cache-control": court ? "no-cache" : "public, max-age=3600" } });
}

export default {
  async fetch(req, env, ctx) {
    const p = new URL(req.url).pathname;
    try {
      if (p === "/api/connexion") return await connexion(req, env);
      if (p === "/api/sauvegardes") return await sauvegardes(req, env);
      if (p === "/verifier") return await verifier(req, env);
      if (p.startsWith("/api/wa/")) return await waApi(req, env, p);
      return await fichier(req, ctx);
    } catch (e) { return new Response("Erreur : " + (e && e.message), { status: 500 }); }
  },
  async scheduled(ev, env, ctx) {
    if (ev.cron === "0 7 * * *") { ctx.waitUntil(waMatin(env)); return; } // 8 h à Niamey : rappels WhatsApp automatiques
    ctx.waitUntil(sauvegarder(env, new Date(Date.now() + 3600e3).toISOString().slice(0, 10)));
  },
};
