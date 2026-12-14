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
  userName = 'Business Owner';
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
    const storedUsername = (localStorage.getItem('username') || '').trim();
    const storedEmail = (localStorage.getItem('email') || '').trim();
    this.userEmail = storedEmail || 'Business Owner';

    if (storedUsername && !storedUsername.includes('@')) {
      this.userName = storedUsername;
    } else {
      const source = storedUsername || storedEmail;
      if (source) {
        const namePart = source.split('@')[0] || 'User';
        const segments = namePart.split(/[._-]+/).filter(Boolean);
        this.userName =
          segments.length > 0
            ? segments.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ')
            : namePart;
      } else {
        this.userName = 'Business Owner';
      }
    }

    const initialsSource = this.userName.split(/[\s._-]+/).filter(Boolean);
    if (initialsSource.length >= 2) {
      this.userInitials = (initialsSource[0][0] + initialsSource[1][0]).toUpperCase();
    } else {
      this.userInitials = (this.userName || 'BO').slice(0, 2).toUpperCase();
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
