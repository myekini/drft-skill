# Changelog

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
