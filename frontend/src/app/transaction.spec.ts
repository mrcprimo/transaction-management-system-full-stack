import { validateTransaction } from './transaction';

describe('validateTransaction', () => {
  const valid = { transactionDate: '2024-02-29', accountNumber: '7289-3445-1121', accountHolderName: 'Al Dune', amount: 0.01 };

  it('accepts a valid transaction and trims text', () => {
    expect(validateTransaction({ ...valid, accountHolderName: '  Al \n Dune ' })).toEqual({ ok: true, value: valid });
  });

  it('reports every missing field', () => {
    const result = validateTransaction({});
    expect(!result.ok && Object.keys(result.errors).length).toBe(4);
  });

  it('adds the dashes when they are left out', () => {
    expect(validateTransaction({ ...valid, accountNumber: '728934451121' })).toEqual({ ok: true, value: valid });
  });

  for (const change of [
    { accountNumber: '7289-3445-112' },
    { accountNumber: '7289-3445-11212' },
    { accountNumber: '7289-3445-11a1' },
    { accountNumber: '72-8934-451121' },
    { transactionDate: '2025-02-29' },
    { transactionDate: '03/01/2025' },
    { amount: 0 },
    { amount: -5 },
    { amount: 1.234 },
    { amount: '1,250.00' },
    { amount: 1e21 },
  ]) {
    it(`rejects ${JSON.stringify(change)}`, () => {
      expect(validateTransaction({ ...valid, ...change }).ok).toBeFalse();
    });
  }
});
