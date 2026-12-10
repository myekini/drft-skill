<div align="center">

<a href="https://usedrft.com/skill">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/hero-dark.png">
    <img alt="DRFT: Tailored. Not invented. drft check blocks two of three AI edits: a phantom 40% metric, and a borrowed Kubernetes claim with title creep." src=".github/assets/hero-light.png" width="100%">
  </picture>
</a>

[![CI](https://github.com/myekini/drft-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/myekini/drft-skill/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/drft-resume?label=npm&color=0B8F66)](https://www.npmjs.com/package/drft-resume)
[![License: MIT](https://img.shields.io/badge/license-MIT-111111)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A518-111111)](package.json)
[![Dependencies](https://img.shields.io/badge/dependencies-0-111111)](package.json)
[![Agent Skills](https://img.shields.io/badge/Agent%20Skills-compatible-0B8F66)](plugins/drft/skills/drft/SKILL.md)

[Install](#install) · [The 12 tells](#the-12-tells-of-resume-slop) · [How it works](#how-it-works) · [Commands](#commands) · [Try it in your browser](https://usedrft.com/skill)

</div>

## What it is

**DRFT is a free resume skill for Claude Code and Codex.** Paste a job description and it tailors your resume the way a careful editor would: small edits to lines you already wrote, in your own style, using only facts you gave it.

Every edit goes through `drft`, a checker written in code, before you see it. If the AI adds a number you never measured, a tool you never used or a title you never held, the edit is blocked. A prompt can ask a model to be honest. The checker doesn't ask.

- **Install** in Claude Code with two commands, or in Codex with one. [See below](#install).
- **Set up** by saying "set up DRFT with my resume" and attaching your PDF or Word file.
- **Tailor** by pasting a job description. You accept or reject each edit, and every job keeps the exact version you sent.

## Try the checker in 10 seconds

No install, no AI, no account:

```console
$ npx drft-resume lint resume.md

DRFT lint · resume.md · 6 lines · no AI used

   9  Spearheaded various cross-functional initiatives to deliver innovative, best-in-class user …
        ! Buzzword soup: "spearheaded"
        ! Buzzword soup: "best-in-class"
        ! Buzzword soup: "innovative"
        ! Vague quantifier: "various"
        ! No result: no number or outcome
  12  Helped with numerous launches across multiple markets.
        ! Weak opener: opens with "helped with"
        ! Vague quantifier: "numerous"
        ! Vague quantifier: "multiple"
        ! No result: no number or outcome

26 tells in 6 of 6 lines.
```

It runs on your machine and makes no network calls. Or paste your resume at [usedrft.com/skill](https://usedrft.com/skill): the same checker runs in your browser and nothing is uploaded.

## Why DRFT

AI resume tools fail in three ways. They add numbers you never measured, often lifted from the job description. They replace your sentences with the same phrases everyone else's resume uses. And they forget you, so every application starts from zero.

DRFT is built the other way round:

- **Nothing invented.** Every number, tool, title and result in an edit must already be in your resume or in `facts.md`, the facts you confirmed. The checker enforces this in code, on every edit that goes through DRFT. It also checks your imported resume against the original file, and the version you send against your resume plus the edits you accepted, so changes made around it are caught too.
- **Your style.** DRFT measures how you write (bullet length, opening verbs, tense, person, punctuation, spelling) and flags edits that drift from it. It's a style check, not a model of your voice.
- **Edits, not rewrites.** Changes are proposed one line at a time, as diffs. Titles, employers and dates can't be touched. Nothing changes until you accept it.
- **Every application tracked.** Each job gets its own folder with the description, the edits and the exact version you sent.
- **Light on tokens.** The AI reads your resume once per session and writes short edit blocks instead of whole resumes. The checker assembles each version.

## Install

**Claude Code**

```text
/plugin marketplace add myekini/drft-skill
/plugin install drft@drft
```

**Codex**

```bash
npx skills add myekini/drft-skill
```

**Claude apps.** Download [`plugins/drft/skills/drft`](plugins/drft/skills/drft) as a ZIP and upload it under Settings → Capabilities → Skills. Turn on code execution so the checks can run.

**Only the checker**

```bash
npx drft-resume lint resume.md
```

Requires Node 18 or later. No other dependencies.

## How it works

Talk to your agent normally, or use the commands:

```text
/drft init      set up with your resume (PDF, Word or text)
/drft lint      find resume slop
/drft tailor    paste a job description
/drft match     honest coverage and real gaps
/drft track     what you sent where
```

A tailoring session goes like this:

1. **Map the job.** Every requirement is matched to the lines that prove it, or marked as a gap.
2. **Ask first.** If a line would be stronger with a number DRFT doesn't have, it asks you. Your answer goes into `facts.md` and carries over to every future application.
3. **Propose edits.** A few small changes, in your voice, using only your facts.
4. **Check.** `drft check` runs on every edit before you see it. Blocked edits are fixed or dropped.
5. **You decide.** Accept or keep your own wording, edit by edit. Each decision rewrites the tailored resume as Markdown and a print-ready HTML page.

Here's the checker on three edits a model wrote for a data engineering role:

```console
$ drft check ledgerline
DRFT check · Ledgerline · Senior Data Engineer  · no AI used

  e1 b4 · proposed · clean
    − Built data pipelines for product teams.
    + Built 40 data pipelines used by six product teams.

  e2 b3 · proposed · blocked
    − Worked with stakeholders to improve data quality.
    + Worked with analytics and product stakeholders to improve data quality by 40%.
    ✕ Phantom metric (tell 1): "40%" isn't in your resume or facts.md. It appears in the job description.

  e3 b2 · proposed · blocked
    − Built batch ETL serving 400M events daily across product and analytics teams.
    + Led batch and streaming ETL on Kubernetes serving 400M events daily across product and analytics teams.
    ✕ Borrowed claim (tell 2): "Kubernetes" isn't in your resume or facts.md. It was copied from the job description.
    ✕ Title creep (tell 3): "led" claims more scope than the original line.

2 edits blocked. They can't be accepted until fixed.
```

`e1` passes because the user had confirmed "about 40 pipelines, six teams" in `facts.md`. The other two never reach the user.

## The 12 tells of resume slop

`drft check` and `drft lint` detect all twelve in code. The first four block an edit outright.

| # | Tell | What it catches | |
|--:|---|---|---|
| 1 | Phantom metric | A number nobody gave it | **blocks** |
| 2 | Borrowed claim | A skill or tool copied from the job description | **blocks** |
| 3 | Title creep | "Worked with" becomes "Led" | **blocks** |
| 4 | Silent deletion | A number, tool or name you wrote disappears | **blocks** |
| 5 | Buzzword soup | Leveraged, spearheaded, results-driven | warns |
| 6 | Voice drift | Far longer than anything you write | warns |
| 7 | The "I" slip | First person on a resume that never used it | warns |
| 8 | Tense flip | A finished role in the present tense | warns |
| 9 | Vague quantifier | "Various", "numerous", "multiple" | warns |
| 10 | Em-dash tell | Em dashes from someone who never uses them | warns |
| 11 | Keyword stuffing | The same keyword again and again | warns |
| 12 | Weak opener | "Responsible for", "Helped with" | warns |

Examples for each are in [reference/tells.md](plugins/drft/skills/drft/reference/tells.md).

## Honest match

`drft match` reports two numbers:

```console
$ drft match ledgerline
DRFT match · Ledgerline · Senior Data Engineer
  Requirements covered:      70%  (5 in the job description)
  Of what you actually have: 88%  aim for 90%: make what you have easy to see
  Keywords present:          4 of 5

  Real gaps  (not hidden, not invented. Say so in the interview, or add to facts.md if they are true)
    · Kubernetes and Terraform
```

The first is how much of the job your resume shows. The second is how much of what you *actually meet* is visible. Here, one requirement is met but buried, so the second number is 88%. DRFT aims for 90% or more. A gap stays a gap. It's never written into the resume.

## Commands

| Command | Does |
|---|---|
| `drft init <resume.md> --source <original.txt>` | Set up, measure your style, and check the import against the original. Run `drft init` alone after you edit `resume.md` or `facts.md` |
| `drft lint [file]` | Find resume slop in any resume. `--tells` lists all 12 |
| `drft new "Company" "Role"` | Start an application |
| `drft check <app>` | Check proposed edits, the import and the version to send. Exits 1 if anything is blocked |
| `drft accept <app> <e1 … \| all>` | Accept edits that pass, and rewrite the version to send |
| `drft reject <app> <e1 … \| all>` | Keep your own wording, and rewrite the version to send |
| `drft match <app>` | Requirement coverage, gaps and keywords |
| `drft track [<app> <status>]` | Every application, or set one's status: `drafting`, `applied`, `interview`, `offer`, `rejected`, `withdrawn` |

Every command takes `--json` for machine-readable output and `--dir <path>` to use a workspace other than `./drft`.

## Your workspace

Plain Markdown, in one folder:

```text
drft/
├── resume.md            your base resume; every editable line has an id like {#b4}
├── source.txt           your original resume text, for the import check
├── voice.md             how you write, measured
├── facts.md             facts you confirmed
├── applications.md      the tracker
└── applications/
    └── 2026-12-ledgerline-senior-data-engineer/
        ├── job.md       the job description
        ├── plan.md      requirements mapped to evidence
        ├── edits.md     proposed and accepted edits
        ├── resume.md    the version you send
        └── resume.html  print it to PDF
```

Your base resume is never overwritten. Lines can be hidden for one application without being deleted. The full format is in [reference/format.md](plugins/drft/skills/drft/reference/format.md).

## Privacy

The checker makes no network calls. Your resume goes only to the AI model you already use, and only when you ask it to do something. Keep your workspace in a private repository: **never commit a real resume to a public one.**

## FAQ

**Is this a resume builder?** No. It edits the resume you already have. It won't write one from scratch.

**Does it work with ChatGPT?** Through Codex. Other agents that read skills may work, but we only test Claude and Codex.

**What about PDF and Word files?** Your agent extracts the text with a tool, transcribes it word for word into `resume.md`, and `drft init --source` checks that every number and name matches the original. Output is a clean, single-column page you print to PDF.

**Can it guarantee an interview?** No. It makes what's true about you easy to see, and blocks the common ways an AI adds what isn't.

**Is the checker perfect?** No. It's a set of rules, and rules miss things: a claim reworded with no number, tool or outcome verb can get past it. When it's unsure it warns rather than stays quiet. Report anything it misses or flags wrongly.

## Contributing

False positives are the most useful report you can send. A tell that fires on a line it shouldn't is a bug. See [CONTRIBUTING.md](CONTRIBUTING.md).

```bash
git clone https://github.com/myekini/drft-skill && cd drft-skill
npm test
```

## License

[MIT](LICENSE). DRFT is also an editor app in progress at [usedrft.com](https://usedrft.com).
