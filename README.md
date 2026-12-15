# Transaction Management System: Frontend

A web page for viewing and adding money transactions. It's built with **Angular 19** (a framework for building web pages in TypeScript) and **PrimeNG** (a library of ready-made Angular components, used here for toast messages).

This is one of two parts:

| Part | Folder | What it does |
| --- | --- | --- |
| **Frontend** (this folder) | `transaction-management-system` | The page you use in the browser |
| **Backend** | `transaction-management-api` | A Java / Spring Boot API that stores the transactions in a CSV file |

The frontend doesn't store any data itself. It gets and saves everything through the backend:

```
Browser: this app (http://localhost:4200)  ──HTTP──▶  Backend API (http://localhost:8082)  ──▶  CSV file
```

**What the page can do**
- Show every transaction in a table (date, account number, account holder name, amount, status)
- **Add transaction:** a form in a pop-up window. The backend picks a random status: Pending, Settled or Failed.
- **Bulk upload:** import many transactions from a CSV file
- Search, sort by any column, page through results, and switch between light and dark mode
- Show a toast message (a small notice in the top-right corner) for every result from the backend: success, invalid input, or server unavailable

## Contents

1. [Prerequisites](#1-prerequisites)
2. [Installation](#2-installation)
3. [Configuration](#3-configuration)
4. [Running the application](#4-running-the-application)
5. [API documentation](#5-api-documentation)
6. [Testing](#6-testing)
7. [Project structure](#7-project-structure)
8. [Troubleshooting](#8-troubleshooting)
9. [Use of AI tools](#9-use-of-ai-tools)

---

## 1. Prerequisites

| Software | Version | Needed for | How to check it's installed |
| --- | --- | --- | --- |
| **Node.js** | **22 LTS** (20.11+ also works) | Running and building the frontend | `node -v` |
| **npm** | Comes with Node.js (10+) | Downloading the frontend's packages | `npm -v` |
| **Google Chrome** | Any recent version | Running the automated tests | — |
| **The backend** | See its README | The page needs it for data | Open <http://localhost:8082/transactions> while it runs |
| A terminal | — | Typing the commands below | On Windows use **PowerShell**; on macOS/Linux use **Terminal** |

**Where to get them**
- Node.js 22 LTS: <https://nodejs.org/>. npm is installed with it.
- The backend: the `transaction-management-api` folder. Its `README.md` explains how to install and run it, including Java.

**You do not need to install Angular or PrimeNG yourself.** `npm install` downloads them into this folder.

> **About Node.js versions:** Angular 19 officially supports Node.js 18.19+, 20.11+ and 22. A newer Node.js (for example 26) also works, but Angular prints an "Unsupported" warning. Node.js 22 LTS avoids that warning.

---

## 2. Installation

### Step 1: Put the folders side by side

```
GitHub/
├── transaction-management-api/      ← backend
└── transaction-management-system/   ← frontend (this folder)
```

### Step 2: Install the backend
Follow **Installation** in `transaction-management-api/README.md`.

### Step 3: Install the frontend packages
Open a terminal **in the `transaction-management-system` folder** and run:

```bash
npm install
```

This reads `package.json` and downloads Angular, PrimeNG and the other packages into a new `node_modules` folder. It can take a few minutes the first time. It's finished when the prompt comes back without `ERR!` lines. Warnings (`npm warn …`) are normal.

---

## 3. Configuration

**The default settings work if the backend runs on its default port (8082). You don't need to change anything to run the app on your own computer.**

### Backend address: `src/environments/environment.ts`

```ts
export const environment = {
  /** Address of the backend, without a trailing slash. */
  apiUrl: 'http://localhost:8082',
};
```

If the backend runs on another address or port, change `apiUrl` to match, then restart the frontend.

### Allowing the frontend to call the backend (CORS)
Browsers block a page from calling an API on a different address unless the API allows it. This safety rule is called **CORS**. The backend allows `http://localhost:4200` by default, which is where `npm start` serves this app.

If you serve the frontend from another address, add it to the backend's `app.cors.allowed-origins` setting. For example, the production server in [section 4](#production-build-optional) uses `http://localhost:4000`. See **Configuration** in the backend README.

### Other files
| File | What it controls |
| --- | --- |
| `angular.json` | Angular build settings: styles, size limits, output folder |
| `package.json` | The packages used and the `npm` commands (`start`, `build`, `test`) |
| `public/transactions-template.csv` | The empty CSV template offered by **Bulk upload** |

No environment variables are needed.

---

## 4. Running the application

You need **two terminals open at the same time**: one for the backend, one for the frontend. Start the backend first.

### Terminal 1: start the backend
In the `transaction-management-api` folder:

```powershell
# Windows PowerShell
.\mvnw.cmd spring-boot:run
```
```bash
# macOS / Linux
./mvnw spring-boot:run
```

Wait for `Tomcat started on port 8082`.

### Terminal 2: start the frontend
In the `transaction-management-system` folder:

```bash
npm start
```

Wait until it prints `Local: http://localhost:4200/`, then open **<http://localhost:4200>** in your browser.

`npm start` runs a development server. When you save a change to a file, it rebuilds and refreshes the page by itself.

### Stopping
Press **Ctrl + C** in each terminal. On Windows, answer `Y` if it asks *"Terminate batch job?"*.

### Production build (optional)
To build optimized files, as you would for a real server:

```bash
npm run build
```

The output goes to `dist/transaction-management-system/`. To run that build locally:

```bash
npm run serve:ssr:transaction-management-system
```

It serves the app at <http://localhost:4000>. Add `http://localhost:4000` to the backend's `app.cors.allowed-origins` first, or the page can't load data.

---

## 5. API documentation

The frontend calls two backend endpoints, all from `src/app/transaction.service.ts`. **The full API reference, with every rule and error message, is in the backend README (section 5).** This is what the frontend sends and expects.

### Response shape
Every backend response looks like this. The frontend uses `data` for the table and shows `message` in a toast.

```json
{ "success": true, "message": "Loaded 12 transactions", "data": [ ... ] }
```

When something fails, `success` is `false`, `data` is `null`, and `message` says what went wrong.

### `GET /transactions`: load the table
Called once when the page opens, and again when you click **Try again**.

**Response `200`**
```json
{
  "success": true,
  "message": "Loaded 12 transactions",
  "data": [
    {
      "transactionDate": "2025-03-01",
      "accountNumber": "7289-3445-1121",
      "accountHolderName": "Maria Johnson",
      "amount": 150.00,
      "status": "Settled"
    }
  ]
}
```

### `POST /transactions`: add one transaction
Called by **Add transaction**, and once for each valid row in **Bulk upload**. The frontend never sends `status`: the backend picks it.

**Request body**
```json
{
  "transactionDate": "2025-03-11",
  "accountNumber": "1234-5678-9012",
  "accountHolderName": "Juan Dela Cruz",
  "amount": 250.5
}
```

**Response `201`**
```json
{
  "success": true,
  "message": "Transaction added with status Pending",
  "data": {
    "transactionDate": "2025-03-11",
    "accountNumber": "1234-5678-9012",
    "accountHolderName": "Juan Dela Cruz",
    "amount": 250.50,
    "status": "Pending"
  }
}
```

**Response `400`** (invalid input)
```json
{ "success": false, "message": "Account number must be 12 digits, like 7289-3445-1121", "data": null }
```

### What the user sees for each result
| Result | Toast |
| --- | --- |
| Transaction added | Green **Saved**, with the backend's message, e.g. "Transaction added with status Pending" |
| Bulk upload finished | Green **Imported**: "N transactions imported" |
| Backend rejected the input (`400`) or failed (`500`) | Red **Not saved** / **Import stopped**, with the backend's message. The pop-up stays open so you can fix it. |
| Backend not running | Red, with "Couldn't reach the server…" |
| Table couldn't load | Red **Not loaded**, plus a **Try again** button in the table |

### Checks done in the browser before sending
The form and bulk upload check the input first, using the same rules as the backend (`src/app/transaction.ts`), so most mistakes are caught without a request:
- **Date:** must be a real date, `YYYY-MM-DD`.
- **Account number:** 12 digits. Dashes are added automatically as you type.
- **Name:** required, up to 100 characters.
- **Amount:** a number more than 0, with up to 2 decimal places.

---

## 6. Testing

### Automated tests
In the `transaction-management-system` folder (needs Google Chrome):

```bash
npm test -- --watch=false --browsers=ChromeHeadless
```

This runs the tests once in an invisible Chrome window. Expected result: **`TOTAL: 27 SUCCESS`**.

Running plain `npm test` opens a visible Chrome window and re-runs the tests whenever you save a file. Press Ctrl + C to stop it.

The tests don't need the backend running: they replace it with fake responses.

| Test file | What it checks |
| --- | --- |
| `src/app/app.component.spec.ts` | The page: newest transactions first with paging, sorting amounts as numbers, search across pages, dark mode, the add form (validation, account number formatting, saving, showing the backend's message in a toast) and bulk upload (importing valid rows, retrying only the rows that failed) |
| `src/app/transaction.spec.ts` | The validation rules: valid input, every missing field, adding dashes, and each invalid value |
| `src/app/csv.spec.ts` | Reading CSV files: quoted commas, quotes, Windows line endings, byte order marks, row numbers in error messages, missing columns, unclosed quotes |

To check that the production build compiles:
```bash
npm run build
```

### Manual test checklist
With both the backend and frontend running, open <http://localhost:4200> and try:

1. **Table loads:** 12 transactions appear, newest date first, with a coloured status.
2. **Add a transaction:** click **Add transaction**, fill in all four fields and submit. The pop-up closes, a green **Saved** toast shows the random status, and the new row is highlighted.
3. **Form validation:** open the form and submit it empty. Each field shows what's missing, and nothing is sent.
4. **Account number formatting:** type `728934451121` in Account number. It becomes `7289-3445-1121`, and letters are ignored.
5. **Bulk upload:** click **Bulk upload**, then **Download CSV template**. Fill in a few rows, including one with a wrong date, and upload it. The bad row is listed with its row number and the reason. Click **Import** to save the valid rows, and a green **Imported** toast appears.
6. **Search, sort, pages:** type a name or status in the search box, click column headers to sort, and change **Rows per page**.
7. **Dark mode:** use the **Dark mode** switch. Your choice is remembered after a refresh.
8. **Backend down:** stop the backend (Ctrl + C) and refresh the page. A red **Not loaded** toast appears and the table offers **Try again**. Start the backend again and click **Try again**.
9. **Data is kept:** refresh the page. The transactions you added are still there, because they're saved in the backend's CSV file.

---

## 7. Project structure

```
src/
├── index.html                       page shell; sets light/dark mode before the page appears
├── styles.scss                      colours and styles shared by the whole app
├── environments/environment.ts      the backend address (apiUrl)
├── main.ts / main.server.ts         start the app in the browser / on the server
├── server.ts                        the server used by the production build
└── app/
    ├── app.config.ts                app setup: HTTP, PrimeNG theme, MessageService (toasts)
    ├── app.component.*              the page: header, search, table, paging, toasts
    ├── add-transaction/             the "Add transaction" pop-up form
    ├── bulk-upload/                 the "Bulk upload" pop-up
    ├── transaction.service.ts       the only file that calls the backend, plus errorMessage()
    ├── transaction.ts               the Transaction type and validation rules
    ├── transaction-view.ts          search and sort
    └── csv.ts                       reads and checks uploaded CSV files
public/
└── transactions-template.csv        the CSV template for bulk upload
```

**How the pieces fit**
- Only `transaction.service.ts` talks to the backend. To change the API, you change one file.
- Validation lives in one place (`transaction.ts`) and is shared by the form and bulk upload.
- Toasts use PrimeNG's `MessageService`. The page has one `<p-toast>`. Each pop-up has its own `<p-toast key="dialog">`, because an open pop-up covers everything behind it, including the page's toast.

---

## 8. Troubleshooting

| Problem | Cause and fix |
| --- | --- |
| Red **Not loaded** toast / "Couldn't reach the server" | The backend isn't running, or `apiUrl` in `environment.ts` doesn't match its port. Start the backend and click **Try again**. |
| The browser console (F12 → Console) shows a **CORS** error | The page's address isn't allowed by the backend. Add it, exactly, to the backend's `app.cors.allowed-origins`, e.g. `http://localhost:4200`. |
| `Port 4200 is already in use` | Another copy is running. Close it, or run `npm start -- --port 4300` and add `http://localhost:4300` to the backend's allowed origins. |
| `ng: command not found` | Use `npm start` / `npx ng …` instead of `ng …`. Angular is installed in this folder, not globally. |
| `npm install` fails | Check `node -v` (22 LTS recommended), delete the `node_modules` folder, and run `npm install` again. |
| Tests fail with `No binary for ChromeHeadless` | Install Google Chrome, or set the `CHROME_BIN` environment variable to Chrome's path. |
| Node.js prints `Unsupported` | Your Node.js is newer than Angular 19 officially supports. It still works; install Node.js 22 LTS to remove the warning. |

---

## 9. Use of AI tools

This project was built with help from **Claude Code** (Anthropic's AI coding assistant), used as a pair programmer.

**How the AI was used**
1. **Frontend Integration:** Assisted with implementing PrimeNG toast notifications and updating frontend tests to accommodate the new API response structure.
2. **Validation and Testing:** Helped check syntax, validate implementation logic, run the frontend test suite, and verify application behavior through browser testing.
3. **Documentation:** Assisted in writing this README, covering prerequisites, installation, configuration, running the application, API documentation with request/response examples, and testing, written for readers unfamiliar with the frameworks and tools used.

**How it contributed:** it shortened the time needed to connect the frontend to the backend's new response format, and the automated tests and browser checks caught problems before submission.
