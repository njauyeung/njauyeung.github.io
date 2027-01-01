# Projects page — how to update it

This repo is Nathan Auyeung's projects page. One static page, no build step. Pushing to `main` publishes it in two places (about a minute): https://projects.njauyeung.workers.dev on Cloudflare, the main address, and https://njauyeung.github.io, which sends visitors to the Cloudflare page. Keep GitHub Pages on, because the projects themselves live there. The Cloudflare side is explained in `signup/README.md`.

## Files

- `projects.js`: the only file a routine update touches. It holds `window.PROJECTS` (the cards, in display order) and `window.SOCIALS` (header icons).
- `covers/`: one cover image per project, 16:10 (1200×750 is ideal), `.jpg` for screenshots, `.svg` for drawn art.
- `index.html`: layout and styles. Change it only when the design itself changes.
- `months/`: one 4K landscape per month plus `text.js` (vector outlines of each month's word).

## Link preview (LinkedIn and others)

The `og:` tags at the top of `index.html` and `covers/share.jpg` (1200×627) make the card people see when the link is shared. LinkedIn can't open any `workers.dev` address (checked Jan 1, 2027), so the link to share is https://njauyeung.github.io: LinkedIn reads the card there, and a one-line script at the top of `index.html` sends people on to the Cloudflare page. Only the home page does this; the project pages stay put. If the site gets its own domain, point the tags and the script at it. LinkedIn remembers old cards: refresh one at https://www.linkedin.com/post-inspector/.

## Add a project

Add one block to `window.PROJECTS` (new projects go wherever Nathan says; otherwise at the end):

```js
{
  name: "Project Name",               // shown in bold
  description: "Fifteen words or fewer.", // hard limit: 15 words
  cover: "covers/project-name.jpg",     // required
  link: "https://...",                  // optional: card opens this in a new tab. For a project on his GitHub Pages use "/repo-name/"
                                        // and add the repo name to PROJECTS in signup/worker.js, so it opens under the same address
  youtube: "VIDEO_ID",                  // optional: card plays this YouTube video in a popup (id = part after youtu.be/)
  tag: "Coming soon"                    // optional: small label on the cover ("Demo", "Coming soon", ...)
}
```

Use `link` or `youtube`, not both. A card with neither is not clickable (right for private repos or placeholders).

## Cover art, in order of preference

1. A real screenshot of the project (crop to 16:10, keep text readable, cut off captions and browser chrome).
2. A real frame from a demo video (`ffmpeg -ss <sec> -i video -frames:v 1 out.png`, then crop to 16:10).
3. A drawn SVG mock-up of what the app does, as for `stock-analyzer.svg` and `sports-analysis.svg`. Sample figures in drawn art must never read as real results (no invented returns, Sharpe ratios or user counts).

## Socials

`window.SOCIALS` keys used: `linkedin`, `email`. Set a value to `""` to hide that link.
Current: LinkedIn linkedin.com/in/njauyeung and email njauyeung@gmail.com. The header shows only these two and Collaborate; Calendly and X were dropped (Jan 1, 2027).

## Rules

- Never fabricate: descriptions come from the project's README, its live site, or what Nathan says.
- Keep the look (Concept A "Studio", Dec 2026): white page with a fixed header (Nathan's full name left; right, LinkedIn and Email as quiet labelled links, icons only on phones, then one solid Electric Blue Collaborate button, the same blue over white and black, that goes to the form, Jan 1, 2027), a percent preloader, then one white screen with this month's landscape seen through a wide, still, centred blob that holds the whole month word (desktop: blob and word at 72% size). The blob breathes slowly all the time (scrolling included) and never zooms, opens or follows the mouse. It is not an SVG blur filter: the photo + word are a layer painted once, and a white frame on top has a blob-shaped hole whose gooey outline JS computes on a small grid (blur σ 30, threshold 17/38, marching squares), so each frame only redraws one plain shape. Between the intro and the work sits a static white-to-black band (28svh on desktop, 17svh on phones) that is plain page content: nothing about it changes while scrolling, and it must stay smooth with no visible lines. The header turns white at the band's midpoint (IntersectionObserver, no scroll listener). Nothing may run through the header text: sticky `.under` strips (white over the intro, black over the work and the form) hide content as it scrolls beneath, with no script and no visible edge. "Scroll down" is text only, bottom right, and links to the work. Then a staggered 3-column grid on black (2 on tablet, 1 on phone): cover, Clash Display name, one-line description, no category labels. Below the grid there is only the sign-up form (Dec 31, 2026), shown only on the Cloudflare copy of the site (`window.SIGNUP_URL` in `projects.js`); `signup/README.md` explains it. Fonts: Clash Display + Satoshi from Fontshare, as two separate requests (asked for together, Satoshi is left out). Accent Electric Blue #2F5CFF.
- Phones and tablets: the drawing area matches the screen's shape; on tall screens the photo is shown smaller so the whole month word fits inside the blob, and touch/small screens load `months/sm/` (1920 px) instead of the 4K files. Check any intro change at 390×844 as well as desktop.
- Smooth scrolling comes first: never put a blur/filter on anything that moves (it forces a full redraw every frame); keep the photo layer static (will-change) and animate only the white frame's path, only re-measure the intro on a real width change (not the phone address bar), and drive scroll effects with transforms from a passive scroll listener. Measure frame times while scrolling before pushing; aim for a steady 16.7 ms.
- The month follows Eastern time (America/Toronto) and changes at 12:00 a.m. ET on the 1st; an open page re-checks every minute. `?month=may` previews any month.
- `months/<month>.jpg` are 4K photos with the original word painted out; `months/text.js` holds each word as vector outlines drawn on top so the letters stay sharp at any zoom. To change a month, replace both (the tracing pipeline lives in Nathan's workspace, `00. Outputs/04. Other/Claude/2026-12-01 - Site concepts/`).
- No zoom, opening or scroll-driven effects in the intro, no full-screen fade, no tagline, the blob does not follow the mouse. No sparkles or particle trails, no tools marquee, no contact section, no footer.
- Before pushing, open the page in a browser and check the new card renders, its link or video opens, and nothing logs an error.
- A local copy of the site is kept in Nathan's career workspace under `00. Outputs/04. Other/Claude/2026-11-29 - GitHub projects page/`; update it alongside the repo.
