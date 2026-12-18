import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import type { NewTransaction, Transaction } from './transaction';

/** Every API response has this shape. `data` is null when the request failed. */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/transactions`;

  getTransactions(): Observable<ApiResponse<Transaction[]>> {
    return this.http.get<ApiResponse<Transaction[]>>(this.url);
  }

  /** The backend assigns the status and returns the saved transaction. */
  addTransaction(transaction: NewTransaction): Observable<ApiResponse<Transaction>> {
    return this.http.post<ApiResponse<Transaction>>(this.url, transaction);
  }
}

/** The API's message for a failed request, or `fallback` when the API couldn't be reached. */
export function errorMessage(error: unknown, fallback: string): string {
  // Only trust a body in the API's shape: when the server is down, `error.error` is the browser's own error.
  const body = error instanceof HttpErrorResponse ? error.error : undefined;
  const fromApi = body?.success === false && typeof body.message === 'string' && body.message;
  return fromApi || fallback;
}
