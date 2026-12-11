# ITS Dynamic Form Builder

I built this for the ITS Technical Assessment. Admins and form designers build forms from a palette of fields, publish them, and review and export the responses. Respondents log in and fill the published forms.

## Setup

You only need Node.js 22.

```
npm install
npm run dev
```

Open http://localhost:5173. The API runs on port 4000 and Vite forwards `/api` calls to it.

On first start the server creates `data.db` (SQLite) with demo data. To reset, stop the server and delete `data.db`.

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | Password@123 |
| Form Designer | designer@example.com | Password@123 |

Other scripts: `npm test`, `npm run coverage`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run seed`.

**Seed data:** the three users above and three published forms: *Contact Details* (with 35 demo responses for paging and search), *Event Registration* (conditional fields depending on Yes/No) and *Family Members* (a repeatable group, one row per family member).

## Features

- Login/logout with JWT, three roles, user management with search (admin only)
- Builder with Text, Text Area, Number, Email, Mobile, ITS ID, Dropdown, Radio, Checkbox, Date and Repeatable Group; label, placeholder, options, required; "show this field when..." rules; move up/down; draft, publish, close, reopen
- Respondent view drawn from the saved JSON, validated before submit (ITS ID must be 8 digits), confirmation after submit; their ITS ID is pre-filled
- Responses list with search, date filter and server-side paging, single response view, CSV and Excel export
- Dark mode

**Stack:** React 19, TypeScript, Vite, MUI, Express 5, SQLite (`better-sqlite3`), Vitest. No form-builder library. I pinned `better-sqlite3` to 12.11.1 because it has a prebuilt binary for Node 22 on Windows, and kept TypeScript on 6.0 because `typescript-eslint` doesn't support 7 yet.

## Folder structure

```
shared/     form types and the validator (used by both browser and server)
server/     Express app, SQLite, seed data, auth, export, routes/
src/        React app: api/, components/, pages/, hooks/, state/
tests/      unit, API and component tests
```

## Form JSON format

```json
{
  "fields": [
    { "id": "its", "type": "itsId", "label": "ITS ID", "required": true },
    { "id": "attending", "type": "radio", "label": "Will you attend?", "options": ["Yes", "No"] },
    { "id": "reason", "type": "textarea", "label": "Reason", "showWhen": { "fieldId": "attending", "value": "No" } },
    { "id": "family", "type": "group", "label": "Family members",
      "fields": [{ "id": "name", "type": "text", "label": "Name", "required": true }] }
  ]
}
```

Each field has an `id`, `type` and `label`, plus optional `placeholder`, `required`, `options` (dropdown/radio/checkbox), `showWhen` (show only when another field has a value) and `fields` (children of a group). Answers are saved as JSON keyed by field id; a group's answer is a list of rows.

## Architecture decisions

- **One validator for both sides.** `shared/validate.ts` runs in the browser for quick feedback and again on the server, which never trusts the client. The server saves only the cleaned answers, so hidden fields and unknown keys are dropped.
- **Published forms are locked.** Only drafts can be edited, so old responses always match their questions. Versioning would be the better fix but I kept it simple.
- **Access is checked on the server.** The token only carries the user id; the role is read from the database on every request, so role changes apply straight away.
- **Security basics:** bcrypt passwords, parameterised SQL, same message for wrong email or password, and export cells starting with `=`, `+`, `-` or `@` are prefixed with `'` so Excel doesn't run them as formulas.
- **State:** React Context for the logged-in user, local state elsewhere. Redux felt like overkill for one piece of global state. Builder changes go through small pure functions, which made them easy to test.
- **Logout reloads the page.** With a normal navigation the next user landed on the previous user's last page. A reload fixed that and clears memory.

## Tests

29 tests: validator, builder helpers, API (auth, roles, form lifecycle, submissions, export) and the form renderer.

Coverage from `npm run coverage`: about 91% for `shared/`, 80% for `server/`, 46% overall. The React pages aren't tested; a Playwright end-to-end test would be next.

## Known limitations

- No refresh token (login lasts 8 hours) and no rate limiting on login
- No form versioning; to change a published form, close it and make a new one
- Conditions are "equals" only, can't be used inside groups, and groups can't be nested
- Searching answers matches the raw JSON, so a word that is also a field id matches everything
- Fields are reordered with buttons, not drag and drop
- Not built: multi-step forms, calculated fields, file upload, undo/redo, preview, templates, QR codes, charts, i18n/RTL, real-time editing, email notifications

## Summary

All the mandatory parts work: roles and user management, a builder with every required field type plus conditions and repeatable groups, a renderer that validates any published form, and a submissions area with filters and export. Dark mode and server-side paging are the extras.

The decision that helped most was keeping each form as one JSON document with one shared validator. The builder, renderer, server and export all read the same thing.

The trade-off was scope. I finished the mandatory features and tested the risky parts first instead of spreading time across many good-to-haves. Locking published forms is simpler than versioning, and SQLite keeps setup to two commands but isn't built for scale. Next I'd add versioning, refresh tokens, an end-to-end test and drag and drop.
