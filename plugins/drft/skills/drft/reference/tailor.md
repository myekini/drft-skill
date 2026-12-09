# Tailoring playbook

Goal: make every requirement the person genuinely meets **easy to see**, in their own words. Not a higher keyword score: a resume they can defend line by line in the interview.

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

Run `drft match <app>`. It gives two numbers:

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

Add each answer to `facts.md` in their words. If they don't know a number, don't use one. "Roughly 40" is fine. A guess is not.

## 4. Write the edits

For each target line, write one block in `edits.md` (format in [format.md](format.md#editsmd)). Six edits at most unless they ask for more. A few strong edits beat many weak ones.

How a good edit works:

- **Start from their sentence.** Keep the verb, structure and length. Change the fewest words that fix it.
- **Add their facts, not your adjectives.** A number they gave you beats any adjective.
- **Use the job's words only where they're true.** If the job says "stakeholders" and they wrote "partners", either is fine. Use the job's word if it reads naturally. Never use a keyword more than twice in the whole resume.
- **Hide, don't delete.** If a line is irrelevant to this job and space is tight, propose `hide`. It stays in the base resume.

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

## 6. Accept, build, track

```
drft accept <app> e1 e3      # only what they chose
drft build <app>             # writes resume.md and resume.html for this application
drft match <app>             # final numbers and gaps
drft status <app> applied    # when they send it
```

Tell them where `resume.html` is and to print it to PDF. Report the match numbers in one line, and name the real gaps so they can prepare for them.

## Next application

The base resume, voice and facts carry over. A new application only needs `drft new`, the plan and a handful of edits, usually a few hundred tokens. That's the point.
