import { type AfterViewInit, Component, type ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';
import { type FieldErrors, type NewTransaction, type Transaction, validateTransaction } from '../transaction';
import { TransactionService, errorMessage } from '../transaction.service';

const ACCOUNT_NUMBER_DIGITS = 12;
const digitsOf = (value: string) => value.replace(/\D/g, '');
const groupDigits = (value: string) => digitsOf(value).match(/\d{1,4}/g)?.join('-') ?? '';

@Component({
  selector: 'app-add-transaction',
  imports: [ReactiveFormsModule, Toast],
  templateUrl: './add-transaction.component.html',
  styleUrl: './add-transaction.component.scss',
})
export class AddTransactionComponent implements AfterViewInit {
  readonly added = output<Transaction>();
  readonly closed = output<void>();

  private readonly service = inject(TransactionService);
  private readonly messages = inject(MessageService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly fields: {
    key: keyof NewTransaction;
    label: string;
    type: string;
    placeholder: string;
  }[] = [
      { key: 'transactionDate', label: 'Transaction date', type: 'date', placeholder: '' },
      { key: 'accountNumber', label: 'Account number', type: 'text', placeholder: 'xxxx-xxxx-xxxx' },
      { key: 'accountHolderName', label: 'Account holder name', type: 'text', placeholder: 'John Doe' },
      { key: 'amount', label: 'Amount', type: 'number', placeholder: '0.00' },
    ];
  protected readonly form = new FormGroup({
    transactionDate: new FormControl(''),
    accountNumber: new FormControl(''),
    accountHolderName: new FormControl(''),
    amount: new FormControl<number | string | null>(null),
  });
  protected readonly errors = signal<FieldErrors>({});
  protected readonly saving = signal(false);

  ngAfterViewInit(): void {
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  /** Keeps the modal open until the save finishes, so its result is never lost. */
  protected onEscape(event: Event): void {
    if (this.saving()) {
      event.preventDefault();
    }
  }

  protected clearError(key: keyof NewTransaction): void {
    this.errors.update((errors) => ({ ...errors, [key]: undefined }));
  }

  protected onTextInput(key: keyof NewTransaction, input: HTMLInputElement): void {
    this.clearError(key);
    if (key === 'accountNumber') {
      this.formatAccountNumber(input);
    }
  }

  /** Stops a 13th digit from being typed into the account number. */
  protected onBeforeInput(key: keyof NewTransaction, event: InputEvent): void {
    const input = event.target as HTMLInputElement;
    const isFull = digitsOf(input.value).length >= ACCOUNT_NUMBER_DIGITS;
    const replacesText = input.selectionStart !== input.selectionEnd;
    if (key === 'accountNumber' && event.inputType === 'insertText' && isFull && !replacesText) {
      event.preventDefault();
    }
  }

  /**
   * Shows the digits as 0000-0000-0000 and keeps the cursor after the same digit.
   * Extra pasted digits are kept, so validation reports them instead of saving a cut-off number.
   */
  private formatAccountNumber(input: HTMLInputElement): void {
    const formatted = groupDigits(input.value);
    if (formatted === input.value) {
      return;
    }
    const cursor = groupDigits(input.value.slice(0, input.selectionStart ?? undefined)).length;
    this.form.controls.accountNumber.setValue(formatted);
    input.setSelectionRange(cursor, cursor);
  }

  protected submit(): void {
    if (this.saving()) {
      return;
    }
    const checked = validateTransaction(this.form.value);
    if (!checked.ok) {
      this.errors.set(checked.errors);
      const firstInvalid = this.fields.find(({ key }) => checked.errors[key]);
      this.dialog().nativeElement.querySelector<HTMLElement>(`#${firstInvalid?.key}`)?.focus();
      return;
    }
    this.errors.set({});
    this.saving.set(true);
    this.service.addTransaction(checked.value).subscribe({
      next: (response) => {
        this.added.emit(response.data);
        this.close();
        this.messages.add({ severity: 'success', summary: 'Saved', detail: response.message });
      },
      error: (error) => {
        this.saving.set(false);
        // The modal stays open, so the message goes to the toast inside it.
        this.messages.add({
          key: 'dialog',
          severity: 'error',
          summary: 'Not saved',
          detail: errorMessage(error, "Couldn't reach the server. Try again."),
        });
      },
    });
  }
}
