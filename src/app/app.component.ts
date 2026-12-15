import { DecimalPipe } from '@angular/common';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';
import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { AddTransactionComponent } from './add-transaction/add-transaction.component';
import { BulkUploadComponent } from './bulk-upload/bulk-upload.component';
import type { Transaction } from './transaction';
import { TransactionService, errorMessage } from './transaction.service';
import { type Sort, type SortKey, searchTransactions, sortTransactions } from './transaction-view';

@Component({
  selector: 'app-root',
  imports: [DecimalPipe, Toast, AddTransactionComponent, BulkUploadComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  private readonly service = inject(TransactionService);
  private readonly messages = inject(MessageService);

  protected readonly transactions = signal<Transaction[]>([]);
  protected readonly loadState = signal<'loading' | 'ready' | 'error'>('loading');
  /** The transactions saved by the most recent add or import. */
  protected readonly lastAdded = signal<Transaction[]>([]);

  protected readonly columns: { key: SortKey; label: string }[] = [
    { key: 'transactionDate', label: 'Transaction date' },
    { key: 'accountNumber', label: 'Account number' },
    { key: 'accountHolderName', label: 'Account holder name' },
    { key: 'amount', label: 'Amount' },
    { key: 'status', label: 'Status' },
  ];
  protected readonly pageSizes = [10, 25, 50];

  protected readonly query = signal('');
  protected readonly sort = signal<Sort>({ key: 'transactionDate', direction: 'desc' });
  protected readonly pageSize = signal(10);
  private readonly requestedPage = signal(1);

  protected readonly openModal = signal<'add' | 'bulk' | null>(null);
  protected readonly theme = signal<'light' | 'dark'>('light');

  protected readonly results = computed(() =>
    sortTransactions(searchTransactions(this.transactions(), this.query()), this.sort()),
  );
  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.results().length / this.pageSize())),
  );
  protected readonly page = computed(() => Math.min(this.requestedPage(), this.pageCount()));
  protected readonly firstIndex = computed(() => (this.page() - 1) * this.pageSize());
  protected readonly rows = computed(() =>
    this.results().slice(this.firstIndex(), this.firstIndex() + this.pageSize()),
  );

  constructor() {
    afterNextRender(() => {
      this.theme.set(document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light');
      this.loadTransactions();
    });
  }

  protected loadTransactions(): void {
    this.loadState.set('loading');
    this.service.getTransactions().subscribe({
      next: (response) => {
        this.transactions.set(response.data);
        this.loadState.set('ready');
      },
      error: (error) => {
        this.loadState.set('error');
        this.messages.add({
          severity: 'error',
          summary: 'Not loaded',
          detail: errorMessage(error, "Couldn't reach the server. Check that the API is running."),
        });
      },
    });
  }

  /** Adds saved transactions to the table and goes to the page where the first one appears. */
  protected showAdded(added: Transaction[]): void {
    this.transactions.update((current) => [...current, ...added]);
    this.lastAdded.set(added);
    this.query.set('');
    const index = this.results().findIndex((transaction) => added.includes(transaction));
    this.requestedPage.set(Math.floor(index / this.pageSize()) + 1);
  }

  protected search(query: string): void {
    this.query.set(query);
    this.requestedPage.set(1);
  }

  protected sortBy(key: SortKey): void {
    this.sort.update((sort) => ({
      key,
      direction: sort.key === key && sort.direction === 'asc' ? 'desc' : 'asc',
    }));
    this.requestedPage.set(1);
  }

  protected setPageSize(size: string): void {
    this.pageSize.set(Number(size));
    this.requestedPage.set(1);
  }

  protected goTo(page: number): void {
    this.requestedPage.set(page);
  }

  protected toggleTheme(): void {
    const theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(theme);
    document.documentElement.dataset['theme'] = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // Storage can be blocked; the toggle still works for this visit.
    }
  }
}
