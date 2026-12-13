import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AllCustomersAi } from './all-customers-ai';

describe('AllCustomersAi', () => {
  let component: AllCustomersAi;
  let fixture: ComponentFixture<AllCustomersAi>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AllCustomersAi],
    }).compileComponents();

    fixture = TestBed.createComponent(AllCustomersAi);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
