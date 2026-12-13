import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CustomerAiAnalysis } from './customer-ai-analysis';

describe('CustomerAiAnalysis', () => {
  let component: CustomerAiAnalysis;
  let fixture: ComponentFixture<CustomerAiAnalysis>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CustomerAiAnalysis],
    }).compileComponents();

    fixture = TestBed.createComponent(CustomerAiAnalysis);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
