# Sign-up form receiver

The site and its form run together on one free Cloudflare Worker (`wrangler.jsonc` in the repo root). Cloudflare serves the page; the Worker only runs when someone sends the form to `/join`, and it holds the keys privately.

1. The visitor sends the form.
2. The Worker saves them in Attio (Source: Sign-up) with a note of what they wrote and that they agreed to be emailed. Someone already in Attio only gets the note.
3. It leaves a task in `my-queue`, `bot-queues/contact-pipeline/`, with the Attio record id and no email address.
4. contact-pipeline picks it up on its daily sweep and hands an intro email to email-outreach, for Nathan's approval.

## Set it up once
1. **Attio key:** Workspace settings, Developers, new access token. Scopes: records read-write, object configuration read, notes read-write.
2. **GitHub key:** a fine-grained token for `njauyeung/my-queue` only, with Contents read and write.
3. **Cloudflare:** Workers & Pages, Create, import this repo, keep the name `njauyeung`. Leave the root directory and build command empty. Every push to `main` then publishes the site.
4. In the Worker's Settings, Variables and Secrets, add `ATTIO_TOKEN` and `GITHUB_TOKEN` as secrets. Never put them in this repo: it is public. Until they are there, sending the form shows an error.

Keep GitHub Pages on. The other project pages (`njauyeung.github.io/market-research/` and so on) live there, and the form stays hidden on that copy.

Preview on a computer: `npx wrangler dev`
Test: `node signup/test/worker.test.mjs`
