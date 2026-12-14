
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CustomerSummary {
  customerId: number;
  name: string;
  totalTransactions: number;
  totalCredit: number;
  totalPayments: number;
  outstandingBalance: number;
}

export interface AllCustomersAIInsights {
  totalCustomers: number;
  totalCredit: number;
  totalPayments: number;
  totalOutstanding: number;
  customerSummaries: CustomerSummary[];
  aiInsights: string;
}

@Injectable({
  providedIn: 'root'
})
export class AllCustomersAIService {

  private apiUrl = `${environment.apiUrl}/AIInsights`;

  constructor(private http: HttpClient) {}

  getAllCustomerInsights(): Observable<AllCustomersAIInsights> {
    return this.http.get<AllCustomersAIInsights>(
      `${this.apiUrl}/all-customers`
    );
  }
}
