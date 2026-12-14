import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Transaction {
  transactionId?: number;
  customerId: number;
  itemName: string;
  amount: number;
  type: string;
  paidAmount?: number;
  paidDate?: string | null;
  linkedCreditTransactionId?: number | null;
  transactionDate?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TransactionService {

  private apiUrl = `${environment.apiUrl}/Transactions`;

  constructor(private http: HttpClient) {}

  getTransactions(): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(this.apiUrl);
  }

  getTransactionsByCustomer(customerId: number): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(`${this.apiUrl}/customer/${customerId}`);
  }

  addTransaction(transaction: Transaction): Observable<Transaction> {
    return this.http.post<Transaction>(this.apiUrl, transaction);
  }

  updateTransaction(id: number, transaction: Transaction): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, transaction);
  }

  payUdhar(id: number, amount?: number, itemName?: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/pay`, {
      amount,
      itemName
    });
  }

  deleteTransaction(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  getCustomerBalance(customerId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/customer/${customerId}/balance`);
  }
}
