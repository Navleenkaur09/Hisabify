




import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Customer, CustomerService } from '../../services/customer';

@Component({
  selector: 'app-customers',
  imports: [CommonModule, FormsModule],
  templateUrl: './customers.html',
  styleUrl: './customers.css',
})
export class Customers implements OnInit { 
  editingCustomerId: number | null = null;

  customers: Customer[] = [];

  loading = true;
  errorMessage = '';
  successMessage = '';

  showForm = false;
  saving = false;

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
        this.errorMessage = 'Unable to load customers.';
        this.loading = false;
      }
    });
  }

  openAddForm(): void {
    this.showForm = true;
    this.successMessage = '';
    this.errorMessage = '';
  }

  cancelForm(): void {
    this.showForm = false;
    this.resetForm();
  }

 

addCustomer(): void {
  if (
    !this.newCustomer.name.trim() ||
    !this.newCustomer.phone.trim()
  ) {
    this.errorMessage = 'Name and phone number are required.';
    return;
  }

  this.saving = true;
  this.errorMessage = '';
  this.successMessage = '';

  this.customerService.addCustomer(this.newCustomer).subscribe({
    next: (response) => {
      console.log('Customer saved:', response);

      this.saving = false;
      this.showForm = false;
      this.successMessage = 'Customer added successfully!';

      this.resetForm();
      this.cdr.detectChanges();

      this.loadCustomers();
    },
    error: (error) => {
      console.error('Error:', error);

      this.saving = false;
      this.errorMessage = 'Unable to add customer.';

      this.cdr.detectChanges();
    }
  });
}

editCustomer(customer: Customer): void {
  console.log('Edit button clicked:', customer);

  this.editingCustomerId = customer.customerId!;

  this.newCustomer = {
    name: customer.name,
    phone: customer.phone,
    address: customer.address
  };

  this.showForm = true;
  this.successMessage = '';
  this.errorMessage = '';

  this.cdr.detectChanges();
}

updateCustomer(): void {
  if (
    !this.newCustomer.name.trim() ||
    !this.newCustomer.phone.trim()
  ) {
    this.errorMessage = 'Name and phone number are required.';
    return;
  }

  if (this.editingCustomerId === null) return;

  this.saving = true;

  this.customerService.updateCustomer(
    this.editingCustomerId,
    this.newCustomer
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
      this.errorMessage = 'Unable to update customer.';
      this.cdr.detectChanges();
    }
  });
}

deleteCustomer(customer: Customer): void {
  const confirmed = confirm(
    `Are you sure you want to delete ${customer.name}?`
  );

  if (!confirmed) return;

  this.customerService.deleteCustomer(customer.customerId!).subscribe({
    next: () => {
      this.successMessage = 'Customer deleted successfully!';
      this.errorMessage = '';

      this.loadCustomers();
      this.cdr.detectChanges();
    },
    error: (error) => {
      console.error('Error deleting customer:', error);
      this.errorMessage = 'Unable to delete customer.';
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
