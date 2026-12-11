# Changelog

## 0.5.0 · 2026-12-11

Found by running DRFT on a real resume against a real job.

- **Match score out of 100** after every accept, in `drft fit`, `changes.md` and the tracker: requirements shown (60), the posting's keywords (25), format (15). Strong 85+, fair 65 to 84, stretch below. Requirements carry it, so keywords can't make a weak fit look strong. Not an ATS result, not a prediction.
- **Every version saved, named for the job:** `drft/resumes/<date> <Company> - <Role>/` holds the PDF, Word file and `changes.md`. The tracker links to it.
- **Headline edits:** `## e5 · headline` changes the line under your name, in words from your resume, facts or the job title. No numbers, links or commas.
- **Quoted citations** in plan.md, for evidence with no id: `"B.Sc. Computer Science"` in a heading.
- **"Or" means one.** A requirement listing tools with "or", "e.g." or in brackets needs one of them, not all.
- **A result copied from another line** of your resume warns as a moved fact instead of blocking as an invented number.
- **Summaries are judged by sentence:** a paragraph is only a wall of text when a sentence is, and voice is compared sentence by sentence.
- **Clearer `changes.md`:** moved lines show their final text, numbers inside words ("tier-1") aren't claims, results moved from elsewhere are counted rather than listed, interview prep covers only what's new, and each source is named once.
- **Hyphenated words stay whole in the PDF,** so a parser never reads a line break as "spendcategorization".
- **Overlapping roles** get a note in `changes.md`: true and common, but have a line ready.
- **Re-mark reminder:** `drft fit` says when edits are newer than the plan and which weak rows they touched.

## 0.4.0 · 2026-12-11

Honest about what it knows, better at finding what you've forgotten, and finished files at the end.

- **Honest fit.** `drft fit` leads with a requirement table: supported, buried or weak, gap, or **unclear** (`[?]`). Unclear requirements, like an undefined "top company" or unconfirmed eligibility, are listed and never counted. Requirements can cite confirmed facts (`f2`); one backed only by a fact counts half until a line shows it.
- **`changes.md` for every job:** what changed, where each new number or name came from (your original, something you told DRFT, or a document you shared), and what to be ready to explain in the interview.
- **Fact sources.** `(evidence: what, date)` marks a fact read from a document, next to `(told DRFT, date)`.
- **Plain about what the check means.** It confirms claims trace to your sources, not that they're true. The output and the playbook say so.
- **Import fixes.** "Words run together" flags PDF text like `FreelanceNov`, and writing them apart no longer trips the import check.
- **Page count** on every PDF, with a warning past two pages.
- **Playbook:** rate how specific the job post is, pick the story across the whole resume before line edits, an evidence interview for "I don't remember", and a full handover.

- **PDF and Word files.** Accepting edits now writes `<Name>-Resume.pdf` and `<Name>-Resume.docx` for each job. The Word file is built with no dependencies. The PDF is printed by Chrome, Edge, Chromium or Brave if one is installed; otherwise open `resume.html` and print it. `--no-pdf` skips it.
- **A layout that looks like a real resume.** Centered name, headline and clickable contact links; navy section headings over a rule; title and organisation with right-aligned dates; an italic line under a role; hanging bullets; bold skill labels. Calibri, one column, no tables. The page, the PDF and the Word file all use it. A4 or US Letter, chosen from your location, or set with `--page`.
- **Claude Code commands:** `/drft:setup`, `/drft:tailor`, `/drft:status`.
- **Clearer names.** `drft sync` re-checks after you edit your resume yourself (was `drft init` with no file). `drft fit` reports coverage and gaps (was `drft match`). `drft export` rewrites the files to send. The old names still work.
- `drft accept` ends with the files to send and the next step.
- The usage guide showed `/drft init` for Claude Code; plugin skills are namespaced, so it's `/drft:setup` or `/drft:drft`.

## 0.3.0 · 2026-12-10

DRFT now improves a resume the way a good resume editor would, not just checks it. The checker still stops only one thing: facts you didn't give it.

- **Move** a line within its role, so the most relevant comes first: `## e2 · move b4` with `to: before b2`.
- **Add** a line built from facts.md: `## e3 · add after b3` with `facts: f2`. New lines get the same checks as reworded ones, and must cite a fact. `drft match` can cite them by edit id.
- **Resume checks** in `drft lint`, from recruiter and coach advice: repeated opener, too many bullets in a role, full street address. They warn and never block.
- **Fewer false positives**, found by linting resumes from ten different fields: "I/O" and "CI/CD" aren't first person, terms of art such as "holistic care" and "dynamic pricing" aren't buzzwords, and a result without a number ("won", "no material findings") counts as a result.
- The tailor playbook now works in a recruiter's order: most relevant first, stronger lines, what's missing, then trim. It asks for missing facts with a question bank (size, change, who, scope, fit).

## 0.2.0 · 2026-12-10

Closes the ways around the checker, and cuts the commands from 12 to 8.

- **Import check.** `drft init resume.md --source original.txt` keeps the raw text of your original resume. Any number or name in `resume.md` that isn't in it is blocked, and anything dropped is flagged. Every `drft check` runs it again, so a quiet change to your base resume is caught.
- **Edited outside DRFT.** `drft check` blocks a version to send that isn't your resume plus the accepted edits.
- **Phantom metric** now catches results with no number ("that increased revenue") and "doubling", "tripling", "halving".
- **Borrowed claim** now catches tools in lowercase or at the start of a sentence, for anything the job description names and for common tools.
- **Vague quantifier** now catches "significantly", "dramatically" and similar.
- **Match** counts a requirement as half met when its cited lines don't mention it.
- Commands: `accept` and `reject` rebuild the version to send (no separate `build`). `track` replaces `list` and `status`. `init` with no file replaces `voice`. `lint --tells` replaces `tells`. The old names still work.

## 0.1.0 · 2026-12-10

First release.

- One skill for Claude and Codex: set up, lint, tailor, match and track.
- `drft` checker with no AI and no dependencies. It blocks phantom metrics, borrowed claims, title creep and silent deletions, and warns on eight more tells of resume slop.
- Voice fingerprint measured from your own resume.
- Honest match: requirement coverage, real gaps and keywords.
- Every application tracked as plain Markdown, with a print-ready HTML version.
