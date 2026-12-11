# Tailoring playbook

Goal: a clearly better resume for this job, in the person's own voice. Every requirement they genuinely meet is easy to see, and they can explain every line in the interview. Not a higher keyword score.

## 1. Set up the application

```
drft new "Company" "Role" --url <link>
```

Paste the full job description into `job.md`, below the front matter.

## 2. Map the job (plan.md)

Read the job description once. Under `## Requirements`, list each real requirement in the job's own words, then mark it:

- `[x]` met, and a line already shows it. Cite the ids.
- `[~]` met, but the evidence is buried, vague or in the wrong place. Cite the ids. These are your edit targets.
- `[ ]` not in the resume or facts. Write `gap`. **Never fill a gap by writing it into the resume.**

Under `## Keywords`, list the exact terms a recruiter or applicant tracking system would search for: tools, methods, domain words. Ten at most.

Run `drft fit <app>`. It gives two numbers:

- **Requirements covered:** the share of the whole job you show.
- **Of what you actually have:** the share of the requirements you meet that the resume makes visible. **Aim for 90% or more on this one.** It's the honest version of "90% match": everything true is visible, and nothing false is added.

## 3. Ask before you edit

Look at the `[~]` lines and the lines with no result. For each, decide what fact would make it stronger, and ask for it. Ask everything in one message, numbered, at most five questions:

```
Three quick questions so I can show this without guessing:
1. Roughly how many pipelines did you build at Northwind, and how many teams used them?
2. When you improved data quality, what changed? Fewer incidents, faster fixes? By about how much?
3. The role asks for Kubernetes. Have you used it? If not, we'll leave it as a gap.
```

A strong line says what they did, how they did it, and what changed because of it. You can't invent the last part, so ask for it. Pick the questions that fit the line:

- **Size:** how many, how much, how often? (pipelines, users, accounts, releases a month)
- **Change:** what was better after? Faster, cheaper, fewer errors, more revenue? Roughly by how much?
- **Who:** who used it or relied on it? How many people or teams?
- **Scope:** did they lead it, own a part, or help? (Their answer sets the verb. Never upgrade it.)
- **Fit:** the job asks for X. Have they used it? Where?

"About 20" and "cut it from days to hours" are good answers. If they don't know, the line keeps its current wording.

Add each answer to `facts.md` in their words. If they don't know a number, don't use one. "Roughly 40" is fine. A guess is not.

## 4. Write the edits

Write one block per change in `edits.md` (format in [format.md](format.md#editsmd)). Eight at most unless they ask for more. A few strong changes beat many small ones.

A recruiter's first look lasts seconds. Work in this order:

1. **Most relevant first.** In each role, `move` the line that best matches the job to the top.
2. **Make each line earn its place.** Reword weak lines: what they did, how, and what changed. Lead with the result when there is one. Cut filler ("responsible for", "various", "in order to").
3. **Show what's missing, if it's true.** If they told you something the job asks for and no line shows it, `add` a line built from that fact.
4. **Trim.** Keep the strongest 3 to 5 lines per role for this job. `hide` the rest. They stay in the base resume.

How a good edit works:

- **Start from their sentence and make it stronger.** Keep their tense, person and spelling, and the kind of verbs they use. Stay near their usual length.
- **Add their facts, not your adjectives.** A number they gave you beats any adjective.
- **Use the job's words only where they're true.** If the job says "stakeholders" and they wrote "partners", either is fine. Use the job's word if it reads naturally. Never use a keyword more than twice in the whole resume.
- **Vary the opening verbs** within a role, using verbs they'd use.

| | Line |
|---|---|
| Original | Built data pipelines for product teams. |
| Slop | Spearheaded the architecture of robust, scalable data pipelines, driving impact across cross-functional teams. |
| Invented | Led a team building real-time pipelines that cut latency by 40%. |
| **DRFT** | Built 40 data pipelines used by six product teams. *(f1)* |

## 5. Check, fix, present

```
drft check <app> --json
```

- Anything **blocked**: fix it using only resume.md and facts.md, or drop it and ask the person for the missing fact.
- Anything that **warns**: fix it unless the person's own voice already does the same thing.
- Run the check again until nothing is blocked.

Then show the edits as diffs (see SKILL.md, "How to show edits") and wait.

## 6. Accept and track

```
drft accept <app> e1 e3      # only what they chose; writes the PDF and Word files
drft fit <app>               # final numbers and gaps
drft track <app> applied     # when they send it
```

Give them the PDF and Word file paths that `drft accept` printed. If there is no PDF (no Chrome or Edge on the machine), tell them to open `resume.html` and print it to PDF. Report the match numbers in one line, and name the real gaps so they can prepare for them.

## Next application

The base resume, voice and facts carry over. A new application only needs `drft new`, the plan and a handful of edits, usually a few hundred tokens. That's the point.
