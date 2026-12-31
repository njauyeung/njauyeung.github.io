# Sign-up form receiver

GitHub Pages can only show the form. It can't keep what people type, and a page can't start a GitHub Action without publishing a key anyone could copy. This small Cloudflare Worker receives the form instead and holds the keys privately.

1. The visitor sends the form.
2. The Worker saves them in Attio (Source: Sign-up) with a note of what they wrote and that they agreed to be emailed. Someone already in Attio only gets the note.
3. It leaves a task in `my-queue`, `bot-queues/contact-pipeline/`, with the Attio record id and no email address.
4. contact-pipeline picks it up on its daily sweep and hands an intro email to email-outreach, for Nathan's approval.

## Set it up once
1. **Attio key:** Workspace settings, Developers, new access token. Scopes: records read-write, object configuration read, notes read-write.
2. **GitHub key:** a fine-grained token for `njauyeung/my-queue` only, with Contents read and write.
3. **Cloudflare:** Workers & Pages, Create, import this repo, and set the root directory to `signup`. Under build watch paths, include only `signup/*`.
4. In the Worker's Settings, Variables and Secrets, add `ATTIO_TOKEN` and `GITHUB_TOKEN` as secrets. Never put them in this repo: it is public.
5. Put the Worker's web address in `projects.js` as `window.SIGNUP_URL`. The form stays hidden while that is empty.

Test: `node signup/test/worker.test.mjs`
