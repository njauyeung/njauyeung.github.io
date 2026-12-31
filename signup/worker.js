// Receives the projects page sign-up form. Saves the person in Attio, then leaves a task (no email address)
// for contact-pipeline in my-queue. Secrets: ATTIO_TOKEN, GITHUB_TOKEN. Setup: README.md.
const ORIGIN = "https://njauyeung.github.io";
const EMAIL = /^[^\s@<>()",;:\\]+@[^\s@<>()",;:\\]+\.[A-Za-z]{2,}$/;
const ANY_EMAIL = /[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[A-Za-z]{2,}/g;

const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, " ").trim().slice(0, max);
const hide = s => s.replace(ANY_EMAIL, "[address in Attio]");
const slug = s => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "");
const toronto = d => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(d);
const plusDays = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);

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

async function call(url, token, method, body, extra = {}) {
  const r = await fetch(url, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...extra }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${new URL(url).host} ${method} ${r.status}`); // never the reply text: it can hold the address
  return r.json();
}

async function saveToAttio(p, day, token) {
  const api = "https://api.attio.com/v2";
  const found = await call(`${api}/objects/people/records/query`, token, "POST", { filter: { email_addresses: p.email }, limit: 1 });
  let id = found.data[0]?.id.record_id;
  const known = Boolean(id);
  // Anyone can type anyone's address, so a person already in Attio only gets a note. Their fields are never changed from here.
  if (!known) {
    const [first, ...rest] = p.name.split(/\s+/);
    const made = await call(`${api}/objects/people/records`, token, "POST", { data: { values: {
      name: [{ first_name: first, last_name: rest.join(" "), full_name: p.name }], email_addresses: [p.email], ...(p.linkedin && { linkedin: p.linkedin }),
      contact_source: "Sign-up", status: "New", reach_out_reason: `Signed up on the projects page. Building: ${p.building}`.slice(0, 700), reason_date: day, reason_link: ORIGIN, outreach_channel: "Email",
    } } });
    id = made.data.id.record_id;
  }
  await call(`${api}/notes`, token, "POST", { data: { parent_object: "people", parent_record_id: id, title: `${day} - Sign-up`, format: "plaintext",
    content: `Signed up on ${ORIGIN}\nName given: ${p.name}\nLinkedIn given: ${p.linkedin || "none"}\nBuilding: ${p.building}\nSent the form, which says they agree to be emailed by Nathan, on ${day}.` } });
  return { id, known };
}

export function task(p, saved, day, unique) {
  const id = `${day}-new-sign-up-${slug(p.name) || "someone"}-${unique}`;
  return { schema: 1, id, from: "projects-page", to: "contact-pipeline", sent_by: "claude", title: hide(`New sign-up: ${p.name}`),
    action: "Work this person as a sign-up (lane C in contact-pipeline's skill). Finished means their Attio record is filled in and an intro email is handed to email-outreach.",
    status: "open", added: day, expires: plusDays(day, 14), started: null, started_by: null, link: p.linkedin || null, notes: null, ref: `signup:${saved.id}:${day}`, parent: null, step: 1,
    details: { attio_record_id: saved.id, already_in_attio: saved.known, building: hide(p.building) } };
}

async function leaveTask(t, token) {
  const bytes = new TextEncoder().encode(JSON.stringify(t, null, 2) + "\n");
  const content = btoa(String.fromCharCode(...bytes));
  const url = `https://api.github.com/repos/njauyeung/my-queue/contents/bot-queues/contact-pipeline/${t.id}.json`;
  const go = () => call(url, token, "PUT", { message: "contact-pipeline: new sign-up", content, branch: "main" }, { "User-Agent": "projects-page-signup", Accept: "application/vnd.github+json" });
  try { await go(); } catch { await new Promise(r => setTimeout(r, 800)); await go(); } // another bot may have pushed in the same second
}

export default {
  async fetch(req, env) {
    const headers = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" };
    const say = (status, body) => Response.json(body, { status, headers });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (req.method !== "POST" || req.headers.get("Origin") !== ORIGIN) return say(403, { error: "Not allowed." });
    if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get("CF-Connecting-IP") || "none" })).success) return say(429, { error: "Too many tries. Wait a minute and try again." });
    const text = await req.text();
    if (text.length > 5000) return say(413, { error: "That's too long." });
    let body;
    try { body = JSON.parse(text); } catch { body = null; }
    if (!body || typeof body !== "object") return say(400, { error: "Something was missing. Try again." });
    if (body.website) return say(200, { ok: true }); // a hidden box only bots fill in
    const { person, error } = read(body);
    if (error) return say(400, { error });
    const day = toronto(new Date());
    let saved;
    try { saved = await saveToAttio(person, day, env.ATTIO_TOKEN); } catch (e) { console.error("attio", e.message); return say(502, { error: "That didn't save. Try again, or email me from the icon at the top." }); }
    try { await leaveTask(task(person, saved, day, crypto.randomUUID().slice(0, 6)), env.GITHUB_TOKEN); } catch (e) { console.error("my-queue", e.message); } // still in Attio; the daily sweep finds it there
    return say(200, { ok: true });
  },
};
