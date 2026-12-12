<div align="center">

<a href="https://usedrft.com/skill">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/hero-dark.png">
    <img alt="DRFT. Tailored. Not invented." src=".github/assets/hero-light.png" width="100%">
  </picture>
</a>

[![CI](https://github.com/myekini/drft-skill/actions/workflows/ci.yml/badge.svg)](https://github.com/myekini/drft-skill/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/drft-resume?label=npm&color=111111)](https://www.npmjs.com/package/drft-resume)
[![License: MIT](https://img.shields.io/badge/license-MIT-111111)](LICENSE)

[Install](#install) · [See an edit](#how-it-works) · [Try the checker](https://usedrft.com/skill#check) · [Documentation](#documentation)

</div>

**A free resume skill for Claude Code and Codex.** Bring your resume and a job description. DRFT strengthens your lines, puts the most relevant experience first, and adds only facts you confirm. It keeps your voice. You choose every change.

Open the PDF or Word file for the job and read each changed line aloud. The accompanying `changes.md` explains the edits and helps you prepare to discuss them in an interview. Your original resume stays intact.

## Install

**Claude Code** · Run both commands inside Claude Code:

```text
/plugin marketplace add myekini/drft-skill
/plugin install drft@drft
```

**Codex** · Run this in your terminal and choose Codex when prompted:

```bash
npx skills add myekini/drft-skill
```

Attach your PDF, Word file, or resume text and say:

> Set up DRFT with my resume.

Then paste a job description and ask it to tailor your resume.

In Claude Code you can also use the commands: `/drft:setup`, `/drft:tailor`, `/drft:status`.

Requires Node 18 or later. The skill is free and MIT licensed; tailoring uses your own Claude or Codex plan.

<details>
<summary>Using the Claude app?</summary>

Package the contents of [the skill folder](plugins/drft/skills/drft) as a ZIP and upload it under Settings → Capabilities → Skills. Turn on code execution so the checker can run.

</details>

## How it works

The job asks for pipelines at scale. Your resume says:

> Built data pipelines for product teams.

DRFT asks for the detail that would make the line stronger:

> **DRFT:** How many pipelines did you build, and who used them?
>
> **You:** About 40, used by six product teams.

It proposes:

> Built **40** data pipelines **used by six** product teams.

The edit passes the code check because the numbers came from a fact you confirmed. Accept it or keep your original wording. Accepted edits build the version for that job as a PDF and a Word file.

This example uses the [Alex Morgan sample](examples/alex-morgan.md). The confirmed-fact edit is also covered by the [checker tests](test/drft.test.mjs).

## What it improves

- **Stronger lines.** Replace vague duties with specific work and results, using your vocabulary. If a fact is missing, DRFT asks.
- **The right order.** Move the line most relevant to the job to the top of its role. Hide what does not help this application.
- **More of your experience.** Add a new bullet from a fact you confirmed, with a citation back to that fact. Your original resume stays unchanged.
- **Help remembering.** Can't recall a number? DRFT asks concrete questions, reads a review or pull request you share, and keeps the line in words rather than guess.

Every proposed change is checked in code before you decide.

## What you get for each job

- **A PDF and a Word file**, one clean column, with the page count. A copy goes in `drft/resumes/<date> <Company> - <Role>/`, so every version you send is kept, named for the job.
- **A match score out of 100**: requirements shown (60), the posting's keywords (25) and a format any parser can read (15). Strong is 85 and up, fair 65 to 84, stretch below. It's DRFT's rules, not an ATS result or the odds of an interview.
- **An honest fit table.** Each requirement is supported, buried, a real gap, or unclear. Unclear ones ("top company", eligibility) are listed, never counted.
- **`changes.md`**: what changed, where each new number or name came from (your original resume, something you told DRFT, or a document you shared), and what an interviewer may ask about it.

The check confirms that every claim traces to what you gave it. It can't confirm that what you gave it is true. That part is yours.

## Try the checker

[Check your resume in your browser](https://usedrft.com/skill#check). Free, no account, nothing uploaded.

Or check a Markdown or plain-text resume in your terminal:

```bash
npx drft-resume lint resume.md
```

`npx` may download the published package on first use. The checker itself makes no network calls and uses no AI. For the latest rules, use the skill from this repository.

Standalone lint finds writing and resume-structure problems. Checking invented facts needs your original resume and confirmed facts, which the skill compares during tailoring.

## Privacy and limits

Your workspace is a folder on your machine. Tailoring shares your resume and job description with your chosen agent and model, under that service’s privacy settings. Keep real resumes out of public repositories.

The checker is a set of rules. It can miss a claim or flag good wording. A passing check is not proof that every claim is true. Review each edit.

## Documentation

| You want to… | Read |
|---|---|
| Use commands or read match scores | [Usage guide](docs/usage.md) |
| Understand checks and limitations | [Checker rules](plugins/drft/skills/drft/reference/tells.md) |
| Tailor a resume to a specific posting | [Worked tailoring example](https://usedrft.com/guides/tailor-resume-to-job-description) |
| Strengthen a bullet without a number | [Examples without metrics](https://usedrft.com/guides/resume-bullets-without-metrics) |
| Explore your workspace | [Workspace format](plugins/drft/skills/drft/reference/format.md) |
| Inspect the tailoring process | [Tailoring playbook](plugins/drft/skills/drft/reference/tailor.md) |

[Examples](examples) · [Changelog](CHANGELOG.md) · [Report a false positive](https://github.com/myekini/drft-skill/issues/new?template=false-positive.yml)

## Contributing

False positives are especially useful: a rule that fires on a line it should not is a bug. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and tests.

## License

[MIT](LICENSE). The [DRFT app](https://usedrft.com) is an editor in development. The skill and checker are available today.
