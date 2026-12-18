import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MessageService } from 'primeng/api';
import type { Transaction } from './transaction';
import { environment } from '../environments/environment';
import { AppComponent } from './app.component';

const URL = `${environment.apiUrl}/transactions`;

/** Wraps data the way the API does. */
const ok = <T>(data: T, message = 'OK') => ({ success: true, message, data });

const transactions: Transaction[] = Array.from({ length: 12 }, (_, i) => ({
  transactionDate: `2025-03-${String(i + 1).padStart(2, '0')}`,
  accountNumber: `000${i}`,
  accountHolderName: `Holder ${i + 1}`,
  amount: (i + 1) * 9,
  status: i === 0 ? 'Failed' : 'Settled',
}));

describe('AppComponent', () => {
  let fixture: ComponentFixture<AppComponent>;
  let http: HttpTestingController;
  let page: HTMLElement;

  const names = () => [...page.querySelectorAll('td.name')].map((cell) => cell.textContent);
  const click = (text: string) => {
    [...page.querySelectorAll('button')].find((button) => button.textContent?.includes(text))!.click();
    fixture.detectChanges();
  };
  const type = (selector: string, value: string) => {
    const input = page.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), MessageService],
    });
    fixture = TestBed.createComponent(AppComponent);
    http = TestBed.inject(HttpTestingController);
    page = fixture.nativeElement;
    fixture.autoDetectChanges();
    http.expectOne(URL).flush(ok(transactions));
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('shows the newest 10 first, then the rest on the next page', () => {
    expect(names().length).toBe(10);
    expect(names()[0]).toBe('Holder 12');
    click('Next');
    expect(names()).toEqual(['Holder 2', 'Holder 1']);
  });

  it('shows the API message in a toast when a save is rejected', () => {
    click('Add transaction');
    type('#transactionDate', '2025-01-01');
    type('#accountNumber', '7289-3445-0099');
    type('#accountHolderName', 'New Holder');
    type('#amount', '25.5');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    http.expectOne({ method: 'POST', url: URL }).flush(
      { success: false, message: 'Account number must be 12 digits, like 7289-3445-1121', data: null },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();
    expect(page.querySelector('dialog p-toast')?.textContent).toContain('Account number must be 12 digits');
    expect(page.querySelector('dialog')?.open).toBeTrue();
  });

  it('sorts amounts as numbers', () => {
    click('Amount');
    expect(names().slice(0, 2)).toEqual(['Holder 1', 'Holder 2']);
    click('Amount');
    expect(names()[0]).toBe('Holder 12');
  });

  it('switches between light and dark mode', () => {
    const toggle = page.querySelector<HTMLButtonElement>('[role=switch]')!;
    const before = toggle.getAttribute('aria-checked');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-checked')).not.toBe(before);
    expect(document.documentElement.dataset['theme']).toBe(before === 'true' ? 'light' : 'dark');
  });

  it('searches all pages and returns to page 1', () => {
    click('Next');
    type('.search', 'failed');
    expect(names()).toEqual(['Holder 1']);
  });

  it('does not submit an invalid form', () => {
    click('Add transaction');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(page.querySelector('#amount-error')?.textContent).toBe('Enter an amount');
    http.expectNone(URL);
  });

  it('formats the account number and removes letters', () => {
    click('Add transaction');
    type('#accountNumber', '72a8934b451121x');
    expect(page.querySelector<HTMLInputElement>('#accountNumber')!.value).toBe('7289-3445-1121');
    type('#accountNumber', '72893');
    expect(page.querySelector<HTMLInputElement>('#accountNumber')!.value).toBe('7289-3');
    type('#accountHolderName', 'Al Dune');
    expect(page.querySelector<HTMLInputElement>('#accountHolderName')!.value).toBe('Al Dune');
  });

  it('adds a transaction and shows the page it lands on', () => {
    click('Add transaction');
    type('#transactionDate', '2025-01-01');
    type('#accountNumber', '7289-3445-0099');
    type('#accountHolderName', 'New Holder');
    type('#amount', '25.5');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne({ method: 'POST', url: URL });
    expect(request.request.body).toEqual({
      transactionDate: '2025-01-01',
      accountNumber: '7289-3445-0099',
      accountHolderName: 'New Holder',
      amount: 25.5,
    });
    request.flush(ok({ ...request.request.body, status: 'Pending' }, 'Transaction added with status Pending'));
    fixture.detectChanges();
    expect(names()).toContain('New Holder');
    expect(page.querySelector('p-toast')?.textContent).toContain('Transaction added with status Pending');
  });

  it('imports valid rows one at a time and retries only the rows that were not saved', async () => {
    click('Bulk upload');
    const files = new DataTransfer();
    files.items.add(
      new File(
        [
          'Transaction Date,Account Number,Account Holder Name,Amount\n' +
            '2025-06-01,728934450001,One,1\nbad,728934450002,Two,2\n2025-06-03,728934450003,Three,3\n',
        ],
        'test.csv',
      ),
    );
    const input = page.querySelector<HTMLInputElement>('input[type=file]')!;
    input.files = files.files;
    input.dispatchEvent(new Event('change'));
    await new Promise((resolve) => setTimeout(resolve, 100));
    fixture.detectChanges();
    expect(page.querySelector('.problem')?.textContent).toContain('YYYY-MM-DD');

    const expectPost = (name: string) => {
      const request = http.expectOne({ method: 'POST', url: URL });
      expect(request.request.body.accountHolderName).toBe(name);
      return request;
    };
    click('Import 2');
    const first = expectPost('One');
    first.flush(ok({ ...first.request.body, status: 'Settled' }));
    expectPost('Three').flush(
      { success: false, message: 'Could not save the transaction. Please try again.', data: null },
      { status: 500, statusText: 'Server error' },
    );
    fixture.detectChanges();
    expect(page.querySelector('dialog .error')?.textContent).toContain("1 imported. 1 couldn't be imported");
    expect(page.querySelector('dialog p-toast')?.textContent).toContain('Could not save the transaction');

    click('Import 1');
    const retry = expectPost('Three');
    retry.flush(ok({ ...retry.request.body, status: 'Pending' }));
    fixture.detectChanges();
    expect(names().slice(0, 2)).toEqual(['Three', 'One']);
  });
});
