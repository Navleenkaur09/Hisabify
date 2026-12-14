import { Component, OnInit } from '@angular/core';
import {
  RouterOutlet,
  RouterLink,
  RouterLinkActive,
  Router,
  NavigationEnd
} from '@angular/router';
import { filter } from 'rxjs';
import { Auth } from './services/auth';

@Component({
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive
  ],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements OnInit {

  showLayout = true;
  menuOpen = false;
  userEmail = 'Business Owner';
  userInitials = 'BO';

  constructor(
    private router: Router,
    private auth: Auth
  ) {}

  ngOnInit(): void {
    this.updateLayout();
    this.loadUserProfile();

    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd)
      )
      .subscribe(() => {
        this.updateLayout();
        this.loadUserProfile();
        this.menuOpen = false;
      });
  }

  private updateLayout(): void {
    const url = this.router.url;

    this.showLayout = !(
      url.startsWith('/login') ||
      url.startsWith('/register')
    );
  }

  private loadUserProfile(): void {
    const email = localStorage.getItem('email');
    if (email && email.trim()) {
      this.userEmail = email;
      const namePart = email.split('@')[0] || 'U';
      const segments = namePart.split(/[._-]+/).filter(Boolean);
      if (segments.length >= 2) {
        this.userInitials = (segments[0][0] + segments[1][0]).toUpperCase();
      } else {
        this.userInitials = namePart.slice(0, 2).toUpperCase();
      }
    } else {
      this.userEmail = 'Business Owner';
      this.userInitials = 'BO';
    }
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }

  logout(): void {
    this.auth.logout();
    this.menuOpen = false;
    this.router.navigate(['/login']);
  }
}
