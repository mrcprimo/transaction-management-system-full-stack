export const STATUSES = ['Pending', 'Settled', 'Failed'] as const;
export type Status = (typeof STATUSES)[number];

export interface NewTransaction {
  transactionDate: string;
  accountNumber: string;
  accountHolderName: string;
  amount: number;
}

export interface Transaction extends NewTransaction {
  status: Status;
}

export type FieldErrors = Partial<Record<keyof NewTransaction, string>>;

export type ValidationResult =
  | { ok: true; value: NewTransaction }
  | { ok: false; errors: FieldErrors };

const MAX_TEXT_LENGTH = 100;
/** 12 digits in groups of 4. The dashes are optional when typing. */
const ACCOUNT_NUMBER = /^(\d{4})-?(\d{4})-?(\d{4})$/;

export function validateTransaction(input: unknown): ValidationResult {
  const raw = (input ?? {}) as Record<string, unknown>;
  const date = text(raw['transactionDate']);
  const accountNumber = text(raw['accountNumber']);
  const accountHolderName = text(raw['accountHolderName']);
  const amount = text(raw['amount']);
  const errors: FieldErrors = {};

  if (!date) {
    errors.transactionDate = 'Enter a transaction date';
  } else if (!isRealDate(date)) {
    errors.transactionDate = 'Date must be a real date in YYYY-MM-DD format';
  }

  if (!accountNumber) {
    errors.accountNumber = 'Enter an account number';
  } else if (!ACCOUNT_NUMBER.test(accountNumber)) {
    errors.accountNumber = 'Account number must be 12 digits, like 7289-3445-1121';
  }

  if (!accountHolderName) {
    errors.accountHolderName = "Enter the account holder's name";
  } else if (accountHolderName.length > MAX_TEXT_LENGTH) {
    errors.accountHolderName = `Name must be ${MAX_TEXT_LENGTH} characters or fewer`;
  }

  if (!amount) {
    errors.amount = 'Enter an amount';
  } else if (!/^-?\d{1,12}(\.\d+)?$/.test(amount)) {
    errors.amount = 'Amount must be a number, like 1250.00';
  } else if (Number(amount) <= 0) {
    errors.amount = 'Amount must be more than 0';
  } else if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    errors.amount = 'Amount can have up to 2 decimal places';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      transactionDate: date,
      accountNumber: accountNumber.replace(ACCOUNT_NUMBER, '$1-$2-$3'),
      accountHolderName,
      amount: Number(amount),
    },
  };
}

/** Trims and puts the value on one line, so each transaction stays on one CSV line. */
function text(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value).replace(/\s+/g, ' ').trim()
    : '';
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}
