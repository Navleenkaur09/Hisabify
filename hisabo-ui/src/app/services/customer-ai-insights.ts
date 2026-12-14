
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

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

  private apiUrl = `${environment.apiUrl}/AIInsights`;

  constructor(private http: HttpClient) {}

  getCustomerInsights(customerId: number): Observable<CustomerAIInsights> {
    return this.http.get<CustomerAIInsights>(
      `${this.apiUrl}/customer/${customerId}`
    );
  }
}
