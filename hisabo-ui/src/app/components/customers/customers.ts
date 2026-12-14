import { Component, OnInit, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Customer, CustomerService } from '../../services/customer';
import { extractApiError } from '../../utils/ledger';

@Component({
  selector: 'app-customers',
  imports: [CommonModule, FormsModule],
  templateUrl: './customers.html',
  styleUrl: './customers.css',
})
export class Customers implements OnInit {
  editingCustomerId: number | null = null;

  customers: Customer[] = [];
  searchTerm = '';

  loading = true;
  errorMessage = '';
  successMessage = '';

  showForm = false;
  saving = false;

  customerToDelete: Customer | null = null;
  deleting = false;

  newCustomer: Customer = {
    name: '',
    phone: '',
    address: ''
  };

  constructor(
    private customerService: CustomerService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCustomers();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.customerToDelete) {
      this.cancelDelete();
    } else if (this.showForm) {
      this.cancelForm();
    }
  }

  dismissSuccess(): void {
    this.successMessage = '';
    this.cdr.detectChanges();
  }

  dismissError(): void {
    this.errorMessage = '';
    this.cdr.detectChanges();
  }

  get filteredCustomers(): Customer[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.customers;
    return this.customers.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.address || '').toLowerCase().includes(q) ||
      String(c.customerId || '').includes(q)
    );
  }

  getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (parts[0] || 'C').slice(0, 2).toUpperCase();
  }

  loadCustomers(): void {
    this.loading = true;

    this.customerService.getCustomers().subscribe({
      next: (data: Customer[]) => {
        this.customers = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error(error);
        this.errorMessage = extractApiError(error, 'Unable to load customers.');
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  openAddForm(): void {
    this.editingCustomerId = null;
    this.resetForm();
    this.showForm = true;
    this.successMessage = '';
    this.errorMessage = '';
    this.cdr.detectChanges();
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingCustomerId = null;
    this.resetForm();
    this.cdr.detectChanges();
  }

  addCustomer(): void {
    const name = (this.newCustomer.name || '').trim();
    const phone = (this.newCustomer.phone || '').trim();
    const address = (this.newCustomer.address || '').trim();

    if (!name || !phone) {
      this.errorMessage = 'Name and phone number are required.';
      this.cdr.detectChanges();
      return;
    }

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.customerService.addCustomer({ name, phone, address }).subscribe({
      next: () => {
        this.saving = false;
        this.showForm = false;
        this.successMessage = 'Customer added successfully!';
        this.resetForm();
        this.cdr.detectChanges();
        this.loadCustomers();
      },
      error: (error) => {
        console.error('Error adding customer:', error);
        this.saving = false;
        this.errorMessage = extractApiError(error, 'Unable to add customer.');
        this.cdr.detectChanges();
      }
    });
  }

  editCustomer(customer: Customer): void {
    this.editingCustomerId = customer.customerId!;
    this.newCustomer = {
      name: customer.name,
      phone: customer.phone,
      address: customer.address || ''
    };

    this.showForm = true;
    this.successMessage = '';
    this.errorMessage = '';
    this.cdr.detectChanges();
  }

  updateCustomer(): void {
    const name = (this.newCustomer.name || '').trim();
    const phone = (this.newCustomer.phone || '').trim();
    const address = (this.newCustomer.address || '').trim();

    if (!name || !phone) {
      this.errorMessage = 'Name and phone number are required.';
      this.cdr.detectChanges();
      return;
    }

    if (this.editingCustomerId === null) return;

    this.saving = true;
    this.errorMessage = '';

    this.customerService.updateCustomer(
      this.editingCustomerId,
      { name, phone, address }
    ).subscribe({
      next: () => {
        this.saving = false;
        this.showForm = false;
        this.editingCustomerId = null;
        this.successMessage = 'Customer updated successfully!';
        this.resetForm();
        this.loadCustomers();
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error(error);
        this.saving = false;
        this.errorMessage = extractApiError(error, 'Unable to update customer.');
        this.cdr.detectChanges();
      }
    });
  }

  confirmDelete(customer: Customer): void {
    this.customerToDelete = customer;
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.detectChanges();
  }

  cancelDelete(): void {
    this.customerToDelete = null;
    this.cdr.detectChanges();
  }

  executeDelete(): void {
    if (!this.customerToDelete?.customerId) return;

    this.deleting = true;

    this.customerService.deleteCustomer(this.customerToDelete.customerId).subscribe({
      next: () => {
        this.deleting = false;
        this.customerToDelete = null;
        this.successMessage = 'Customer deleted successfully!';
        this.errorMessage = '';
        this.loadCustomers();
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error deleting customer:', error);
        this.deleting = false;
        this.customerToDelete = null;
        this.errorMessage = extractApiError(error, 'Unable to delete customer.');
        this.cdr.detectChanges();
      }
    });
  }

  resetForm(): void {
    this.newCustomer = {
      name: '',
      phone: '',
      address: ''
    };
  }
}
