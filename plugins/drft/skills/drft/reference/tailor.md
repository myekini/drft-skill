# Tailoring playbook

Goal: a clearly better resume for this job, in the person's own voice. Every requirement they genuinely meet is easy to see, they can explain every line in the interview, and they leave with files ready to send. Not a higher keyword score.

## 1. Set up the application

```
drft new "Company" "Role" --url <link>
```

Paste the full job description into `job.md`, below the front matter.

## 2. Read the job, then say how much tailoring it supports

Before mapping anything, judge the posting and tell the person in one line:

- **Specific** (named tools, responsibilities, team, outcomes): real tailoring is possible.
- **Generic** (a list of traits, "top talent", "fast-paced"): only a light, focused adaptation is honest. Say so: "This posting is generic, so I'll make a focused adaptation, not a heavily targeted one."

Never imply a resume is precisely targeted when the posting gave nothing to target.

## 3. Pick the story (whole resume, before any line)

A recruiter reads the resume as one story in seconds. Before line edits, decide in two or three sentences:

- **The angle.** Which part of their history does this job care about? A career that spans ML, product, engineering and FinOps tells a different story for each role. Pick one and say it out loud: "For this role, lead with payments data engineering; FinOps is supporting evidence."
- **What leads.** Which roles and lines carry that story. Those get moved up within their role and strengthened.
- **What steps back.** Lines that distract from this story get hidden for this version. They stay in the base resume.
- **Length.** One page for under about ten years of experience, two at most. `drft accept` reports the page count.
- **Repetition and gaps.** The same achievement told twice, the same verb everywhere, a chronology a recruiter can't follow. Name them.

Titles, employers and dates never change. The story is told through order, emphasis and what's shown, not by renaming anything.

## 4. Map the job (plan.md)

Under `## Requirements`, list each real requirement in the job's own words, then mark it:

- `[x]` met, and a line shows it. Cite the ids (`b4`), or a confirmed fact (`f2`).
- `[~]` met, but the evidence is buried, vague or in the wrong place. Cite the ids. These are your edit targets.
- `[ ]` not in the resume or facts. Write `gap`. **Never fill a gap by writing it into the resume.**
- `[?]` unclear. The posting doesn't define it ("top company"), or it depends on something unconfirmed (country eligibility, clearance, a preference). Add a short note. Don't guess, and don't call it met or missing.

Under `## Keywords`, list the exact terms a recruiter or tracking system would search for: tools, methods, domain words. Ten at most.

Run `drft fit <app>`. It prints the requirement table first, then:

- **Of what you actually have, visible:** the share of requirements they meet that the resume shows. **Aim for 90%.** It's the honest version of "90% match".
- **Clear requirements covered:** the share of the clear requirements the resume shows. Unclear rows aren't counted.

When you report fit, lead with the table, not the percentage. Name the unclear rows and what would settle them.

## 5. The evidence interview

Most good material is in the person's memory, not on the page. Ask before you edit, in one message, numbered, five questions at most.

Start from the `[~]` rows and the lines with no result. A strong line says what they did, how, and what changed because of it. You can't invent the last part, so ask:

- **Size:** how many, how much, how often? (pipelines, users, accounts, releases a month)
- **Change:** what was better after? Faster, cheaper, fewer errors, more revenue? Roughly by how much?
- **Who:** who used it or relied on it? How many people or teams?
- **Scope:** did they lead it, own a part, or help? (Their answer sets the verb. Never upgrade it.)
- **Fit:** the job asks for X. Have they used it? Where?

**When they say "I don't remember", don't stall and don't guess.** Help them remember:

