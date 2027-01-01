# SheSafe Verify — demo

A dated service record for every women's public toilet listing: running water, a lock that
closes, light after dark, a clean floor, a bin. Each record carries the date it was last
checked, who checked it, and what the photo showed. A freshness score, which needs no model,
decides whether the listing still reads verified.

Demo for the NeuraViz AI Challenge 2026-27, Stage 4 final, by Dibakar Bala, IIM Bangalore.

## Run it

Static files, no build step. Open `index.html`, or serve the folder:

    python3 -m http.server 8000

Deployable from the repo root on GitHub Pages: `index.html` is the entry point.

## What is in here

| Path | What it is |
| --- | --- |
| `index.html` | Page shell: hero, four views, two dialogs |
| `css/styles.css` | Tokens, layout, components, phone breakpoints, dark mode |
| `js/data.js` | Sample facilities, records, fault tickets, reports, review history |
| `js/freshness.js` | The decay rule, listing status, ward metrics |
| `js/classify.js` | The report classifier: ~150 phrases, no model |
| `js/labels.js` | Labelled report set for the audit (40 tuning, 40 held-out, 20 messy) |
| `js/core.js` | Shared state, formatting, icons, sample frames, tabs, routing |
| `js/find.js` | Listings, map, facility record, report flow |
| `js/check.js` | Photo check flow, screening, submission to review |
| `js/ward.js` | Municipal view, review queue, service levels |
| `js/evidence.js` | The audit, the decay table, risks, what is not claimed |
| `js/tour.js` | The 60-second guided walkthrough |

## The freshness rule

Days since the last approved check, to a score:

- 0 to 7 days: 100 to 85 (verified)
- 7 to 14 days: 85 to 60 (ageing below 85)
- 14 to 30 days: 60 to 20 (unverified below 55)
- after 30 days: 20 to 0

A report that contradicts a current record takes 8 points off and sends the facility to review.
The rule is arithmetic on purpose: a user can see the check date and judge recency herself.

## The classifier, and its number

`js/classify.js` turns a short report into a feature and an urgency. It is a keyword and phrase
baseline across English, Hindi and Bengali, not a language model. The Evidence tab runs it over
the labelled set in `js/labels.js` in the browser and prints the result: 40/40 on the tuning set,
40/40 on the held-out set, 16/20 on the messy set, with urgency agreeing on 75 to 80 per cent.
The same person wrote the rules and the labels, so the number measures whether the rules do what
they were meant to do, not field accuracy. Every miss on the messy set is listed on the page.

## What this demo does not do

- The photo screening is scripted. There is no image model behind the sample frames, and the
  check flow says so on screen.
- Facilities, records and reports are illustrative samples, not live coverage.
- No partnership, users, revenue or operating coverage is claimed. SheSafe is under development.
- The 1.72 odds ratio is an association from a secondary analysis of the Lewis et al. panel
  (UKDS ReShare, DOI 10.5255/UKDA-SN-857073), not a causal finding.
