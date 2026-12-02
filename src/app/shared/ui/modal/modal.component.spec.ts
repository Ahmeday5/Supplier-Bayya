import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ModalComponent } from './modal.component';

/** A form dialog that WRAPS the modal (the modal is not a root node of the @if view). */
@Component({
  selector: 'app-test-dialog',
  standalone: true,
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-modal title="نموذج"><p class="body-text">محتوى</p></app-modal>`,
})
class TestDialogComponent {}

@Component({
  standalone: true,
  imports: [TestDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <app-test-dialog />
    }
  `,
})
class HostComponent {
  readonly open = signal(true);
}

describe('ModalComponent', () => {
  afterEach(() => document.querySelectorAll('app-modal').forEach((el) => el.remove()));

  it('renders at the end of <body> (portal) so no page styles can clip it', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    const modal = document.body.querySelector(':scope > app-modal');
    expect(modal).not.toBeNull();
    expect(modal?.querySelector('.body-text')?.textContent).toContain('محتوى');
  });

  it('removes itself when a wrapping dialog closes (no orphan modal left behind)', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    expect(document.querySelectorAll('app-modal').length).toBe(1);

    fixture.componentInstance.open.set(false);
    fixture.detectChanges();

    expect(document.querySelectorAll('app-modal').length).toBe(0);
    expect(document.body.classList.contains('modal-open')).toBeFalse();
  });
});
