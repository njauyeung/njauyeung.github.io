import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import worker, { read } from "../worker.js";
const SITE = "https://njauyeung.example.workers.dev";
const sql = new DatabaseSync(":memory:"); let dbDown = false;
const DB = { prepare: q => { let a = []; const s = { bind: (...v) => (a = v, s), run: async () => { if (dbDown) throw new Error("db down"); return sql.prepare(q).run(...a); }, all: async () => ({ results: sql.prepare(q).all(...a) }) }; return s; } };
const env = { ATTIO_TOKEN: "a", DB, ASSETS: { fetch: async () => new Response("page") } };
const good = { name: "José Núñez", email: "Jose@Example.com", linkedin: "ca.linkedin.com/in/jose-n?x=1", building: "An agent for month-end", agree: true };
let calls, attio = "new", pages = () => new Response("project");
globalThis.fetch = async (url, o) => {
  calls.push({ url, method: o.method, body: o.body && JSON.parse(o.body) });
  if (url.startsWith("https://njauyeung.github.io")) return pages();
  if (attio === "down") return new Response("no", { status: 500 });
  if (url.endsWith("/query")) return Response.json({ data: attio === "known" ? [{ id: { record_id: "rec-old" } }] : [] });
  return Response.json({ data: { id: { record_id: "rec-new" } } });
};
const send = async (body, origin = SITE, method = "POST") => { calls = []; const r = await worker.fetch(new Request(SITE + "/join", { method, headers: { Origin: origin }, ...(method === "POST" && { body: JSON.stringify(body) }) }), env); return { status: r.status, body: await r.json() }; };
const rows = () => sql.prepare("SELECT * FROM signups").all();

// saved in both places
assert.equal((await send(good)).status, 200);
const made = calls[1].body.data.values;
assert.deepEqual(made.email_addresses, ["jose@example.com"]); assert.equal(made.linkedin, "https://www.linkedin.com/in/jose-n"); assert.equal(made.contact_source, "Sign-up"); assert.equal(made.reason_link, SITE);
assert.match(calls[2].body.data.title, /^\d{4}-\d\d-\d\d - Sign-up$/); assert.equal(rows()[0].attio_id, "rec-new");
// already in Attio: a note, never their fields
attio = "known"; await send(good); assert.ok(!calls.some(c => c.url.endsWith("/people/records"))); assert.equal(calls.at(-1).body.data.parent_record_id, "rec-old");
// Attio down: kept in D1, then sent by the hourly retry, once
attio = "down"; assert.equal((await send(good)).status, 200); assert.equal(rows().at(-1).attio_id, null);
await worker.scheduled({}, env); assert.equal(rows().at(-1).attio_id, null);
attio = "new"; await worker.scheduled({}, env); assert.equal(rows().at(-1).attio_id, "rec-new");
calls = []; await worker.scheduled({}, env); assert.equal(calls.length, 0);
// D1 down: still reaches Attio. Both down: the visitor is told
dbDown = true; assert.equal((await send(good)).status, 200); attio = "down"; assert.equal((await send(good)).status, 502); dbDown = false; attio = "new";
// bots, bad input, other sites
const n = rows().length;
assert.equal((await send({ ...good, website: "spam" })).status, 200);
for (const bad of [{ name: "" }, { email: "nope" }, { linkedin: "example.com/me" }, { building: " " }, { agree: false }]) assert.equal((await send({ ...good, ...bad })).status, 400);
assert.equal((await send(good, "https://evil.example")).status, 403); assert.equal((await send(null, undefined, "GET")).status, 403);
assert.equal(rows().length, n); assert.ok(read({ ...good, linkedin: "" }).person);
// the page and the projects
const get = async (path, o) => { calls = []; return worker.fetch(new Request(SITE + path, { redirect: "manual", ...o }), env); };
assert.equal(await (await get("/")).text(), "page");
assert.equal(await (await get("/market-research/a.css?v=2")).text(), "project"); assert.equal(calls[0].url, "https://njauyeung.github.io/market-research/a.css?v=2");
assert.equal((await get("/market-research")).headers.get("Location"), SITE + "/market-research/");
pages = () => new Response(null, { status: 301, headers: { Location: "https://njauyeung.github.io/market-research/reports/" } });
assert.equal((await get("/market-research/reports")).headers.get("Location"), "/market-research/reports/");
assert.equal((await get("/market-research/", { method: "POST" })).status, 405);
assert.equal(await (await get("/my-queue/")).text(), "page");
console.log("ok");
