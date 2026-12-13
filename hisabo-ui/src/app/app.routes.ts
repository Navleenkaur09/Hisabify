import { Routes } from '@angular/router';

import { Dashboard } from './components/dashboard/dashboard';
import { Customers } from './components/customers/customers';
import { Transactions } from './components/transactions/transactions';
import { AiInsights } from './components/ai-insights/ai-insights';
import { CustomerAiAnalysis } from './components/customer-ai-analysis/customer-ai-analysis';
import { AllCustomersAi } from './components/all-customers-ai/all-customers-ai';
import { Login } from './components/login/login';
import { Register } from './components/register/register';

import { authGuard } from './guards/auth-guard';

export const routes: Routes = [
  // Public routes
  { path: 'login', component: Login },
  { path: 'register', component: Register },

  // Protected routes
  { path: '', component: Dashboard, canActivate: [authGuard] },
  { path: 'customers', component: Customers, canActivate: [authGuard] },
  { path: 'transactions', component: Transactions, canActivate: [authGuard] },
  { path: 'ai-insights', component: AiInsights, canActivate: [authGuard] },
  { path: 'customer-ai-analysis', component: CustomerAiAnalysis, canActivate: [authGuard] },
  { path: 'all-customers-ai', component: AllCustomersAi, canActivate: [authGuard] },

  { path: '**', redirectTo: 'login' }
];
