# BugLens

[Try the live demo](https://tea-14.github.io/BugLens/) · [Test results](TESTING.md)

The public demo runs in your browser. Try capturing the sample storefront, draw on the screenshot, send it and resolve it in the inbox. Ending the demo clears the reports. Run the full app below for accounts, shared storage and GitHub delivery.

Collect visual bug reports directly on a website. A visitor can capture the visible page, highlight a problem and send a report without an account. The developer gets an annotated image, page path and browser details in a project inbox.

![Annotated storefront report](examples/feedback-example.png)

## Run the full application

Use Node.js 24 and the .NET 10 SDK.

```sh
npm ci
npm start
```

Open [BugLens](http://127.0.0.1:4194/). Choose **Try the demo** for a sample shop. Capture the page, mark a problem, send it, then change the report status in the inbox. Guest projects expire after two hours and accept up to ten reports.

Alternatively, run `docker compose up --build` on the same port. The named volume holds the local database and Data Protection keys.

## Connect your own site

1. Create a developer account with a password of at least ten characters.
2. Create a project for the exact origin of your site, including scheme and port. For local testing run `npm run lab` in a second terminal. Use [the fixture instructions](WIDGET.md) to explore standalone annotation. Replace any existing standalone widget tag with the project snippet to enable delivery.
3. Copy the script from project settings into your page. Serve both applications over HTTPS outside local development. Allow the script, renderer and collection endpoint in your site's content security policy.
4. Submit a test report. Search the inbox, inspect its screenshot and move it from Open to In progress or Resolved.

### Optional GitHub delivery

Connect an owner/repository and a fine-grained token restricted to that repository with Issues write access. The account needs push access and issues must be enabled. The server protects the token with ASP.NET Core Data Protection. Protect the key directory separately from database backups and revoke unused tokens in GitHub.

Review the title, description, path and device details before confirming issue creation. These fields may become public. Screenshots and diagnostic errors stay out of the issue. A database-backed worker claims queued reports and retries rate limits. Check GitHub manually if delivery is uncertain to avoid duplicate issues.

## Storage and configuration

SQLite is the default. For Microsoft SQL Server, set the connection string before the **first** launch against an empty, dedicated database. Example for Windows PowerShell with LocalDB installed:

```powershell
$env:ConnectionStrings__BugLens = 'Server=(localdb)\MSSQLLocalDB;Database=BugLens;Integrated Security=true;TrustServerCertificate=true'
npm start
```

Connect SSMS to the same instance with Windows Authentication. Use a reachable SQL Server host for containers. EF Core initializes a fresh schema with EnsureCreated. Existing databases need a separate migration plan before schema changes.

| Environment variable | Purpose |
| --- | --- |
| Storage | Directory for SQLite and key files, defaults to storage under the API root |
| SecureCookies=true | Require HTTPS for session cookies |
| DemoOnly=true | Disable regular sign-ups and sign-ins on a fresh guest instance |

## Architecture

- **src/** — isolated Shadow DOM widget, on-demand html2canvas renderer, drawing tools and submission form.
- **dashboard/** — React and TypeScript account screens, project setup, inbox and demo shop.
- **api/** — ASP.NET Core, EF Core, cookie sessions, project ownership checks, reports and GitHub delivery worker.
- **tools/web.mjs** — builds web assets into the API. `npm run pages` creates a browser-only version in artifacts/pages using tab session storage.

## Privacy and limits

Use synthetic test pages first. Form controls and editable regions are masked. Mark other sensitive blocks with `data-buglens-private` or exclude them with `data-buglens-ignore`. Review the preview before sending. Plain text, paths and images can still contain private information. URL queries and fragments are omitted. Optional diagnostics collect error types and line numbers with reporter consent.

The renderer reconstructs the viewport. Third-party frames, redirected assets and unsupported CSS may be missing or prevent capture. Project IDs are public and origin checks alone cannot authenticate reporters. This MVP has basic rate limits and no password recovery, email verification or moderation. Review abuse controls, key storage and retention before accepting sensitive reports.

## Verification

Run `npm run build` and `dotnet build api`. With the lab running and Chrome, Edge and Playwright WebKit installed, run:

```sh
node tests.mjs chrome msedge webkit
node tests/boundaries.mjs
```

For the product suite use a separate local test store. After building, launch the following in PowerShell, then run `node tests/product.mjs` in another terminal with Chrome installed. Ports 4183 and 4196 must be free. The suite uses synthetic accounts and a loopback GitHub simulator.

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:Storage = "$PWD/.local/teststore"
$env:MockGitHub = 'http://127.0.0.1:4196/'
dotnet run --project api --urls http://127.0.0.1:4195
```

[Measurements and scope](TESTING.md)
