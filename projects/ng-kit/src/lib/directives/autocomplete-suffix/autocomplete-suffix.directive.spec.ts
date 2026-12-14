import { Component, signal, type WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocomplete, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatFormField, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption } from '@angular/material/core';
import { AutocompleteSuffixDirective } from './autocomplete-suffix.directive';

@Component({
	imports: [
		ReactiveFormsModule,
		MatAutocomplete,
		MatAutocompleteTrigger,
		MatFormField,
		MatInput,
		MatOption,
		MatSuffix,
		AutocompleteSuffixDirective,
	],
	template: `
		<mat-form-field>
			<input
				matInput
				[formControl]="city"
				[readonly]="locked()"
				[matAutocomplete]="auto"
				[autocompleteSuffix]="placement() === 'first' ? actions : placement() === 'second' ? alternate : null" />
			<span matSuffix #actions class="first"></span>
			<span matSuffix #alternate class="second"></span>
			<mat-autocomplete #auto="matAutocomplete"><mat-option value="NY">NY</mat-option></mat-autocomplete>
		</mat-form-field>
	`,
})
class Host {
	readonly city = new FormControl('NY');
	readonly locked = signal(false);
	readonly placement: WritableSignal<'first' | 'second' | 'automatic'> = signal('first');
}

@Component({
	imports: [MatAutocomplete, MatAutocompleteTrigger, MatFormField, MatSuffix, MatInput, AutocompleteSuffixDirective],
	template: `
		<mat-form-field>
			<input matInput [matAutocomplete]="auto" autocompleteSuffix />
			@if (projectSuffix()) {
				<span matSuffix class="projected-suffix"></span>
			}
			<mat-autocomplete #auto="matAutocomplete" />
		</mat-form-field>
	`,
})
class BareHost {
	readonly projectSuffix: WritableSignal<boolean> = signal(false);
}

