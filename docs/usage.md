# Using DRFT

[← README](../README.md)

The skill improves a resume you already have. Your agent proposes changes, the checker checks them, and you choose what to accept.

## Agent commands

Say what you want in plain language, or use a command:

| Task | Claude Code | Codex |
|---|---|---|
| Set up your resume | `/drft:setup` | `$drft set up my resume` |
| Tailor for a job | `/drft:tailor` + the job description | `$drft tailor` + the job description |
| See your applications | `/drft:status` | `$drft track` |
| Check your wording | `/drft:drft lint` | `$drft lint` |

These are messages to your agent, not shell commands. Attach your PDF or Word file when setting up, then paste the job description when tailoring. Your agent extracts the original text and checks the import before proposing improvements. See [importing a resume](../plugins/drft/skills/drft/reference/format.md#importing-a-resume) for the exact process.

## A tailoring session

1. **Map the job.** Match each requirement to evidence in your resume, or mark it as a real gap.
2. **Ask for facts.** If a line needs a result or a clearer sense of scale, DRFT asks. Confirmed answers go into `facts.md` for future applications.
3. **Improve the resume.** Put relevant experience first, strengthen weak wording, add a bullet only from confirmed facts, and hide what does not fit this job. Moves stay within the same role; added bullets must cite their source fact.
4. **Check the changes.** Code checks each proposed change. Blocked changes are fixed or dropped before they are shown to you.
5. **Choose.** Accept an edit or keep your wording. Each decision writes the files to send: `<Name>-Resume.pdf` and `<Name>-Resume.docx` in the job’s folder. The PDF needs Chrome, Edge, Chromium or Brave on your machine; without one, open `resume.html` and print it to PDF.

The base resume stays unchanged when you tailor or accept edits for a job. To update the base itself, edit `drft/resume.md`, then ask DRFT to re-check it and re-measure your style.

## Terminal commands

Your agent normally runs these for you. To run one yourself, replace `drft` with `npx drft-resume`, or run the source directly from a clone:

```bash
node plugins/drft/skills/drft/scripts/drft.mjs help
```

`npx` uses the published npm release. The source in this repository may contain newer rules or features. Node 18 or later is required; the checker has no runtime dependencies.

| Command | Does |
|---|---|
| `drft init <resume.md> --source <original.txt>` | Import a Markdown resume, measure your style, and check it against the original text |
| `drft sync` | Re-check and re-measure after you edit the base resume or confirmed facts |
| `drft lint [file]` | What a recruiter notices: writing tells and common resume problems, in a `.md` or `.txt` file. `--tells` lists the 12 tells |
| `drft new "Company" "Role"` | Start an application |
| `drft check <app>` | Check proposed changes, the import, and the version to send. Exits 1 if anything is blocked |
| `drft accept <app> <e1 … \| all>` | Accept changes that pass and write the PDF and Word files |
| `drft reject <app> <e1 … \| all>` | Keep your wording and rewrite the files |
| `drft fit <app>` | Report requirement coverage, real gaps, keywords and the match score |
| `drft export <app>` | Rewrite the PDF and Word files without changing anything. `--no-pdf` skips the PDF |
| `drft track [<app> <status>]` | List applications or set a status: `drafting`, `applied`, `interview`, `offer`, `rejected`, or `withdrawn` |

`<app>` is the application folder’s slug; the company name can also resolve an application when it is unambiguous. Use `--dir <path>` to select a workspace other than `./drft`, and `--json` with `lint`, `check`, or `fit` for structured results. The old names `match` and `init` with no file still work.

## Fit scores

`drft fit` leads with the requirement table, because a single percentage hides what matters. Example:

```text
  Payment reconciliation at scale       Supported              b9, f2
  Cloud cost reporting                  Supported              b2
  Kubernetes                            Gap                    gap
  Experience at a top company           Unclear                the posting doesn't define "top"

  Match score 80/100 fair
    Requirements 40/60  67% of 3 clear requirements shown
    Keywords     25/25  4 of 4 of the posting's keywords present
    Format       15/15  contact, standard sections, dated roles, length, plain text

  Of what you actually have, visible: 100%  ✓
  Clear requirements covered:        67%  (3 clear, 1 unclear and not counted)
```

- **Supported, buried or weak, gap, unclear.** Unclear means the posting is vague or depends on something unconfirmed, like country eligibility. Settle it with the recruiter; it is never counted.
- **Of what you actually have, visible:** how much of the experience you meet is easy to see. DRFT aims for 90% or more.
- **Clear requirements covered:** how much of the clearly stated job your resume shows.

A requirement only counts fully when a line on the page supports it. One backed only by something you told DRFT is true but not yet visible, so it counts half. These are rule-based measures, not predictions of an interview or an ATS ranking.

**The match score** sums those up: requirements shown (60 points), the posting's keywords present (25) and format (15: contact details, standard section names, dated roles, two pages at most, plain text). 85 and up is strong, 65 to 84 fair, below 65 a stretch. Requirements carry most of the weight, so keywords alone can't make a weak fit look strong. It is not an ATS result and does not predict interviews. It appears in `drft fit`, after every accept, in `changes.md`, and in the tracker.

Every accepted version is also saved in `drft/resumes/<date> <Company> - <Role>/` (PDF, Word file and `changes.md`), one folder per job.

The agent writes the requirement map; the checker validates its citations. Review that map as well as the score.

## Checks and files

- [The 12 tells, guard rails, and resume checks](../plugins/drft/skills/drft/reference/tells.md): four tells block an edit; the others warn. Structural checks also protect locked lines, source facts, and the version you send.
- [The workspace format](../plugins/drft/skills/drft/reference/format.md): your base resume, original text, measured style, confirmed facts, tracker, and per-job versions.
- [The tailoring playbook](../plugins/drft/skills/drft/reference/tailor.md): the full procedure your agent follows.

Standalone lint can spot writing and structure problems without knowing the job or original resume. It cannot establish whether a fact was invented or whether an edit changed your voice. Those comparisons need the skill’s workspace.

## Common questions

**Can it write my resume from scratch?** No. Start with your existing resume. DRFT can add a bullet for experience you confirm, but it does not invent experience for you.

**Can I use it in a regular ChatGPT chat?** This repository supports Claude and Codex. Other agents that read skills may work, but only Claude and Codex are tested. The Claude app needs code execution enabled for automatic checks.

**Where does my resume go?** The checker itself runs locally and makes no network calls. Tailoring uses your chosen agent and model, whose privacy settings apply. The browser checker uploads nothing. Keep your local workspace private.

**Does a clean check mean everything is true?** No. It means every number and name traces to your original resume or to facts you confirmed. If your original says something untrue, the check can't know. `changes.md` shows where each new claim came from.

**Does a clean check guarantee an interview?** No. Rules can miss a reworded claim and can produce false positives. Review every change and every fact. [Report a false positive](https://github.com/myekini/drft-skill/issues/new?template=false-positive.yml) with anonymised text.
