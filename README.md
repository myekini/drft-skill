# DRFT

**Tailored. Not invented.**

A resume skill for Claude, Codex, Cursor and any agent that reads skills. It tailors your resume to a job description the way you'd want a sharp editor to: small edits to lines you already wrote, in your own voice, using only facts you gave it. A checker that runs **without AI and without an API key** blocks anything invented before you ever see it.

```bash
npx drft-resume lint resume.md
```

```
DRFT lint · resume.md  · 6 lines · no AI used

   9  Spearheaded various cross-functional initiatives to deliver innovative, best-in-class…
        ! Buzzword soup: "spearheaded"
        ! Buzzword soup: "best-in-class"
        ! Vague quantifier: "various"
        ! No result: no number or outcome
  12  Helped with numerous launches across multiple markets.
        ! Weak opener: opens with "helped with"
        ! Vague quantifier: "numerous"

27 tells in 6 of 6 lines.
A recruiter has read these exact words a thousand times today.
```

---

## Why

Every AI resume tool does the same three things:

1. **It makes things up.** "Improved data quality **by 40%**." Nobody measured 40%. It was in the job description.
2. **It erases you.** Your sentences come back as "results-driven, cross-functional, impactful". So does everyone else's.
3. **It forgets.** Next application, you paste the resume again, explain yourself again and pay for the tokens again.

DRFT does none of them, and it proves it in code.

## What it does

| | |
|---|---|
| **Edits, not rewrites** | Proposes changes to single lines, as diffs. Headings, titles, employers and dates can't be touched. Nothing changes until you accept it. |
| **No invented facts** | Every number and named thing in an edit must come from your resume or from `facts.md`, the facts you confirmed. If a line needs a number DRFT doesn't have, it asks you. |
| **Your voice, measured** | `voice.md` is a fingerprint measured from your own resume: length, verbs, tense, punctuation, spelling. Edits that drift get flagged. |
| **Honest match** | `drft match` maps every requirement in the job to the lines that prove it. Target: 90% of what you actually have, made visible. Gaps stay gaps. |
| **Every application tracked** | One folder per job, with the job description, edits and the exact version you sent. `drft list` shows where everything stands. |
| **Cheap on tokens** | The AI reads your resume once and writes only small edit blocks. The checker builds the final version. A new application costs a few hundred tokens, not a full rewrite. |

## The 12 tells of resume slop

`drft check` catches all of these in code. The first four **block** an edit outright.

| # | Tell | |
|---|---|---|
| 1 | **Phantom metric** | A number nobody gave it. |
| 2 | **Borrowed claim** | A skill or tool copied from the job description. |
| 3 | **Title creep** | "Worked with" becomes "Led". |
| 4 | **Silent deletion** | A number, tool or name you wrote disappears. |
| 5 | Buzzword soup | Leveraged, spearheaded, results-driven. |
| 6 | Voice drift | Twice as long as anything you write. |
| 7 | The "I" slip | First person on a resume that never used it. |
| 8 | Tense flip | A finished role in the present tense. |
| 9 | Vague quantifier | "Various", "numerous", "multiple". |
| 10 | Em-dash tell | Em dashes from a writer who never uses them. |
| 11 | Keyword stuffing | The same keyword, again and again. |
| 12 | Weak opener | "Responsible for", "Helped with". |

Full list with examples: [reference/tells.md](plugins/drft/skills/drft/reference/tells.md).

## What a tailoring pass looks like

You paste a job description. DRFT maps it, asks what it needs, then proposes:

```
e1 · b4  Built ~~data pipelines for~~ 40 data pipelines used by six product teams.
         Uses the numbers you gave me. The role asks for pipelines at scale.

I didn't change the data quality line. The job mentions 40%, but you haven't
told me a number. What improved, and by how much?

Kubernetes is in the job description and not on your resume. Have you used it?
If not, it's a gap, and that's fine.
```

Behind that reply, `drft check` blocked two edits the model first wrote:

```
  e2 b3 · blocked
    + Worked with analytics and product stakeholders to improve data quality by 40%.
    ✕ Phantom metric (tell 1): "40%" isn't in your resume or facts.md. It appears in the job description.

  e3 b2 · blocked
    + Led a team running batch and streaming ETL on Kubernetes — spearheading 400M events daily.
    ✕ Borrowed claim (tell 2): "Kubernetes" isn't in your resume or facts.md. It was copied from the job description.
    ✕ Title creep (tell 3): "led" claims more scope than the original line.
    ! Buzzword soup (tell 5): "spearheading" is chatbot vocabulary. You don't use it.
    ! Em-dash tell (tell 10): An em dash, from a writer who never uses them.
```

## Install

**Claude Code**

```
/plugin marketplace add myekini/drft-skill
/plugin install drft@drft
```

**Any agent that reads skills** (Claude Code, Codex, Cursor, Gemini CLI, GitHub Copilot, OpenCode and others)

```bash
npx skills add myekini/drft-skill
```

**Claude apps:** download [`plugins/drft/skills/drft`](plugins/drft/skills/drft) as a ZIP and upload it under Settings → Capabilities → Skills. Turn on code execution so the checks run.

**Manual:** copy `plugins/drft/skills/drft` into your agent's skills folder, such as `~/.claude/skills/drft`.

**Just the checker:** `npx drft-resume lint resume.md`. Needs Node 18 or later and nothing else.

## Use

Talk to your agent normally, or call the commands directly:

```
/drft init            set up with your resume (PDF, Word or text)
/drft lint            find resume slop
/drft tailor          paste a job description
/drft match           honest coverage and real gaps
/drft track           what you sent where, and what happened
```

Your workspace is plain Markdown in `./drft/`. Put it in a private git repo and every application is a commit. **Never commit your real resume to a public repo.**

<details>
<summary>Checker commands</summary>

```
drft init <resume.md>          set up a workspace and measure your voice
drft lint [file]               find resume slop in any resume
drft tells                     the 12 tells
drft voice                     re-measure your voice fingerprint
drft new "Company" "Role"      start an application
drft check <app>               check proposed edits for invented facts
drft accept <app> <e1…|all>    accept edits that pass
drft reject <app> <e1…|all>    keep your own wording
drft build <app>               write the tailored resume.md and resume.html
drft match <app>               requirement coverage, gaps and keywords
drft status <app> <status>     drafting | applied | interview | offer | rejected | withdrawn
drft list                      every application and where it stands
```

Add `--json` to any command for machine-readable output, and `--dir <path>` to use a workspace somewhere other than `./drft`.
</details>

## Privacy

Everything stays on your machine. The checker makes no network calls. Your resume goes to whichever AI model you already use, and only when you ask it to do something.

## How it's built

```
plugins/drft/skills/drft/
  SKILL.md                 instructions the agent follows
  reference/format.md      the workspace and file formats
  reference/tailor.md      the tailoring playbook
  reference/tells.md       the 12 tells, with examples
  scripts/drft.mjs         the checker: zero dependencies, no AI
examples/                  a sample resume and a sloppy one to lint
test/                      node --test
```

## DRFT, the app

This skill is the open core of [DRFT](https://drft.io), an editor where AI edits and you decide. The app adds a canvas, live diffs, your facts and applications synced across every AI you use, and templates. [Join the waitlist](https://drft.io/#waitlist-cta).

## License

MIT
