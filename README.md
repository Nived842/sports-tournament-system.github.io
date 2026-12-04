# SportHub — Athletic & Soccer Tournament Management System

A GitHub Pages frontend with Google Sheets storage and Google Apps Script backend.

## 1. Create the Google Sheet
1. Create a blank spreadsheet at https://sheets.google.com.
2. Open **Extensions → Apps Script**.
3. Replace the editor content with `google-apps-script/Code.gs`.
4. Save the project.
5. Select `setup` from the function list and click **Run**. Approve the permissions. This creates the Players, Teams, Fixtures and Certificates tabs.

## 2. Deploy the backend
1. In Apps Script click **Deploy → New deployment**.
2. Select type **Web app**.
3. Execute as: **Me**.
4. Who has access: **Anyone** (required for the public GitHub Pages demo).
5. Click Deploy, authorize if requested, and copy the Web app URL ending in `/exec`.
6. Paste that URL into `js/config.js` as `API_URL`.

## 3. Publish on GitHub Pages
1. Create a GitHub repository, for example `sports-tournament-system`.
2. Upload all files and folders from this project. `index.html` must be in the repository root.
3. Open **Settings → Pages**.
4. Under Build and deployment choose **Deploy from a branch**.
5. Choose branch `main`, folder `/ (root)`, then Save.
6. Wait for the Pages URL and open it.

## 4. Test
- Register a player.
- Add a team.
- Create a fixture.
- Update a fixture score.
- Generate a certificate and verify its ID.
- Check that rows appear in the Google Sheet tabs.

## Important technical note
The frontend uses JSONP for read operations and a `no-cors` text/plain POST for writes because Apps Script ContentService redirects can cause browser CORS issues from a separate GitHub Pages origin. A no-cors write has an opaque browser response, so the UI cannot confirm the server response; it submits and then refreshes the data. If a write does not appear, check Apps Script **Executions** and the browser console.

## Security and scope
This is a functional academic prototype, not a production-secure public service. The public Apps Script deployment can be called by anyone who knows its URL. Do not store sensitive personal data. The included admin-like dashboard is not protected by server-side authentication. Before real deployment, add server-side admin authentication, validation, abuse protection, and controlled read/write permissions. GitHub Pages files are public, so never put passwords, private keys, or secrets in frontend JavaScript.

## Current limitations / next development milestones
- Add proper server-side admin login and role-based access.
- Add athletics event categories, heats, timing and ranking logic.
- Add round-robin / knockout fixture generation.
- Add team standings from completed matches.
- Add participant editing, CSV export and printable reports.
- Use a trusted QR verification URL hosted on the published site.
