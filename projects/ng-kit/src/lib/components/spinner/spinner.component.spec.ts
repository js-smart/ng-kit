/// <reference types="vitest/globals" />
import { TestBed } from '@angular/core/testing';
import { SpinnerComponent } from './spinner.component';

describe('SpinnerComponent', () => {
	it('renders an accessible Bootstrap status message and updates its label', () => {
		const fixture = TestBed.createComponent(SpinnerComponent);
		fixture.detectChanges();
		const status: Element | null = (fixture.nativeElement as HTMLElement).querySelector('[role="status"]');
		expect(status?.textContent?.trim()).toBe('Loading…');

		fixture.componentRef.setInput('label', 'Loading results');
		fixture.detectChanges();
		expect(status?.textContent?.trim()).toBe('Loading results');
	});

	it('labels the Material progress bar when switching spinner styles', () => {
		const fixture = TestBed.createComponent(SpinnerComponent);
		fixture.componentRef.setInput('bootstrapSpinner', false);
		fixture.componentRef.setInput('label', 'Loading results');
		fixture.detectChanges();
		const host: HTMLElement = fixture.nativeElement;

		expect(host.querySelector('[role="progressbar"]')?.getAttribute('aria-label')).toBe('Loading results');
		expect(host.querySelector('[role="status"]')).toBeNull();
	});
});
