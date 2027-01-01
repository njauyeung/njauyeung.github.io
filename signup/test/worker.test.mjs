import assert from "node:assert/strict";
import worker, { read } from "../worker.js";
const SITE = "https://njauyeung.example.workers.dev";
const env = { ATTIO_TOKEN: "a", GITHUB_TOKEN: "g", ASSETS: { fetch: async () => new Response("page") } };
const good = { name: "José Núñez", email: "Jose@Example.com", linkedin: "ca.linkedin.com/in/jose-n?x=1", building: "An agent for month-end. Mail me at jose@example.com", agree: true };
let calls, attio = "new", github = "ok";
globalThis.fetch = async (url, o) => {
  const body = JSON.parse(o.body); calls.push({ url, method: o.method, body });
  if (url.includes("api.github.com")) return github === "ok" ? Response.json({}) : new Response("no", { status: 409 });
  if (attio === "down") return new Response("no", { status: 500 });
  if (url.endsWith("/query")) return Response.json({ data: attio === "known" ? [{ id: { record_id: "rec-old" } }] : [] });
  return Response.json({ data: { id: { record_id: "rec-new" } } });
};
const send = async (body, origin = SITE, method = "POST") => { calls = []; const r = await worker.fetch(new Request(SITE + "/join", { method, headers: { Origin: origin }, ...(method === "POST" && { body: JSON.stringify(body) }) }), env); return { status: r.status, body: await r.json() }; };
const taskOf = () => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(calls.at(-1).body.content), c => c.charCodeAt(0))));

assert.equal((await send(good)).status, 200);
const made = calls[1].body.data.values;
assert.deepEqual(made.email_addresses, ["jose@example.com"]); assert.equal(made.linkedin, "https://www.linkedin.com/in/jose-n"); assert.equal(made.contact_source, "Sign-up");
const t = taskOf();
assert.equal(t.title, "New sign-up: José Núñez"); assert.equal(t.details.attio_record_id, "rec-new"); assert.ok(!JSON.stringify(t).includes("@")); assert.match(t.id, /^\d{4}-\d\d-\d\d-new-sign-up-jose-nunez-[0-9a-f]{6}$/);
if (process.argv[2]) (await import("node:fs")).writeFileSync(process.argv[2] + "/" + t.id + ".json", JSON.stringify(t, null, 2) + "\n");

attio = "known"; await send(good);
assert.ok(!calls.some(c => c.url.endsWith("/people/records"))); assert.equal(taskOf().details.already_in_attio, true);
attio = "new"; github = "down"; assert.equal((await send(good)).status, 200); github = "ok";
attio = "down"; assert.equal((await send(good)).status, 502); assert.ok(!calls.some(c => c.url.includes("github"))); attio = "new";
assert.equal((await send({ ...good, website: "spam" })).status, 200); assert.equal(calls.length, 0);
for (const bad of [{ name: "" }, { email: "nope" }, { linkedin: "example.com/me" }, { building: " " }, { agree: false }]) { const r = await send({ ...good, ...bad }); assert.equal(r.status, 400); assert.equal(calls.length, 0); }
assert.equal((await send(good, "https://evil.example")).status, 403);
assert.equal((await send(null, undefined, "GET")).status, 403);
assert.equal(await (await worker.fetch(new Request(SITE + "/"), env)).text(), "page");
assert.ok(read({ ...good, linkedin: "" }).person);
console.log("ok");
