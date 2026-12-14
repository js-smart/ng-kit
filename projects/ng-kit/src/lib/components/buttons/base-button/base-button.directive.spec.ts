/// <reference types="vitest/globals" />
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatButton, MatIconButton } from '@angular/material/button';
import { BsLinkButtonDirective } from '../bs-link-button/bs-link-button.directive';
import { EditBsButtonDirective } from '../edit-bs-button/edit-bs-button.directive';
import { EditSvgIconButtonDirective } from '../edit-svg-icon-button/edit-svg-icon-button.directive';
import { PrimaryButtonDirective } from '../primary-button/primary-button.directive';
import { SuccessButtonDirective } from '../success-button/success-button.directive';

@Component({
	imports: [
		MatButton,
		MatIconButton,
		PrimaryButtonDirective,
		EditBsButtonDirective,
		EditSvgIconButtonDirective,
		SuccessButtonDirective,
		BsLinkButtonDirective,
	],
	template: `
		<button primaryButton mat-raised-button [label]="label()" [loading]="loading()">
			<strong>{{ text() }}</strong>
			@if (showDetails()) {
				<small>details</small>
			}
		</button>
		<button primaryButton></button>
		<button primaryButton>
			@if (showDetails()) {
				<strong>Plain button</strong>
			}
		</button>
		<button editBsButton mat-button>
			<strong>{{ text() }}</strong>
		</button>
		<button editSvgIconButton mat-raised-button>
			<strong>{{ text() }}</strong>
		</button>
		<button editSvgIconButton></button>
		<button matIconButton successButton [loading]="loading()" [showProgress]="showDetails()">
			<span>Original icon</span>
			<span progressIndicator>Material progress</span>
		</button>
		<button successButton [loading]="loading()">
			<span class="mat-mdc-button-persistent-ripple"></span>
			<span>Projected label</span>
			<span class="mat-focus-indicator"></span>
			<span class="mat-mdc-button-touch-target"></span>
		</button>
		<a bsLinkButton mat-button href="/">Link</a>
	`,
})
class ButtonHost {
	readonly label = signal('');
	readonly loading = signal(false);
	readonly text = signal('Save');
	readonly showDetails = signal(false);
}

describe('Button directives', () => {
	let fixture: ComponentFixture<ButtonHost>;
	let buttons: NodeListOf<HTMLButtonElement>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ButtonHost);
		fixture.detectChanges();
		await fixture.whenStable();
		buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
	});

	it('keeps Material internals and restores live projected content when a label override is cleared', () => {
		const button: HTMLButtonElement = buttons[0];
		const materialLabel: Element | null = button.querySelector('.mdc-button__label');
		const projectedLabel: HTMLElement = button.querySelector('strong')!;
		const icon: Element | null = button.querySelector('mat-icon');
		expect(icon?.getAttribute('aria-hidden')).toBe('true');
		expect(materialLabel?.contains(projectedLabel)).toBe(true);

		fixture.componentInstance.label.set('Override');
		fixture.detectChanges();
		expect(button.innerText).toContain('Override');
		expect(button.innerText).not.toContain('Save');

		fixture.componentInstance.text.set('Save changes');
		fixture.componentInstance.showDetails.set(true);
		fixture.componentInstance.label.set('');
		fixture.detectChanges();
		expect(button.querySelector('.mdc-button__label')).toBe(materialLabel);
		expect(button.querySelector('strong')).toBe(projectedLabel);
		expect(button.querySelector('small')?.textContent).toBe('details');
		expect(button.innerText).toContain('Save changes');
		expect(button.innerText).not.toContain('Override');
	});

	it('keeps Material focus and touch support through loading transitions', () => {
		const button: HTMLButtonElement = buttons[0];
		const focusIndicator: Element | null = button.querySelector('.mat-focus-indicator');
		const touchTarget: Element | null = button.querySelector('.mat-mdc-button-touch-target');
		expect(focusIndicator).not.toBeNull();
		expect(touchTarget).not.toBeNull();

		fixture.componentInstance.loading.set(true);
		fixture.detectChanges();
		expect(button.disabled).toBe(true);
		expect(button.getAttribute('aria-busy')).toBe('true');
		expect(button.innerText).toBe('Saving...');
		expect(button.querySelector('.spinner-border')?.getAttribute('aria-hidden')).toBe('true');

		fixture.componentInstance.loading.set(false);
		fixture.detectChanges();
		expect(button.disabled).toBe(false);
		expect(button.hasAttribute('aria-busy')).toBe(false);
		expect(button.innerText).toContain('Save');
		expect(button.querySelector('.mat-focus-indicator')).toBe(focusIndicator);
		expect(button.querySelector('.mat-mdc-button-touch-target')).toBe(touchTarget);
	});

	it('supplies the default plain label and supports control flow in native buttons', () => {
		expect(buttons[1].innerText).toContain('Button');

		fixture.componentInstance.showDetails.set(true);
		fixture.detectChanges();
		expect(buttons[2].innerText).toContain('Plain button');
	});

	it('keeps projected labels and Material internals when adding SVG edit icons', () => {
		fixture.componentInstance.text.set('Edit details');
		fixture.detectChanges();

		for (const button of [buttons[3], buttons[4]]) {
			expect(button.querySelector('edit-solid-svg svg')).not.toBeNull();
			expect(button.querySelector('.mdc-button__label strong')?.textContent).toBe('Edit details');
			expect(button.querySelector('.mat-focus-indicator')).not.toBeNull();
		}
		expect(buttons[5].innerText.trim()).toBe('Edit');
	});

	it('leaves icon button internals and the native Material progress block under the host', () => {
		const button: HTMLButtonElement = buttons[6];
		const ripple: Element | null = button.querySelector(':scope > .mat-mdc-button-persistent-ripple');
		const focus: Element | null = button.querySelector(':scope > .mat-focus-indicator');
		const touch: Element | null = button.querySelector(':scope > .mat-mdc-button-touch-target');
		expect(ripple).not.toBeNull();
		expect(focus).not.toBeNull();
		expect(touch).not.toBeNull();
		expect(button.innerText).toContain('Update');
		expect(button.innerText).not.toContain('Original icon');

		fixture.componentInstance.loading.set(true);
		fixture.componentInstance.showDetails.set(true);
		fixture.detectChanges();

		expect(button.querySelector(':scope > .mat-mdc-button-persistent-ripple')).toBe(ripple);
		expect(button.querySelector(':scope > .mat-focus-indicator')).toBe(focus);
		expect(button.querySelector(':scope > .mat-mdc-button-touch-target')).toBe(touch);
		expect(button.querySelector(':scope > .mat-mdc-button-progress-indicator-container')).not.toBeNull();
	});

	it('adds a decorative link icon while preserving its Material label', () => {
		const host: HTMLElement = fixture.nativeElement;
		expect(host.querySelector('a > .mdc-button__label')?.textContent).toBe('Link');
		expect(host.querySelector('a > .material-icons[aria-hidden="true"]')?.textContent).toBe('search');
	});

	it('includes the last projected node when the icon button has no progress block', () => {
		const button: HTMLButtonElement = buttons[7];
		expect(button.innerText).toContain('Update');
		expect(button.innerText).not.toContain('Projected label');

		fixture.componentInstance.loading.set(true);
		fixture.detectChanges();
		expect(button.innerText).toBe('Updating...');
	});
});
