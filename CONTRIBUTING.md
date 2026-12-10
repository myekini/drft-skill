# Contributing

Thanks for helping. DRFT has one job: help people tailor a resume without anything false or generic getting in. Contributions are judged against that.

## The most useful contribution: false positives

A tell that fires on a line it shouldn't is a bug, and the worst kind for this project. If `drft lint` or `drft check` flags something that is fine, [open a false positive report](https://github.com/myekini/drft-skill/issues/new?template=false-positive.yml) with the line (anonymised) and the finding.

## Setup

```bash
git clone https://github.com/myekini/drft-skill
cd drft-skill
npm test
```

Node 18 or later. There are no dependencies to install, and there won't be: the checker has to run anywhere with `npx` and no setup.

## Where things live

| Path | What |
|---|---|
| `plugins/drft/skills/drft/SKILL.md` | Instructions the agent follows |
| `plugins/drft/skills/drft/reference/` | Playbooks the agent loads when needed |
| `plugins/drft/skills/drft/scripts/drft.mjs` | The CLI |
| `plugins/drft/skills/drft/scripts/lib/tells.mjs` | The 12 tells and the guard rails |
| `plugins/drft/skills/drft/scripts/lib/text.mjs` | Number and term extraction |
| `test/drft.test.mjs` | Tests |

## Rules for changes

- **Every change to a tell comes with a test**: one line that should fire, and one that shouldn't.
- **Blocking is reserved for invention.** Only the four blocking tells (phantom metric, borrowed claim, title creep, silent deletion) may stop an edit. Style problems warn.
- **Prefer missing a tell to flagging a good line.** A false positive teaches people to ignore the checker.
- **The names of the 12 tells are fixed.** They're used across the skill, the docs and usedrft.com. Open an issue before renaming one.
- **No AI in the checker.** Everything in `scripts/` must be deterministic and work offline.
- **Write like the product.** Short sentences, no buzzwords, no em dashes. Run `drft lint` on your own copy if you're unsure.

## Pull requests

Keep them small and focused. Describe what changes for the person using DRFT, and include the output of `npm test`.