1. **Ask what they actually did, concretely.** Offer options from the kind of work: "On that model, did you clean the training data, change features, tune thresholds, fix the serving code, or set up monitoring?" "On that pipeline, was it a new build, a migration, or fixing a slow one?" Picking from a list is easier than recalling from nothing.
2. **Ask for before and after, not a number.** "What was slow or painful before you started? What was different when you left?" A before and after in words is a real result.
3. **Ask for something you can read.** A performance review, a pull request, a project doc, a slide deck, a dashboard screenshot, a launch announcement, a thank-you message. If they share one, read it and record what you find as `(evidence: what it was, date)`.
4. **Accept "roughly".** "About 20", "from days to hours", "most of the tier-1 tickets" are good answers.
5. **If nothing comes back, keep it qualitative and true.** "Refactored the loan-application codebase, which made processing noticeably faster" is honest. A made-up "by 35%" is not. Tell them the line stays as it is, or gets a result in words, and that's fine.

Add each answer to `facts.md` in their words, with its source: `(told DRFT, date)` or `(evidence: …, date)`.

## 6. Write the edits

Write one block per change in `edits.md` (format in [format.md](format.md#editsmd)). Eight at most unless they ask for more. A few strong changes beat many small ones.

Follow the story from step 3:

1. **Most relevant first.** In each role, `move` the line that best matches the job to the top.
2. **Make each line earn its place.** Reword weak lines: what they did, how, and what changed. Lead with the result when there is one. Cut filler ("responsible for", "various", "in order to").
3. **Show what's missing, if it's true.** If they told you something the job asks for and no line shows it, `add` a line built from that fact.
4. **Trim.** Keep the strongest 3 to 5 lines per role for this job. `hide` the rest.

How a good edit works:

- **Start from their sentence and make it stronger.** Keep their tense, person and spelling, and the kind of verbs they use. Stay near their usual length.
- **Add their facts, not your adjectives.** A number they gave you beats any adjective.
- **Use the job's words only where they're true.** Never use a keyword more than twice in the whole resume.
- **Vary the opening verbs** within a role, using verbs they'd use.

| | Line |
|---|---|
| Original | Built data pipelines for product teams. |
| Slop | Spearheaded the architecture of robust, scalable data pipelines, driving impact across cross-functional teams. |
| Invented | Led a team building real-time pipelines that cut latency by 40%. |
| **DRFT** | Built 40 data pipelines used by six product teams. *(f1)* |

## 7. Check, fix, present

```
drft check <app> --json
```

- Anything **blocked**: fix it using only resume.md and facts.md, or drop it and ask for the missing fact.
- Anything that **warns**: fix it unless the person's own voice already does the same thing.
- Run the check again until nothing is blocked.

Then show the edits as diffs (see SKILL.md, "How to show edits") and wait.

**Say exactly what the check means.** It confirms every number and name traces to their original resume or facts.md. It does not confirm the original or the facts are true. Never say "verified" or "fact-checked". Say "consistent with what you gave me".

## 8. Deliver

```
drft accept <app> e1 e3      # only what they chose; writes the PDF, Word file and changes.md
drft fit <app>               # the final table and match score (re-mark plan.md first)
drft track <app> applied     # when they send it
```

Hand over, in this order and briefly:

1. **The files:** the PDF and Word paths `drft accept` printed, the page count, and the saved copy in `drft/resumes/<date> <Company> - <Role>/`. If it's over two pages, hide more before calling it done. If there's no PDF (no Chrome or Edge), tell them to open `resume.html` and print it to PDF.
2. **What changed:** two or three lines. The full list is in `changes.md`.
3. **Fit:** one line each for the gaps and the unclear rows, then the match score and its band. Lead with the honest picture, not the number. Say what the score is: DRFT's rules for this posting (requirements 60, keywords 25, format 15), not an ATS result and not the odds of an interview. If it's a stretch, say so.
4. **Be ready to talk about:** point them to that section of `changes.md`. Every number they added is something an interviewer may ask about.
5. **Read it once.** Ask them to open the PDF and read it before sending. If you can view files, look at it yourself first.

Describe the result accurately: "a focused adaptation" for a generic posting, "tailored" only when the posting gave you something real to tailor to.

## Next application

The base resume, voice and facts carry over. A new application only needs `drft new`, the plan and a handful of edits, usually a few hundred tokens. That's the point.
