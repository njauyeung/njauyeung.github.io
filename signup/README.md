# The Cloudflare side: page, sign-up form and projects

Live at https://projects.njauyeung.workers.dev. One free Cloudflare Worker (`wrangler.jsonc` in the repo root, code in `worker.js`) does everything:

- **The page:** served as plain files.
- **The form (`/join`):** saves a backup copy in the D1 database `njauyeung-signups`, then adds the person to Attio with Source "Sign-up" and a note titled "DATE - Sign-up". Someone already in Attio only gets the note. If Attio is down, an hourly run sends it later.
- **The projects:** `/market-research/`, `/podcast-voice-agent/`, `/virtual-bookshelf/` and `/ui-ux-library/` show the GitHub Pages copy under this address. To add one, add its repo name to `PROJECTS` in `worker.js`.

contact-pipeline finds sign-ups in Attio on its daily sweep. Nothing goes through my-queue.

## Set it up once
1. **Attio key:** Workspace settings, Developers, New access token. Scopes: records read-write, object configuration read, notes read-write.
2. **Cloudflare:** Workers & Pages, Create application, GitHub, this repo. Name it `projects` and the deploy command `npx wrangler deploy`. Leave the build command empty. Save and Deploy. The database is created on this first deploy, and every push to `main` publishes from then on.
3. At the top of the Worker's Settings, under **Runtime variables and secrets** (not the ones under Builds, which the live site can't see), add `ATTIO_TOKEN` as a secret. Never put it in this repo: it is public.

Until the key is there, sign-ups wait in the database and the hourly run sends them once it is added.

Keep GitHub Pages on: the projects live there. The form and the Collaborate button stay hidden on that copy.

## If someone asks to be deleted
Delete them in Attio, and in D1: `npx wrangler d1 execute njauyeung-signups --remote --command "DELETE FROM signups WHERE email = '...'"`.

## Test
`node signup/test/worker.test.mjs`. To see it on a computer: `npx wrangler dev`.
