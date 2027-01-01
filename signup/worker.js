// Runs the projects page on Cloudflare. Three jobs, in this order:
// 1. /join: the sign-up form. Saves a backup in D1, then the person in Attio.
// 2. /market-research/ and the other projects below: shows the GitHub Pages copy under this address.
// 3. Every hour: sends Attio any sign-up it missed.
// Secret: ATTIO_TOKEN. Setup: README.md.
const PROJECTS = ["market-research", "podcast-voice-agent", "virtual-bookshelf", "ui-ux-library"]; // repos shown from GitHub Pages
const PAGES = "https://njauyeung.github.io";
const EMAIL = /^[^\s@<>()",;:\\]+@[^\s@<>()",;:\\]+\.[A-Za-z]{2,}$/;

const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, " ").trim().slice(0, max);
const toronto = d => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(d);

export function read(body) {
  const p = { name: clean(body.name, 80).replace(/\n/g, " "), email: clean(body.email, 200).toLowerCase(), linkedin: clean(body.linkedin, 200), building: clean(body.building, 600) };
  if (!p.name) return { error: "Add your name." };
  if (!EMAIL.test(p.email)) return { error: "Check your email address." };
  if (p.linkedin) {
    const m = p.linkedin.match(/^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([^/?#\s]+)/i);
    if (!m) return { error: "Use your LinkedIn profile link, like linkedin.com/in/yourname, or leave it empty." };
    p.linkedin = `https://www.linkedin.com/in/${m[1]}`;
  }
  if (!p.building) return { error: "Add a line about what you're working on." };
  if (body.agree !== true) return { error: "Something was missing. Try again." };
  return { person: p };
}

/* ---------- Attio ---------- */
async function attio(path, token, body) {
  const r = await fetch("https://api.attio.com/v2" + path, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`attio ${path} ${r.status}`); // never the reply text: it can hold the address
  return r.json();
}

async function saveToAttio(p, token) {
  const found = await attio("/objects/people/records/query", token, { filter: { email_addresses: p.email }, limit: 1 });
  let id = found.data[0]?.id.record_id;
  // Anyone can type anyone's address, so a person already in Attio only gets a note. Their fields are never changed from here.
  if (!id) {
    const [first, ...rest] = p.name.split(/\s+/);
    const made = await attio("/objects/people/records", token, { data: { values: {
      name: [{ first_name: first, last_name: rest.join(" "), full_name: p.name }], email_addresses: [p.email], ...(p.linkedin && { linkedin: p.linkedin }),
      contact_source: "Sign-up", status: "New", reach_out_reason: `Signed up on the projects page. Building: ${p.building}`.slice(0, 700), reason_date: p.day, reason_link: p.site, outreach_channel: "Email",
    } } });
    id = made.data.id.record_id;
  }
  await attio("/notes", token, { data: { parent_object: "people", parent_record_id: id, title: `${p.day} - Sign-up`, format: "plaintext",
    content: `Signed up on ${p.site}\nName given: ${p.name}\nLinkedIn given: ${p.linkedin || "none"}\nBuilding: ${p.building}\nSent the form, which says they agree to be emailed by Nathan, on ${p.day}.` } });
  return id;
}

/* ---------- D1: the backup copy ---------- */
const TABLE = "CREATE TABLE IF NOT EXISTS signups (id TEXT PRIMARY KEY, day TEXT, site TEXT, name TEXT, email TEXT, linkedin TEXT, building TEXT, attio_id TEXT, tries INTEGER DEFAULT 0)";
async function backUp(db, id, p) {
  await db.prepare(TABLE).run();
  await db.prepare("INSERT INTO signups (id, day, site, name, email, linkedin, building) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, p.day, p.site, p.name, p.email, p.linkedin, p.building).run();
}
const inAttio = (db, id, attioId) => db.prepare("UPDATE signups SET attio_id = ? WHERE id = ?").bind(attioId, id).run();

async function retry(env) {
  await env.DB.prepare(TABLE).run();
  const { results } = await env.DB.prepare("SELECT * FROM signups WHERE attio_id IS NULL AND tries < 72 ORDER BY day LIMIT 10").all();
  for (const p of results) {
    await env.DB.prepare("UPDATE signups SET tries = tries + 1 WHERE id = ?").bind(p.id).run();
    try { await inAttio(env.DB, p.id, await saveToAttio(p, env.ATTIO_TOKEN)); } catch (e) { console.error("retry", e.message); }
  }
}

async function join(req, env, url) {
  const say = (status, body) => Response.json(body, { status });
  if (req.method !== "POST" || req.headers.get("Origin") !== url.origin) return say(403, { error: "Not allowed." }); // only this site's own page
  if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get("CF-Connecting-IP") || "none" })).success) return say(429, { error: "Too many tries. Wait a minute and try again." });
  const text = await req.text();
  if (text.length > 5000) return say(413, { error: "That's too long." });
  let body;
  try { body = JSON.parse(text); } catch { body = null; }
  if (!body || typeof body !== "object") return say(400, { error: "Something was missing. Try again." });
  if (body.website) return say(200, { ok: true }); // a hidden box only bots fill in
  const { person, error } = read(body);
  if (error) return say(400, { error });
  const p = { ...person, day: toronto(new Date()), site: url.origin }, id = crypto.randomUUID();
  let kept = false, saved = false;
  try { await backUp(env.DB, id, p); kept = true; } catch (e) { console.error("backup", e.message); }
  try {
    const attioId = await saveToAttio(p, env.ATTIO_TOKEN); saved = true;
    if (kept) await inAttio(env.DB, id, attioId);
  } catch (e) { console.error(e.message); }
  return kept || saved ? say(200, { ok: true }) : say(502, { error: "That didn't save. Try again, or email me from the link at the top." });
}

/* ---------- projects that live on GitHub Pages ---------- */
async function project(req, url, name) {
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Not allowed", { status: 405 });
  if (url.pathname === "/" + name) return Response.redirect(`${url.origin}/${name}/${url.search}`, 301);
  const headers = new Headers();
  for (const h of ["Accept", "Range", "If-None-Match", "If-Modified-Since"]) if (req.headers.has(h)) headers.set(h, req.headers.get(h));
  const r = await fetch(PAGES + url.pathname + url.search, { method: req.method, headers, redirect: "manual" });
  const to = r.headers.get("Location");
  if (!to) return r;
  const at = new URL(to, PAGES), out = new Headers(r.headers); // keep visitors on this address
  out.set("Location", at.host === new URL(PAGES).host ? at.pathname + at.search : to);
  return new Response(null, { status: r.status, headers: out });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), name = url.pathname.split("/")[1];
    if (url.pathname === "/join") return join(req, env, url);
    if (PROJECTS.includes(name)) return project(req, url, name);
    return env.ASSETS.fetch(req);
  },
  scheduled: (_, env) => retry(env),
};
