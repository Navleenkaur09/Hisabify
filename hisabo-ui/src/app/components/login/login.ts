import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../services/auth';
import { extractApiError } from '../../utils/ledger';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  username = '';
  email = '';
  password = '';
  errorMessage = '';
  loading = false;
  showPassword = false;

  constructor(
    private auth: Auth,
    private router: Router
  ) {}

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  login(): void {
    this.errorMessage = '';

    const username = this.username.trim();
    const email = this.email.trim();

    if (!username || !email || !this.password) {
      this.errorMessage = 'Please enter username, email, and password.';
      return;
    }

    this.loading = true;

    this.auth.login(username, email, this.password).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/']);
      },
      error: (error) => {
        this.loading = false;
        if (error.status === 0) {
          this.errorMessage = 'Unable to reach the server. Please check your connection.';
        } else if (error.status >= 500) {
          this.errorMessage = extractApiError(
            error,
            'Server error while signing in. Please verify backend database configuration.'
          );
        } else {
          this.errorMessage = extractApiError(error, 'Invalid email or password.');
        }
      }
    });
  }
}
