# The 12 tells of resume slop

What AI does to resumes, named so you can spot it. `drft check` catches all twelve in code, with no AI and no API key. The first four **block** an edit. The rest **warn**.

If the checker can't run, apply these by hand to every edit before you show it.

---

### 1. Phantom metric · blocks
**A number or result nobody gave it.**
> Worked with stakeholders to improve data quality ~~by 40%~~.

The 40% came from the job description. Nobody measured it. The interviewer will ask "How did you measure that 40%?" and there's no answer.
A result with no number counts too: "Built pipelines ~~that increased revenue~~", "~~doubling~~ throughput". If the original line doesn't say it improved, increased, reduced, cut or doubled anything, the edit can't.
**Instead:** ask for the real number. If there isn't one, leave the line without one.

### 2. Borrowed claim · blocks
**A skill or tool copied from the job description, or from nowhere.**
> Ran batch ETL on ~~Kubernetes~~.

The job asked for Kubernetes, so the AI added it. Caught in any case ("kubernetes", "pandas") and at the start of a sentence, for anything the job description names and for common tools.
**Instead:** a requirement you don't meet is a gap. Say so.

### 3. Title creep · blocks
**"Worked with" becomes "Led". "Engineer" becomes "Head of".**
> ~~Led~~ Worked with stakeholders to improve data quality.

Scope inflation is the easiest lie to catch with one reference call.
**Instead:** only claim leadership the person told you about.

### 4. Silent deletion · blocks
**A number, tool or name you wrote quietly disappears.**
> Built batch ETL ~~serving 400M events daily~~ for analytics.

Rewrites "for flow" drop the details that made the line yours.
**Instead:** every number and named thing in the original survives the edit.

### 5. Buzzword soup · warns
**Leveraged, spearheaded, results-driven, robust, seamless, cutting-edge.**
Recruiters read these words hundreds of times a day. They say nothing about you. (If the person chose one of these words themselves, it's theirs, and it stays.)

### 6. Voice drift · warns
**Twice as long as anything you write.**
A 9-word writer doesn't suddenly produce 28-word bullets. Stay near their median length.

### 7. The "I" slip · warns
**First person on a resume that never used it.**
> ~~I~~ Built…

### 8. Tense flip · warns
**A finished role suddenly in the present tense.**
> ~~Builds~~ Built data pipelines… (at a job they left in 2021)

### 9. Vague quantifier · warns
**"Various", "numerous", "multiple", "significantly", "dramatically" with nothing behind them.**
> Shipped ~~numerous~~ features. → Shipped 12 features. *(if they told you 12)*

### 10. Em-dash tell · warns
**Em dashes from a writer who never uses them.**
It's the most recognisable punctuation mark of AI writing. If the person doesn't use em dashes, neither do you.

### 11. Keyword stuffing · warns
**The same job-description term again and again.**
Twice reads as a fit. Four times reads as a keyword list. ATS systems and people both notice.

### 12. Weak opener · warns
**"Responsible for", "Helped with", "Worked on".**
These describe a duty, not a result. Lead with what changed.

---

## Guard rails (not style)

- **Unknown line.** The edit points at a heading, the contact block or an id that doesn't exist. Titles, employers and dates can't be edited.
- **Locked line.** The person locked it.
- **Stale edit.** The line changed after the edit was written. Write it again.
- **Not in your original** (blocks). `resume.md` has a number or name the original resume text (`source.txt`) doesn't. The import added it, or something changed `resume.md` later. Put it in `facts.md` if it's true.
- **Lost on import** (warns). The original has a number or name `resume.md` doesn't.
- **Edited outside DRFT** (blocks). An application's `resume.md` isn't the base resume plus the accepted edits. Put the change in `edits.md` and accept it.
- **Moved fact** (warns). A number or name taken from a different line. Make sure it belongs to this role and not another one.
- **Bad move** (blocks). A `move` points somewhere outside the line's own role, or doesn't say where. Lines only move within their role.
- **No source** (blocks). An `add` doesn't cite a fact in `facts.md`. New lines come only from facts the person gave you.

## Resume checks (from recruiter and coach advice)

These aren't signs of AI. They're the things a good resume reviewer would point out. They warn and never block.

- **No result.** A bullet with no number or outcome. Ask what changed.
- **Wall of text.** Over 35 words. Recruiters skim; split the idea or cut it.
- **Repeated opener.** Two bullets in the same role start with the same word. Vary the verb, using words the person would use.
- **Too many bullets.** More than five in one role. Keep the strongest 3 to 5 for this job and hide the rest.
- **Street address.** A full street address in the contact block. City and country are enough.
- **Words run together.** Text from a PDF with the space lost before a date, like `FreelanceNov` or `Bank2019`. When importing, write them apart (`Freelance | Nov 2025`); the import check knows this is a fix, not a change.
