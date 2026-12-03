# Computer Science By Grace.CS

Live site: https://csbygrace.com/


Free revision materials for **Cambridge IGCSE Computer Science 0478** and **Cambridge International AS & A Level Computer Science 9618**: notes, slides, worksheets, homework, tests, mark schemes and past-paper practice.

## Structure

- `index.html` – home page
- `igcse-0478.html` – IGCSE 0478 (Year 10 & 11)
- `as-9618.html` – AS Level 9618 (Year 12)
- `a-level-9618.html` – A Level 9618 (Year 13), including the Paper 4 practical programme
- `paper1.html` – 9618 Paper 1 topical past-paper question packs (questions and mark schemes are free downloads)
- `reader.html` – on-site reader for notes, slides and original worksheets
- `premium.html` – Premium plans (prices are sent on WhatsApp or by email, not listed on the site)
- `materials/` – downloadable PDFs and Word files (past papers, mark schemes and starter files)
- `assets/` – stylesheet, search/filter, motion, theme toggle, and watermarked reader page images
- `llms.txt` and `llms-full.txt` – short and full site descriptions for AI assistants
- `robots.txt` and `sitemap.xml` – crawler rules and an XML sitemap with lastmod dates

Plain HTML, CSS and JavaScript with no build step, so it runs straight from GitHub Pages (`.nojekyll` is included).

Notes, slides, homework and original worksheets open in the on-site reader (`Read online`). They are shown as watermarked page images, without a download or print button. Cambridge past-paper practice, mark schemes and Paper 4 starter files remain downloadable PDFs or Word files.

Premium plans (Basic, Pro, Exam Bootcamp and one-to-one tutoring) are listed on `premium.html` without prices. Students request pricing on WhatsApp or by email.

Past-paper questions are © Cambridge University Press & Assessment (UCLES) and are included for revision practice only. This site is not affiliated with Cambridge.

## Adding a 9618 Paper 1 topic pack

The page at `paper1.html` reads `paper1/topics.json`. To add the next topic:

1. Save the question PDF and the mark-scheme PDF in `materials/paper1/`. Use clear file names, for example `9618-Communication-Questions.pdf` and `9618-Communication-Mark-Schemes.pdf`.
2. Add one object to the `topics` array in `paper1/topics.json`. The page lists topics in that order.

```json
{
  "id": "communication",
  "title": "Communication",
  "topicNumber": "2",
  "syllabus": ["2.1 Networks", "2.2 Protocols"],
  "description": "One or two sentences on what the questions cover and which series they come from.",
  "questions": "materials/paper1/9618-Communication-Questions.pdf",
  "markScheme": "materials/paper1/9618-Communication-Mark-Schemes.pdf",
  "questionCount": 40,
  "marks": 180,
  "years": "June 2022 to June 2026"
}
```

`id` becomes the link target (`paper1.html#communication`). Both files are normal downloads. Do not put prices, a school name, or a surname in the description. Commit the two PDFs and `paper1/topics.json`, then push.

The home page includes a short FAQ (free access, syllabuses, past papers, Premium help, and contact). Structured data describes Computer Science By Grace.CS as an EducationalOrganization, marks each level page as a Course, and publishes the same FAQ as FAQPage schema. An IndexNow key file is published at the site root so search engines can be notified of updates.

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
