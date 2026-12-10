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

## Tailored. Not invented.

**DRFT is a free resume skill for Claude Code and Codex.** It tailors the resume you already have: small edits, in your own style, using facts you wrote or confirmed.

Every proposed edit goes through a checker written in code. Invented numbers, borrowed tools and inflated scope are blocked before you see the suggestion. You decide which edits to accept. Each job keeps its own version.

## Install

### Claude Code

Run both commands inside Claude Code:

```text
/plugin marketplace add myekini/drft-skill
/plugin install drft@drft
```

### Codex

Run this in your terminal and choose Codex when prompted:

```bash
npx skills add myekini/drft-skill
```

Then open your agent, attach your PDF or Word resume, and say:

> Set up DRFT with my resume.

Once it is set up, paste a job description and ask DRFT to tailor your resume.

The checker requires Node 18 or later and has no runtime dependencies. Your agent handles PDF and Word extraction.

<details>
<summary>Using the Claude app?</summary>

Package the contents of [`plugins/drft/skills/drft`](plugins/drft/skills/drft) as a skill ZIP and upload it under Settings → Capabilities → Skills. Turn on code execution so the checker can run.

</details>

## Try the checker

Check an existing Markdown or plain-text resume without an AI model or account:

```bash
npx drft-resume lint resume.md
```

`npx` may download the package on first use. The checker itself runs locally and makes no network calls.

Example output from the [sample resume](examples/slop-resume.md), with some findings omitted here:

```console
DRFT lint · slop-resume.md · 6 lines · no AI used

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

Prefer no download? Paste your resume at [usedrft.com/skill](https://usedrft.com/skill): the same checker runs in your browser and nothing is uploaded.

Standalone lint finds writing tells such as buzzwords, vague quantifiers and weak openers. Detecting invented facts needs your original resume and confirmed facts, which the skill checks during tailoring.

## How it works

Talk to your agent normally, or invoke the skill explicitly:

| Task | Claude Code | Codex |
|---|---|---|
| Set up your resume | `/drft init` | `$drft init` |
| Check your wording | `/drft lint` | `$drft lint` |
| Tailor for a job | `/drft tailor` | `$drft tailor` |
| See coverage and gaps | `/drft match` | `$drft match` |
| Track applications | `/drft track` | `$drft track` |

These are messages to your agent. The [terminal commands](#commands) below run the checker directly.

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

`drft check` checks proposed edits against your original lines, confirmed facts and job description. The first four tells block an edit; the others warn.

`drft lint` works on a resume by itself. It catches writing tells, but cannot establish whether a fact was invented or whether an edit changed your voice. Those checks need the skill’s workspace.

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

Your agent runs these for you. To run one yourself, use `npx drft-resume` in place of `drft`, or run `node plugins/drft/skills/drft/scripts/drft.mjs` from a clone of this repository.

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

Use `--json` with `lint`, `check` or `match` for machine-readable results. Use `--dir <path>` to select a workspace other than `./drft`.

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

The checker runs locally and makes no network calls. Tailoring uses your chosen agent and model, so the resume and job description you share are subject to that service’s privacy settings.

Keep your workspace private. Never commit a real resume to a public repository.

## FAQ

**Is this a resume builder?** No. It edits the resume you already have. It won't write one from scratch.

**Does it work in a regular ChatGPT chat?** This repository supports Codex and Claude. Other agents that read skills may work, but we only test Claude and Codex.

**What about PDF and Word files?** Your agent extracts the text with a tool, transcribes it word for word into `resume.md`, and `drft init --source` checks that every number and name matches the original. Output is a clean, single-column page you print to PDF.

**Can it guarantee an interview?** No. It makes what's true about you easy to see, and blocks the common ways an AI adds what isn't.

**Is the checker perfect?** No. It's a set of rules, and rules miss things: a claim reworded with no number, tool or outcome verb can get past it. Warnings are advisory, and a passing check is not a guarantee that every claim is true. Review each edit. Report anything the checker misses or flags wrongly.

## Contributing

False positives are the most useful report you can send. A tell that fires on a line it shouldn't is a bug. See [CONTRIBUTING.md](CONTRIBUTING.md).

```bash
git clone https://github.com/myekini/drft-skill && cd drft-skill
npm test
```

## License

[MIT](LICENSE). DRFT is also an editor app in progress at [usedrft.com](https://usedrft.com).
