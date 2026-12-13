
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CustomerAIInsights {
  customerId: number;
  customerName: string;
  totalTransactions: number;
  totalCredit: number;
  totalPayments: number;
  outstandingBalance: number;
  aiInsights: string;
}

@Injectable({
  providedIn: 'root'
})
export class CustomerAIInsightsService {

  private apiUrl = 'http://localhost:5162/api/AIInsights';

  constructor(private http: HttpClient) {}

  getCustomerInsights(customerId: number): Observable<CustomerAIInsights> {
    return this.http.get<CustomerAIInsights>(
      `${this.apiUrl}/customer/${customerId}`
    );
  }
}
