# Transaction Management System

A small app for viewing and adding money transactions. It has two parts, each in its own folder:

| Part | Folder | Built with | What it does |
| --- | --- | --- | --- |
| **Backend** (this folder) | `transaction-management-api` | Java, Spring Boot | A REST API with `GET /transactions` and `POST /transactions`. Stores data in a CSV file. |
| **Frontend** | `transaction-management-system` | Angular, PrimeNG | A web page with the transactions table, an **Add transaction** form, and **Bulk upload**. |

The frontend runs in your browser and calls the backend over HTTP:

```
Browser (http://localhost:4200)  ──HTTP──▶  Backend API (http://localhost:8082)  ──▶  data/transactions.csv
```

## Contents

1. [Prerequisites](#1-prerequisites)
2. [Installation](#2-installation)
3. [Configuration](#3-configuration)
4. [Running the application](#4-running-the-application)
5. [API documentation](#5-api-documentation)
6. [Testing](#6-testing)
7. [How the backend is built](#7-how-the-backend-is-built)
8. [Troubleshooting](#8-troubleshooting)
9. [Use of AI tools](#9-use-of-ai-tools)

---

## 1. Prerequisites

Install these before you start:

| Software | Version | Needed for | How to check it's installed |
| --- | --- | --- | --- |
| **Java Development Kit (JDK)** | **27** | Building and running the backend | `java -version` should print `27` |
| **Node.js** | **22 LTS** (20.11+ also works) | Running the frontend | `node -v` |
| **npm** | Comes with Node.js | Installing frontend packages | `npm -v` |
| **Google Chrome** | Any recent version | Running the frontend's automated tests | — |
| A terminal | — | Typing the commands below | On Windows use **PowerShell**; on macOS/Linux use **Terminal** |

**You do not need to install:**
- **Maven** (the Java build tool). The backend includes the *Maven Wrapper* (`mvnw` / `mvnw.cmd`), which downloads the right Maven version (3.10) the first time you run it.
- **Angular CLI** globally. It's installed into the frontend folder by `npm install` and run with `npm` / `npx`.
- **A database.** The data is a plain CSV file.

**Where to get them:**
- JDK 27: <https://jdk.java.net/27/> or <https://adoptium.net/>. After installing, make sure `java -version` prints 27. If it shows an older version, set the `JAVA_HOME` environment variable to the JDK 27 folder and put its `bin` folder first in your `PATH`.
- Node.js 22 LTS: <https://nodejs.org/>. npm is installed with it.

> **About Node.js versions:** Angular 19 officially supports Node.js 18.19+, 20.11+ and 22. A newer Node.js (for example 26) also works, but Angular prints an "Unsupported" warning. Node.js 22 LTS avoids that warning.

---

## 2. Installation

Both folders must sit **next to each other** inside the same parent folder:

```
GitHub/
├── transaction-management-api/      ← backend (this folder)
└── transaction-management-system/   ← frontend
```

### Step 1: Get both folders
Clone or copy both projects into the same parent folder, as shown above.

### Step 2: Install the backend
Open a terminal **in the `transaction-management-api` folder** and run:

Windows (PowerShell):
```powershell
.\mvnw.cmd clean package
```

macOS / Linux:
```bash
./mvnw clean package
```

This downloads Maven and every Java library the backend needs, compiles the code and runs the tests. The first run can take a few minutes. It's finished when you see **`BUILD SUCCESS`**.

> On macOS/Linux, if you get `permission denied`, run `chmod +x mvnw` once and try again.

### Step 3: Install the frontend
Open a **second** terminal **in the `transaction-management-system` folder** and run:

```bash
npm install
```

This downloads Angular, PrimeNG and the other packages into a `node_modules` folder. It's finished when the prompt comes back without `ERR!` lines. Warnings (`npm warn …`) are normal.

---

## 3. Configuration

**Everything works with the default settings. You don't need to change anything to run the app on your own computer.** This section is for when you want to change a port, a file location or the allowed website.

### Backend: `src/main/resources/application.properties`

| Setting | Default | What it means |
| --- | --- | --- |
| `server.port` | `8082` | The port the API listens on: `http://localhost:8082` |
| `app.csv.path` | `data/transactions.csv` | The CSV file the API reads and writes. A relative path starts from the folder where you start the backend. |
| `app.csv.seed` | `classpath:seed/transactions.csv` | The starting data, copied into `app.csv.path` the first time the backend starts (see below). `classpath:` means "inside the app's own resources". |
| `app.cors.allowed-origins` | `http://localhost:4200` | Websites allowed to call the API from a browser. Separate several with commas. |

**Change a setting without editing the file:** every setting can be overridden with an environment variable. Write the name in capital letters and replace `.` and `-` with `_`:

| Setting | Environment variable |
| --- | --- |
| `server.port` | `SERVER_PORT` |
| `app.csv.path` | `APP_CSV_PATH` |
| `app.cors.allowed-origins` | `APP_CORS_ALLOWED_ORIGINS` |

For example, to run on port 9090:

```powershell
# Windows PowerShell
$env:SERVER_PORT = "9090"; .\mvnw.cmd spring-boot:run
```
```bash
# macOS / Linux
SERVER_PORT=9090 ./mvnw spring-boot:run
```

> **If you change the backend port**, also change `apiUrl` in the frontend (below). **If you change the frontend's address or port**, add it to `app.cors.allowed-origins`.

### How the starting data (seed) works
- The provided transactions are in `src/main/resources/seed/transactions.csv`.
- **The first time** the backend starts, it creates `data/transactions.csv` as a copy of the seed. If that file already exists, it's left untouched, so your data is never overwritten.
- New transactions are added to `data/transactions.csv`. The seed file never changes.
- **To reset to the original data:** stop the backend, delete `data/transactions.csv`, then start the backend again.

### Frontend: `src/environments/environment.ts`

```ts
export const environment = {
  apiUrl: 'http://localhost:8082',   // the backend's address, without a trailing slash
};
```

---

## 4. Running the application

You need **two terminals open at the same time**: one for the backend and one for the frontend. Start the backend first.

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

Wait until the output shows a line like:

```
Tomcat started on port 8082 (http) with context path '/'
```

Check it works by opening <http://localhost:8082/transactions> in your browser. You should see JSON text starting with `{"success":true,"message":"Loaded 12 transactions",...`.

### Terminal 2: start the frontend
In the `transaction-management-system` folder:

```bash
npm start
```

Wait until it prints `Local: http://localhost:4200/`, then open **<http://localhost:4200>** in your browser. You should see the transactions table with the 12 starting transactions.

### Stopping
Press **Ctrl + C** in each terminal. On Windows, answer `Y` if it asks *"Terminate batch job?"*.

### Optional: run the backend as a single file
`.\mvnw.cmd clean package` (or `./mvnw clean package`) creates `target/transaction-management-api-0.0.1-SNAPSHOT.jar`. You can run it anywhere JDK 27 is installed:

```bash
java -jar target/transaction-management-api-0.0.1-SNAPSHOT.jar
```

---

## 5. API documentation

- **Base URL:** `http://localhost:8082`
- **Data format:** JSON in and out (`Content-Type: application/json`)
- **Every response has the same three fields**, whether it worked or not:

| Field | Type | Meaning |
| --- | --- | --- |
| `success` | boolean | `true` if the request worked |
| `message` | string | A sentence the frontend shows to the user (as a toast message) |
| `data` | object, array or `null` | The result. `null` when `success` is `false`. |

**A transaction:**

| Field | Type | Example | Notes |
| --- | --- | --- | --- |
| `transactionDate` | string | `"2025-03-01"` | Format `YYYY-MM-DD` |
| `accountNumber` | string | `"7289-3445-1121"` | 12 digits as `xxxx-xxxx-xxxx` |
| `accountHolderName` | string | `"Maria Johnson"` | |
| `amount` | number | `150.00` | Always 2 decimal places |
| `status` | string | `"Settled"` | `"Pending"`, `"Settled"` or `"Failed"` |

### `GET /transactions`: list all transactions

Returns every transaction in the CSV file, in file order (oldest first).

**Request**
```bash
curl http://localhost:8082/transactions
```

**Response: `200 OK`**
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
    },
    {
      "transactionDate": "2025-03-02",
      "accountNumber": "1122-3456-7890",
      "accountHolderName": "John Smith",
      "amount": 75.50,
      "status": "Pending"
    }
  ]
}
```
(shortened: the real response has all 12 transactions)

**Response: `500 Internal Server Error`** (the CSV file can't be read)
```json
{ "success": false, "message": "Could not load transactions. Please try again.", "data": null }
```

### `POST /transactions`: add a transaction

Saves a new transaction. **Don't send a `status`.** The server picks one at random: `Pending`, `Settled` or `Failed`.

**Request body**

| Field | Required | Rules |
| --- | --- | --- |
| `transactionDate` | Yes | A real date in `YYYY-MM-DD` format (`2025-02-30` is rejected) |
| `accountNumber` | Yes | 12 digits. Dashes are optional (`123456789012` and `1234-5678-9012` both work); it's saved as `1234-5678-9012`. |
| `accountHolderName` | Yes | Up to 100 characters. Extra spaces are removed. |
| `amount` | Yes | A number more than 0, with at most 2 decimal places |

**Request**

macOS / Linux:
```bash
curl -X POST http://localhost:8082/transactions \
  -H "Content-Type: application/json" \
  -d '{"transactionDate":"2025-03-11","accountNumber":"1234-5678-9012","accountHolderName":"Juan Dela Cruz","amount":250.5}'
```

Windows PowerShell (PowerShell's own `curl` works differently, so this uses `Invoke-RestMethod`):
```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:8082/transactions -ContentType "application/json" `
  -Body '{"transactionDate":"2025-03-11","accountNumber":"1234-5678-9012","accountHolderName":"Juan Dela Cruz","amount":250.5}'
```

**Response: `201 Created`**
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

**Response: `400 Bad Request`** (a rule was broken). `message` says what's wrong:
```json
{ "success": false, "message": "Account number must be 12 digits, like 7289-3445-1121", "data": null }
```

All `400` messages:

| Problem | `message` |
| --- | --- |
| No body | `Request body is required` |
| Date missing | `Transaction date is required` |
| Date invalid | `Transaction date must be a real date in YYYY-MM-DD format` |
| Account number missing | `Account number is required` |
| Account number invalid | `Account number must be 12 digits, like 7289-3445-1121` |
| Name missing | `Account holder name is required` |
| Name too long | `Account holder name must be 100 characters or fewer` |
| Amount missing | `Amount is required` |
| Amount 0 or less | `Amount must be more than 0` |
| More than 2 decimals | `Amount can have up to 2 decimal places` |
| Amount over 12 digits | `Amount is too large` |
| Body isn't valid JSON, or a field has the wrong type (e.g. `"amount": "abc"`) | `The request is not valid. Check that every field has the right format.` |

**Response: `500 Internal Server Error`** (the CSV file can't be written)
```json
{ "success": false, "message": "Could not save the transaction. Please try again.", "data": null }
```

### The CSV file

`data/transactions.csv` uses these columns. Names with commas are wrapped in quotes automatically.

```csv
Transaction Date,Account Number,Account Holder Name,Amount,Status
2025-03-01,7289-3445-1121,Maria Johnson,150.00,Settled
2025-03-11,1234-5678-9012,"Dela Cruz, Juan",250.50,Pending
```

---

## 6. Testing

### Automated tests

**Backend:** in `transaction-management-api`:
```powershell
.\mvnw.cmd test        # Windows
```
```bash
./mvnw test            # macOS / Linux
```
Expected result: `Tests run: 28, Failures: 0, Errors: 0` and `BUILD SUCCESS`. The tests never touch your real `data/transactions.csv`: they use temporary files.

| Test class | What it checks |
| --- | --- |
| `TransactionCsvRepositoryTest` | The seed is copied on first start; an existing file is never overwritten; saved rows read back correctly, even names with commas and quotes; bad rows are skipped; a file without a final line break is appended to correctly |
| `TransactionServiceTest` | Valid input is cleaned up and saved with a status; each invalid input is rejected with the right message |
| `TransactionControllerTest` | The real HTTP endpoints: status codes, the response shape, random status, invalid JSON, CORS allowed for `localhost:4200` and blocked for other websites |
| `TransactionControllerFailureTest` | An unreadable CSV returns `500` with a safe message |

**Frontend:** in `transaction-management-system` (needs Google Chrome):
```bash
npm test -- --watch=false --browsers=ChromeHeadless
```
Expected result: `TOTAL: 27 SUCCESS`. Running just `npm test` opens a Chrome window and re-runs the tests whenever a file changes. Press Ctrl + C to stop.

### Manual test checklist

With both parts running, open <http://localhost:4200> and try:

1. **Table loads:** 12 transactions appear, with date, account number, name, amount and a coloured status.
2. **Add a transaction:** click **Add transaction**, fill in all four fields, click **Add transaction** in the form.
   - The form closes, a green **"Transaction added with status …"** message appears in the top right, and the new row is highlighted in the table.
   - Add a few more and notice the status is random.
3. **Validation:** open the form and click **Add transaction** with empty fields. Each field shows what's missing, and nothing is sent.
4. **Data is saved:** refresh the page. Your new transactions are still there. Open `transaction-management-api/data/transactions.csv` in a text editor to see them as rows.
5. **Server down:** stop the backend (Ctrl + C) and refresh the page. A red **"Not loaded"** message appears and the table offers **Try again**. Start the backend again and click **Try again**.
6. **Bulk upload:** click **Bulk upload**, click **Download CSV template**, fill it in and upload it. Valid rows are imported, and rows with problems are listed with the reason.
7. **Search, sort, pages:** type in the search box, click a column header to sort, and change **Rows per page**.

### Testing the API without the frontend
Use the `curl` / `Invoke-RestMethod` examples in [API documentation](#5-api-documentation), or a tool such as Postman.

---

## 7. How the backend is built

The goal is simple code that's easy to change. Each layer has one job:

```
HTTP request
   │
   ▼
Spring MVC ── CORS check (config/CorsConfig)            ← runs before the controller
   │       └─ JSON → Java object (bad JSON → exception/BadRequestBodyHandler)
   ▼
controller/TransactionController       HTTP only: log, call the service, build the response
   ▼
service/TransactionService             Business rules: validate, clean up input, pick a random status
   ▼
repository/TransactionCsvRepository    Storage only: read and append the CSV file safely
   ▼
data/transactions.csv
```

```
src/main/java/com/marcangelo/transaction_management_api/
├── controller/TransactionController.java     GET and POST /transactions
├── service/TransactionService.java           validation and random status
├── repository/TransactionCsvRepository.java  CSV read/append, seed copy, locking
├── model/Transaction.java                    one transaction (Java record)
├── model/TransactionStatus.java              Pending / Settled / Failed
├── dto/CreateTransactionRequest.java         POST body
├── dto/ApiResponse.java                      { success, message, data }
├── exception/ValidationException.java        bad input → 400
├── exception/BadRequestBodyHandler.java      unreadable JSON → 400 in the same shape
└── config/CorsConfig.java                    lets http://localhost:4200 call the API
src/main/resources/
├── application.properties                    settings (see Configuration)
└── seed/transactions.csv                     the provided starting data
```

**Every controller method follows the same pattern:**
```java
try {
    log.info(...);                        // log the request
    var result = service.create(request); // call the service layer
    return ResponseEntity.status(201).body(ApiResponse.success(message, result));
} catch (ValidationException e) {         // the client sent bad data
    log.warn(...);
    return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
} catch (Exception e) {                   // anything unexpected
    log.error(..., e);
    return ResponseEntity.status(500).body(ApiResponse.error("Could not save the transaction..."));
}
```

**Design decisions**
- **CSV handling uses Apache Commons CSV** instead of splitting lines on commas, so names like `"Dela Cruz, Juan"` are stored and read correctly.
- **Safe with many users at once:** a read/write lock lets many reads happen together but only one write at a time, so two saves can't mix their lines in the file.
- **Robust reading:** one damaged row in the CSV is skipped (and logged) instead of breaking the whole list.
- **Money uses `BigDecimal`**, not floating-point numbers, so amounts like `0.10` are exact.
- **The server assigns the status**, so a client can't choose `Settled` itself.
- **Errors don't leak details:** unexpected errors return a generic message; the full error goes to the backend log.
- **CORS is configured once** in `CorsConfig` for all endpoints, rather than on each controller. The allowed website comes from `application.properties`.

---

## 8. Troubleshooting

| Problem | Cause and fix |
| --- | --- |
| `release version 27 not supported` or `invalid target release: 27` | Maven is using an older Java. Install JDK 27 and set `JAVA_HOME` to it. Check with `java -version`. |
| `Port 8082 was already in use` | Another program uses the port. Stop it, or start the backend on another port (see [Configuration](#3-configuration)) and update the frontend's `apiUrl`. |
| `Port 4200 is already in use` | Another frontend is already running. Close it, or run `npm start -- --port 4300` and add `http://localhost:4300` to `app.cors.allowed-origins`. |
| The page shows **"Not loaded"** / **"Couldn't reach the server"** | The backend isn't running, or `apiUrl` in `environment.ts` doesn't match its port. |
| The browser console shows a **CORS** error | The frontend's address isn't in `app.cors.allowed-origins`. The address must match exactly, including `http://` and the port. |
| I want the original 12 transactions back | Stop the backend, delete `data/transactions.csv`, start it again. |
| `npm` prints `Unsupported` for Node.js | Your Node.js is newer than Angular 19 officially supports. It still works; install Node.js 22 LTS to remove the warning. |

---

## 9. Use of AI tools

This project was built with help from **Claude Code** (Anthropic's AI coding assistant), used as a pair programmer.

**How the AI was used**
1. **Frontend Analysis and Schema Alignment:** Examined the existing Angular code to identify the expected JSON field names, validation rules, and response structure, ensuring consistency between the frontend and backend.
2. **Backend Development:** Assisted in designing the backend structure and implementing code and tests based on the developer's established controller pattern. It also recommended improvements for reliability, including read/write locking, handling names containing commas, skipping invalid rows, and safely appending data to files without a trailing newline.
3. **Frontend Integration:** Assisted with implementing PrimeNG toast notifications and updating frontend tests to accommodate the new API response structure.
4. **Validation and Testing:** Helped check syntax, validate implementation logic, run both frontend and backend test suites, and verify application behavior through browser testing.
5. **Documentation:** Assisted in writing the README files for both the backend and frontend, covering prerequisites, installation, configuration, running the application, API documentation with request/response examples, and testing, written for readers unfamiliar with the frameworks and tools used.

**How it contributed:** it shortened the time from spec to a tested, working app, and the automated tests and browser checks caught problems before submission.
