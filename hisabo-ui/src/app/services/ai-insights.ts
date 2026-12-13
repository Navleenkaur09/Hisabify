
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MarkdownComponent } from 'ngx-markdown';

export interface AIInsights {
  totalCustomers: number;
  totalTransactions: number;
  totalCredit: number;
  totalPayments: number;
  outstandingBalance: number;
  aiInsights: string;
}

@Injectable({
  providedIn: 'root'
})
export class AIInsightsService {

  private apiUrl = 'http://localhost:5162/api/AIInsights';

  constructor(private http: HttpClient) {}

  getBusinessSummary(): Observable<AIInsights> {
    return this.http.get<AIInsights>(
      `${this.apiUrl}/business-summary`
    );
  }
}
