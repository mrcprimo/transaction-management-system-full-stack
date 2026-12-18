import { type AfterViewInit, Component, type ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';
import { concatMap, from } from 'rxjs';
import { type ParsedUpload, parseUpload } from '../csv';
import type { Transaction } from '../transaction';
import { TransactionService, errorMessage } from '../transaction.service';

const MAX_FILE_SIZE = 2 * 1024 * 1024;

@Component({
  selector: 'app-bulk-upload',
  imports: [Toast],
  templateUrl: './bulk-upload.component.html',
  styleUrl: './bulk-upload.component.scss',
})
export class BulkUploadComponent implements AfterViewInit {
  readonly added = output<Transaction[]>();
  readonly closed = output<void>();

  private readonly service = inject(TransactionService);
  private readonly messages = inject(MessageService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly fileName = signal('');
  protected readonly parsed = signal<ParsedUpload | null>(null);
  protected readonly error = signal('');
  protected readonly saving = signal(false);
  protected readonly savedCount = signal(0);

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

  protected async choose(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    // Lets the same file be chosen again after it has been corrected.
    input.value = '';
    this.fileName.set(file.name);
    this.parsed.set(null);
    this.error.set('');
    if (file.size > MAX_FILE_SIZE) {
      this.error.set('The file is larger than 2 MB. Split it into smaller files.');
      return;
    }
    try {
      const parsed = parseUpload(await file.text());
      if (parsed.valid.length + parsed.errors.length === 0) {
        this.error.set('The file has no transactions.');
      } else {
        this.parsed.set(parsed);
      }
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : "The file couldn't be read.");
    }
  }

  /** Sends the valid rows to POST /transactions one at a time, in file order. */
  protected importValid(): void {
    const parsed = this.parsed();
    if (!parsed?.valid.length || this.saving()) {
      return;
    }
    const saved: Transaction[] = [];
    this.error.set('');
    this.savedCount.set(0);
    this.saving.set(true);
    from(parsed.valid)
      .pipe(concatMap((transaction) => this.service.addTransaction(transaction)))
      .subscribe({
        next: (response) => {
          saved.push(response.data);
          this.savedCount.set(saved.length);
        },
        error: (error) => {
          // Keep only the rows that weren't saved, so trying again doesn't add duplicates.
          const remaining = parsed.valid.slice(saved.length);
          this.parsed.set({ ...parsed, valid: remaining });
          this.saving.set(false);
          this.error.set(`${saved.length} imported. ${remaining.length} couldn't be imported. Try again.`);
          if (saved.length > 0) {
            this.added.emit(saved);
          }
          this.messages.add({
            key: 'dialog',
            severity: 'error',
            summary: 'Import stopped',
            detail: errorMessage(error, "Couldn't reach the server. Try again."),
          });
        },
        complete: () => {
          this.added.emit(saved);
          this.close();
          this.messages.add({
            severity: 'success',
            summary: 'Imported',
            detail: `${saved.length} ${saved.length === 1 ? 'transaction' : 'transactions'} imported`,
          });
        },
      });
  }
}
