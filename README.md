# Computer Science By Grace.CS

Live site: https://csbygrace.com/


Free revision materials for **Cambridge IGCSE Computer Science 0478** and **Cambridge International AS & A Level Computer Science 9618**: notes, slides, worksheets, homework, tests, original practice mock papers, mark schemes and past-paper practice.

## Structure

- `index.html` – home page
- `igcse-0478.html` – IGCSE 0478 (Year 10 & 11), including original Paper 1 and Paper 2 practice mock papers
- `as-9618.html` – AS Level 9618 (Year 12), including original Paper 1 and Paper 2 practice mock papers
- `a-level-9618.html` – A Level 9618 (Year 13), including the Paper 4 practical programme and original Paper 3 and Paper 4 practice mock papers
- `paper1/topics.json` – 9618 Paper 1 topical packs, shown beside the matching topic on the AS or A Level page and opened in the reader
- `reader.html` – on-site reader for notes, slides and original worksheets
- `premium.html` – video past-paper walkthroughs and study sessions, live or online. Prices are not listed on the site
- `materials/` – Paper 4 Word starter files. Questions and mark schemes are not downloads
- `assets/` – stylesheet, search/filter, motion, theme toggle, and watermarked reader page images
- `llms.txt` and `llms-full.txt` – short and full site descriptions for AI assistants
- `robots.txt` and `sitemap.xml` – crawler rules and an XML sitemap with lastmod dates

Plain HTML, CSS and JavaScript with no build step, so it runs straight from GitHub Pages (`.nojekyll` is included).

Public pages include the Cloudflare Web Analytics beacon just before `</body>`. New public `.html` pages should include the same snippet. Admin pages under `admin/` do not. The existing `assets/visits.js` counters stay in place.

Notes, slides, homework and original worksheets open in the on-site reader (`Read online`). They are shown as watermarked page images, without a download or print button. Original practice mock papers and their mark schemes open in that same reader from the Practice Mock Papers section on each level page. 9618 Paper 1 topical packs open in that same reader, beside the topic on the AS or A Level page. Other past-paper practice and Paper 4 starter files remain downloadable where the page still offers a download.

Premium on `premium.html` is video past-paper walkthroughs and study sessions, live or online. Mark schemes are free in the reader. Prices are not listed. Students ask on WhatsApp or by email.

Past-paper questions are © Cambridge University Press & Assessment (UCLES) and are included for revision practice only. This site is not affiliated with Cambridge.

## Adding a 9618 Paper 1 topic pack

Packs are not a separate page and they are not downloads. `paper1/topics.json` places each pack beside its topic on `as-9618.html` or `a-level-9618.html`. Questions and the mark scheme open in the protected reader (`reader.html`), the same way notes do.

1. On your computer, turn each PDF into reader pages. Do not commit the PDFs into the site:

   ```
   python3 scripts/add-reader-pdf.py questions.pdf \
     --title "Communication — Topical past paper questions" \
     --topic "2 Communication" \
     --type "Past-paper practice" \
     --level as-9618 \
     --level-label "AS Level 9618"

   python3 scripts/add-reader-pdf.py mark-scheme.pdf \
     --title "Communication — Mark scheme" \
     --topic "2 Communication" \
     --type "Mark scheme" \
     --level as-9618 \
     --level-label "AS Level 9618"
   ```

   Each command prints a document id like `doc 1a2b3c4d5e6f`. For an A Level topic, use `--level a-level-9618` and `--level-label "A Level 9618"`.

2. Add one object to the `topics` array in `paper1/topics.json`. `page` is the file name without `.html`. `section` is the topic’s id on that page (`s-003` is Topic 3 on the AS page).

```json
{
  "id": "communication",
  "title": "Communication",
  "topicNumber": "2",
  "page": "as-9618",
  "section": "s-002",
  "syllabus": ["2.1 Types and methods of data transmission"],
  "description": "One or two sentences on what the questions cover and which series they come from.",
  "questionsDoc": "the-questions-doc-id",
  "markSchemeDoc": "the-mark-scheme-doc-id",
  "questionCount": 40,
  "marks": 180,
  "years": "June 2022 to June 2026"
}
```

3. Commit `assets/reader/catalog.json`, the new files in `assets/reader/p/`, and `paper1/topics.json`, then push. The pack card uses the same layout as the other worksheet cards: Read online, Mark scheme, then WhatsApp, Email, and Video walkthrough & study sessions. Do not put a PDF path, a price, a school name, or a surname in the entry.

`paper1.html` only redirects to Topic 3 on the AS page, so an old link still lands somewhere useful.

## Adding a practice mock paper

Practice mock papers sit in the **Practice Mock Papers** section at the top of `igcse-0478.html`, `as-9618.html` or `a-level-9618.html`. Convert the paper and its mark scheme with `scripts/add-reader-pdf.py`, then add a card that links only to `reader.html?doc=…`. Do not commit the PDFs, and do not add a download button.

The home page spotlights the six free practice mock papers and links each level to its Practice Mock Papers section. The home page, each level page and the reader also have a Share on WhatsApp button that opens the visitor’s own WhatsApp chat picker with the page link. The home page includes a short FAQ (free access, syllabuses, past papers, Premium help, and contact). Structured data describes Computer Science By Grace.CS as an EducationalOrganization, marks each level page as a Course, and publishes the same FAQ as FAQPage schema. An IndexNow key file is published at the site root so search engines can be notified of updates.

## Animations

`assets/motion.js` uses GSAP 3.15.1 (ScrollTrigger, SplitText and DrawSVGPlugin), bundled locally in `assets/vendor/` under GreenSock's free Standard License (https://gsap.com/standard-license). Heavy effects run on desktop only, and all motion is switched off for visitors who prefer reduced motion. Every page still works and shows all content without JavaScript.

## Photos

All photos are original images created for Computer Science By Grace.CS (AI-generated, no stock photos). Web copies are cropped, resized to 800–1400 px and converted to WebP by `gb13/photos.py` in the build folder.

| File | Used for |
|---|---|
| `assets/img/photos/gcs-hero-pair-coding.webp` | Home hero |
| `assets/img/photos/gcs-why-group-revision.webp` | Home "Why Revise Here?" panel |
| `assets/img/photos/gcs-igcse-card.webp` | IGCSE 0478 level card |
| `assets/img/photos/gcs-igcse-hero.webp` | IGCSE 0478 page hero |
| `assets/img/photos/gcs-as-card.webp` | AS 9618 level card |
| `assets/img/photos/gcs-as-hero.webp` | AS 9618 page hero |
| `assets/img/photos/gcs-alevel-card.webp` | A Level 9618 level card |
| `assets/img/photos/gcs-alevel-hero.webp` | A Level 9618 page hero |
| `assets/img/photos/gcs-paper4-card.webp` | Useful content: Paper 4 practical pack |
| `assets/img/photos/gcs-boolean-card.webp` | Useful content: IGCSE Boolean logic |
| `assets/img/photos/gcs-pastpaper-card.webp` | Useful content: Past-paper practice |
| `assets/img/photos/gcs-cta-igcse-girl.webp` | Home call-to-action panel |
| `assets/img/photos/gcs-premium-hero.webp` | Premium page hero |
| `assets/img/photos/gcs-404-exam-prep.webp` | 404 page |
