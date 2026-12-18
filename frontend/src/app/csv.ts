import { type NewTransaction, validateTransaction } from './transaction';

const COLUMNS: Record<keyof NewTransaction, string> = {
  transactionDate: 'Transaction Date',
  accountNumber: 'Account Number',
  accountHolderName: 'Account Holder Name',
  amount: 'Amount',
};

export interface RowError {
  /** Row number as a spreadsheet shows it: the header is row 1. */
  row: number;
  accountHolderName: string;
  message: string;
}

export interface ParsedUpload {
  valid: NewTransaction[];
  errors: RowError[];
}

/** Splits CSV text into rows of fields, including quoted commas, quotes and line breaks. */
export function parseCsv(csv: string): string[][] {
  const source = csv.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char !== '"') {
        field += char;
      } else if (source[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
      }
    } else if (char === '"' && field === '') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') {
        i++;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (quoted) {
    throw new Error('The file has an opening quote (") with no closing quote.');
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Checks an uploaded file row by row. Throws if the file can't be read at all. */
export function parseUpload(csv: string): ParsedUpload {
  const [header = [], ...rows] = parseCsv(csv);
  const names = header.map((name) => name.trim().toLowerCase());
  const keys = Object.keys(COLUMNS) as (keyof NewTransaction)[];
  const missing = keys.filter((key) => !names.includes(COLUMNS[key].toLowerCase()));
  if (missing.length > 0) {
    throw new Error(`The file is missing: ${missing.map((key) => COLUMNS[key]).join(', ')}.`);
  }

  const result: ParsedUpload = { valid: [], errors: [] };
  rows.forEach((row, index) => {
    if (isBlank(row)) {
      return;
    }
    const input = Object.fromEntries(
      keys.map((key) => [key, row[names.indexOf(COLUMNS[key].toLowerCase())] ?? '']),
    );
    const checked = validateTransaction(input);
    const messages = checked.ok ? [] : Object.values(checked.errors);
    if (row.length > header.length) {
      messages.unshift('Too many values; put quotes around text that contains a comma');
    }
    if (checked.ok && messages.length === 0) {
      result.valid.push(checked.value);
    } else {
      result.errors.push({
        row: index + 2,
        accountHolderName: input['accountHolderName'].trim(),
        message: messages.join('. '),
      });
    }
  });
  return result;
}

function isBlank(row: string[]): boolean {
  return row.every((field) => field.trim() === '');
}
