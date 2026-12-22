# RentBook

A small web app for managing rented rooms, in English and Hindi. A Google Sheet is the
database: the app reads and writes it through an Apps Script web app, and you can still
open the Sheet and work in it like Excel.

- **Rooms**: who lives where, this month's bill, and how much is still to collect.
- **Tenants**: everyone currently living in the rooms, with search and direct details.
- **Monthly bills**: enter the meter reading; units, electricity and total are worked out
  (same rule as the Sheet's formulas). Mark rent and electricity Paid / Due / N/A.
- **Move to History**: when tenants leave, their details and every bill move to the
  History tabs, and the room shows as empty, ready for new tenants.
- **Language**: English / हिन्दी, switch in Settings (or on the first screen).
- **Privacy**: a PIN on each device, and every call to the Sheet needs a secret access key.

Use **Add** from any app page to create a room, move tenants into a vacant room, add a
person to an occupied room, or make a monthly bill. On Collection, the month calendar
can select earlier or upcoming months. A bill made there uses the selected month and
copies rent and the last meter reading from bills before that month.

## Google Sheet layout

| Tab | One row per |
|---|---|
| Rooms | room (electricity rate, rent due day, Occupied / Vacant) |
| Stays | group of tenants currently living in a room |
| Tenants | person in a current stay (phone, Aadhaar, parents…) |
| Bills | month of a current stay (rent, meter reading, Paid / Due) |
| History_Stays / History_Tenants / History_Bills | the same, for people who have left |

In the bill tabs, **Units, Electric charge and Total are formulas** the script writes.
Don't rename or reorder the header row: the script refuses to write if the headers change.

## Google Sheet backend (one-time setup)

1. Open the Sheet → **Extensions → Apps Script**.
2. Replace the editor's code with [`apps-script/Code.gs`](apps-script/Code.gs) and save.
3. In the function list at the top choose **createAccessKey** → **Run** → allow access.
   Open **Execution log** and copy the key it printed. Keep it private.
4. **Deploy → New deployment → Web app**: *Execute as* **Me**, *Who has access* **Anyone** → Deploy.
   Copy the web app URL (ends in `/exec`).
5. Open the app, paste the URL and the access key, choose a PIN.

Later changes to `Code.gs` are published automatically (see [Automatic deployment](#automatic-deployment)).
To change the access key, run `createAccessKey` again and reconnect each device.

"Anyone" only means the URL is reachable; without the access key the script returns nothing.

## Develop

```bash
npm install
npm run dev        # app on http://localhost:8797, fake Sheet API on :8798
npm test
npm run build
```

The dev server runs the real `apps-script/Code.gs` against an in-memory spreadsheet filled
with made-up tenants. To connect, open
`http://localhost:8797/connect#url=http://localhost:8798/exec&key=dev-access-key`.

**Never commit real tenant data** (the Excel export, CSVs): `.xlsx` and `.csv` are git-ignored.

## Automatic deployment

On every push to `master`, `.github/workflows/deploy.yml`:

1. runs the tests and a production build;
2. publishes the Apps Script backend (only when `apps-script/`, the deploy script or the IDs changed),
   as a new version on the **same deployment ID**, so the web app URL does not change. It keeps the
   project's manifest (scopes, web app access) and never touches script properties (the access key);
3. publishes the website, only if step 2 succeeded or had nothing to do.

It can also be run by hand (**Actions → Deploy → Run workflow**), with an option to publish the
backend even if unchanged. In the repo settings, set **Pages → Source** to **GitHub Actions**.

### One-time setup

Do this **before** the first push that changes the backend, otherwise the run stops at step 2.

1. Turn on the **Apps Script API**: <https://script.google.com/home/usersettings> (signed in as the
   Google account that owns the script).
2. Sign clasp in on your own computer with that account, then store the login file as a secret
   straight from disk (never paste it into a chat or commit it):

   ```bash
   npx @google/clasp@3.4.1 login
   ```

   ```bash
   gh secret set CLASPRC_JSON < ~/.clasprc.json
   ```

3. Set the two repository variables. The script ID is in the Apps Script editor under
   **Project Settings**; the deployment ID is the part of the web app URL between `/s/` and `/exec`:

   ```bash
   gh variable set APPS_SCRIPT_ID --body "<script id>"
   ```

   ```bash
   gh variable set APPS_SCRIPT_DEPLOYMENT_ID --body "<deployment id>"
   ```

If the login is revoked later (password change, removed access), repeat step 2.

### Sheet upgrades

A new app version that needs new columns adds them itself: the first time it loads, the backend
appends the missing headers at the end of each tab. Existing columns and rows are not changed. A
renamed or reordered header stops the script instead of guessing.
