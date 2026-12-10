# Security

DRFT handles resumes, which contain personal information. The checker is built to keep it local: it makes no network calls and stores nothing outside your workspace folder.

## Reporting a vulnerability

Please don't open a public issue. Use [GitHub's private vulnerability reporting](https://github.com/myekini/drft-skill/security/advisories/new) instead. You'll get a reply within a few days.

Useful reports include:

- anything in `scripts/` that sends data over the network or writes outside the workspace
- a way for a crafted resume or job description to make the checker execute code
- a way for an edit to pass `drft check` while adding a number or claim that isn't in the resume or `facts.md`

## Your own data

Keep your `drft/` workspace in a private repository or out of version control. Never commit a real resume to a public repository.
