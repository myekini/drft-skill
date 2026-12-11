---
description: Set up DRFT with your resume (attach a PDF, Word file or paste the text)
argument-hint: "[path to your resume, or attach it]"
---

Use the drft skill to set up the person's resume. Follow its import steps exactly: extract the original text, write `drft/resume.md`, run `drft init` with `--source`, and fix anything the import check reports.

Then run `drft lint` and, in plain words, name the three fixes that would help most. Offer to make them, asking for any missing facts first. End by telling them the next step: paste a job description and run /drft:tailor.

If they gave no resume, ask them to attach their PDF or Word file, or paste the text.

Resume: $ARGUMENTS
