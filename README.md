# Job Search Harness

**Live app:** https://schiew-upenn.github.io/jobharness/

Drop in your résumé and the app finds real, open jobs that fit you, scores how well your experience matches each one, and helps you tailor your résumé for it.

## What it does

1. **Reads your résumé:** PDF, Word or text, read inside your browser.
2. **Short quiz:** which roles, how many years, where, and what worries you about the search.
3. **Finds real jobs:** checks the public job boards of about 50 companies (Greenhouse, Lever and Ashby) for open US roles that match the titles you picked.
4. **Scores each match on your experience,** not on preference:
   - skills the posting names that are on your résumé: 40%
   - years asked for vs. your years: 30%
   - topics the posting is about that your résumé shows: 30%
5. **For each job:** salary, sponsorship, skills you have and lack, suggested résumé edits you can accept, edit or skip, a tailored PDF, people to contact, and interview prep.

## Privacy

There is no server and no database. Your résumé never leaves your browser. Everything is kept in the tab's session storage, so it survives a refresh and is erased when you close the tab. **Preferences → Download backup** saves a file you can restore later. Accounts and saved data are planned for later.

## Run it yourself

```bash
npm install
npm run dev     # http://localhost:5173/jobharness/
npm run gate    # typecheck + tests + production build
```

Built with React, TypeScript and Vite. PDF reading uses pdf.js and mammoth; PDF export uses @react-pdf/renderer. Tests use Vitest.
