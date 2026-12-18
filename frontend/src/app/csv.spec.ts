import { parseCsv, parseUpload } from './csv';

const HEADER = 'Transaction Date,Account Number,Account Holder Name,Amount';

describe('csv', () => {
  it('reads quoted commas, quotes, Windows line endings and a byte order mark', () => {
    expect(parseCsv('\uFEFFa,"b, c"\r\n"say ""hi""",\r\n')).toEqual([
      ['a', 'b, c'],
      ['say "hi"', ''],
    ]);
  });

  it('separates valid rows from rows with errors and reports spreadsheet row numbers', () => {
    const result = parseUpload(
      `${HEADER}\n2025-03-01,7289-3445-0001,Al Dune,10.50\n\n2025-02-30,7289-3445-0002,Bo Dune,5\n2025-03-01,7289-3445-0003,Cy Dune,abc\n`,
    );
    expect(result.valid).toEqual([
      { transactionDate: '2025-03-01', accountNumber: '7289-3445-0001', accountHolderName: 'Al Dune', amount: 10.5 },
    ]);
    expect(result.errors.map(({ row }) => row)).toEqual([4, 5]);
  });

  it('flags a row with an unquoted comma', () => {
    expect(parseUpload(`${HEADER}\n2025-03-01,7289-3445-0001,Dune,5,9`).errors[0].message).toContain('Too many values');
  });

  it('rejects a file with a missing column or an unclosed quote', () => {
    expect(() => parseUpload('Transaction Date,Account Number\n')).toThrowError(/Account Holder Name, Amount/);
    expect(() => parseUpload(`${HEADER}\n2025-03-01,7289-3445-0001,"Al,5`)).toThrowError(/closing quote/);
  });
});
