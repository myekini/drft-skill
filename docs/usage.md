# Using DRFT

[← README](../README.md)

The skill improves a resume you already have. Your agent proposes changes, the checker checks them, and you choose what to accept.

## Agent commands

Say what you want in plain language, or invoke the skill explicitly:

| Task | Claude Code | Codex |
|---|---|---|
| Set up your resume | `/drft init` | `$drft init` |
| Check your wording | `/drft lint` | `$drft lint` |
| Tailor for a job | `/drft tailor` | `$drft tailor` |
| See coverage and gaps | `/drft match` | `$drft match` |
| Track applications | `/drft track` | `$drft track` |

These are messages to your agent, not shell commands. Attach your PDF or Word file when setting up, then paste the job description when tailoring. Your agent extracts the original text and checks the import before proposing improvements. See [importing a resume](../plugins/drft/skills/drft/reference/format.md#importing-a-resume) for the exact process.

## A tailoring session

1. **Map the job.** Match each requirement to evidence in your resume, or mark it as a real gap.
2. **Ask for facts.** If a line needs a result or a clearer sense of scale, DRFT asks. Confirmed answers go into `facts.md` for future applications.
3. **Improve the resume.** Put relevant experience first, strengthen weak wording, add a bullet only from confirmed facts, and hide what does not fit this job. Moves stay within the same role; added bullets must cite their source fact.
4. **Check the changes.** Code checks each proposed change. Blocked changes are fixed or dropped before they are shown to you.
5. **Choose.** Accept an edit or keep your wording. Each decision rebuilds the job’s `resume.md` and `resume.html`. Open the HTML file and use your browser’s print dialog to save a PDF.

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
| `drft init` | Re-check and re-measure after you edit the base resume or confirmed facts |
| `drft lint [file]` | Find writing tells and common resume problems. `--tells` lists the 12 tells |
| `drft new "Company" "Role"` | Start an application |
| `drft check <app>` | Check proposed changes, the import, and the version to send. Exits 1 if anything is blocked |
| `drft accept <app> <e1 … \| all>` | Accept changes that pass and rebuild the version to send |
| `drft reject <app> <e1 … \| all>` | Keep your wording and rebuild the version to send |
| `drft match <app>` | Report requirement coverage, real gaps, and keywords |
| `drft track [<app> <status>]` | List applications or set a status: `drafting`, `applied`, `interview`, `offer`, `rejected`, or `withdrawn` |

`<app>` is the application folder’s slug; the company name can also resolve an application when it is unambiguous. Use `--dir <path>` to select a workspace other than `./drft`, and `--json` with `lint`, `check`, or `match` for structured results.

## Match scores

DRFT reports two numbers so an actual gap is not confused with experience that is merely hard to find. Example output from the Ledgerline sample:

```text
Requirements covered:      70%
Of what you actually have: 88%
Keywords present:          4 of 5

Real gaps
  Kubernetes and Terraform
```

- **Requirements covered:** how much of the job your resume visibly supports.
- **Of what you actually have:** how much of the experience you meet is easy to see. DRFT aims for 90% or more here.

In this example, some relevant experience is buried. Kubernetes and Terraform remain a real gap. A requirement only counts fully when the cited lines support it. These are rule-based coverage measures, not predictions of an interview or an ATS ranking.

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

**Does a clean check guarantee an interview?** No. Rules can miss a reworded claim and can produce false positives. Review every change and every fact. [Report a false positive](https://github.com/myekini/drft-skill/issues/new?template=false-positive.yml) with anonymised text.