describe('AutocompleteSuffixDirective', () => {
	let fixture: ComponentFixture<Host>;
	let clear: HTMLButtonElement;
	let toggle: HTMLButtonElement;
	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();
		clear = fixture.nativeElement.querySelector('[matSuffix] button[aria-label="Clear value"]');
		toggle = fixture.nativeElement.querySelector('[matSuffix] button[aria-label="Open options"]');
	});

	it('clears an editable control and marks it touched and dirty', () => {
		clear.click();
		const city: FormControl<string | null> = fixture.componentInstance.city;
		expect(city.value).toBeNull();
		expect(city.touched && city.dirty).toBe(true);
	});

	it('blocks actions when disabled or read-only, including dispatched events', async () => {
		const host: Host = fixture.componentInstance;
		host.city.disable();
		fixture.detectChanges();
		await fixture.whenStable();
		expect(clear.disabled && toggle.disabled).toBe(true);
		clear.dispatchEvent(new MouseEvent('click'));
		expect(host.city.value).toBe('NY');
		host.city.enable();
		host.locked.set(true);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(clear.disabled && toggle.disabled).toBe(true);
		clear.dispatchEvent(new MouseEvent('click'));
		expect(host.city.value).toBe('NY');
		host.locked.set(false);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(clear.disabled || toggle.disabled).toBe(false);
	});

	it('creates a Material icon suffix wrapper for bare usage and removes it on destroy', async (): Promise<void> => {
		const bareFixture: ComponentFixture<BareHost> = TestBed.createComponent(BareHost);
		bareFixture.detectChanges();
		await bareFixture.whenStable();
		const element: HTMLElement = bareFixture.nativeElement;
		const wrapper: HTMLElement | null = element.querySelector('.mat-mdc-form-field-flex > .mat-mdc-form-field-icon-suffix');
		expect(wrapper?.querySelector('button[aria-label="Open options"]')).toBeTruthy();
		expect(wrapper?.querySelector('button[aria-label="Clear value"]')).toBeTruthy();

		bareFixture.destroy();
		expect(wrapper?.parentElement).toBeNull();
	});

	it('reuses the automatic target across renders without repeating DOM lookups', async (): Promise<void> => {
		const bareFixture: ComponentFixture<BareHost> = TestBed.createComponent(BareHost);
		bareFixture.detectChanges();
		await bareFixture.whenStable();
		const element: HTMLElement = bareFixture.nativeElement;
		const input: HTMLInputElement = element.querySelector('input')!;
		const formField: HTMLElement = element.querySelector('mat-form-field')!;
		const flex: HTMLElement = formField.querySelector('.mat-mdc-form-field-flex')!;
		const closest = vi.spyOn(input, 'closest');
		const queryFormField = vi.spyOn(formField, 'querySelector');
		const queryFlex = vi.spyOn(flex, 'querySelector');

		try {
			bareFixture.detectChanges();
			bareFixture.detectChanges();
			await bareFixture.whenStable();
			expect(closest.mock.calls).toHaveLength(0);
			expect(queryFormField.mock.calls).toHaveLength(0);
			expect(queryFlex.mock.calls).toHaveLength(0);
		} finally {
			closest.mockRestore();
			queryFormField.mockRestore();
			queryFlex.mockRestore();
		}
	});

	it('moves the existing buttons when Material adds, removes, and recreates its suffix', async (): Promise<void> => {
		const bareFixture: ComponentFixture<BareHost> = TestBed.createComponent(BareHost);
		bareFixture.detectChanges();
		await bareFixture.whenStable();
		const element: HTMLElement = bareFixture.nativeElement;
		const originalWrapper: HTMLElement | null = element.querySelector('.mat-mdc-form-field-icon-suffix');
		const originalToggle: HTMLButtonElement | null = originalWrapper?.querySelector('button[aria-label="Open options"]') ?? null;
		expect(originalToggle).toBeTruthy();

		bareFixture.componentInstance.projectSuffix.set(true);
		bareFixture.detectChanges();
		await bareFixture.whenStable();
		const materialWrapper: HTMLElement | null | undefined = element.querySelector('.projected-suffix')?.parentElement;
		expect(materialWrapper?.querySelector('button[aria-label="Open options"]')).toBe(originalToggle);
		expect(originalWrapper?.parentElement).toBeNull();

		bareFixture.componentInstance.projectSuffix.set(false);
		bareFixture.detectChanges();
		await bareFixture.whenStable();
		const replacement: HTMLElement | null = element.querySelector('.mat-mdc-form-field-icon-suffix');
		expect(replacement).not.toBe(materialWrapper);
		expect(replacement?.querySelector('button[aria-label="Open options"]')).toBe(originalToggle);

		bareFixture.componentInstance.projectSuffix.set(true);
		bareFixture.detectChanges();
		await bareFixture.whenStable();
		const recreated: HTMLElement | null | undefined = element.querySelector('.projected-suffix')?.parentElement;
		expect(recreated).not.toBe(materialWrapper);
		expect(recreated?.querySelector('button[aria-label="Open options"]')).toBe(originalToggle);
		expect(element.querySelectorAll('.mat-mdc-form-field-icon-suffix')).toHaveLength(1);
	});

	it('moves existing buttons between explicit targets and the existing Material suffix', async (): Promise<void> => {
		const element: HTMLElement = fixture.nativeElement;
		const originalWrapper: HTMLElement | null = element.querySelector('.mat-mdc-form-field-icon-suffix');
		const placement: Host['placement'] = fixture.componentInstance.placement;
		placement.set('second');
		fixture.detectChanges();
		await fixture.whenStable();
		expect(element.querySelector('.second button[aria-label="Open options"]')).toBe(toggle);
		expect(element.querySelector('.first button')).toBeNull();

		placement.set('automatic');
		fixture.detectChanges();
		await fixture.whenStable();
		expect(toggle.closest('.mat-mdc-form-field-icon-suffix')).toBe(originalWrapper);
		expect(element.querySelector('.second button')).toBeNull();
		expect(element.querySelectorAll('.mat-mdc-form-field-icon-suffix')).toHaveLength(1);

		placement.set('first');
		fixture.detectChanges();
		await fixture.whenStable();
		expect(element.querySelector('.first button[aria-label="Open options"]')).toBe(toggle);
	});
});
