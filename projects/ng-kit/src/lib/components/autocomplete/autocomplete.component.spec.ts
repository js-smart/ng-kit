import { Component, type DebugElement, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { MatFormField } from '@angular/material/form-field';
import { CdkConnectedOverlay } from '@angular/cdk/overlay';
import { vi } from 'vitest';

import { AutocompleteComponent } from './autocomplete.component';
import { createFilterOptions } from './create-filter-options';
import { NgPopupIconDef, NgClearIconDef, NgPaperDef, NgValueDef } from './autocomplete-templates';
import type { NgAutocompleteSlotProps } from './autocomplete.types';

@Component({
	imports: [AutocompleteComponent],
	template: ` <autocomplete [options]="options" [(value)]="value" [(inputValue)]="inputValue" [getOptionLabel]="labelOf" label="Movie" /> `,
})
class HostComponent {
	options = ['The Godfather', 'Pulp Fiction', 'Inception', 'Interstellar'];
	value: string | null = null;
	inputValue = '';
	labelOf = (o: string): string => o;
}

describe('createFilterOptions', () => {
	it('matches case-insensitively by default', () => {
		const filter = createFilterOptions<string>();
		const result = filter(['Alpha', 'beta', 'Alpine'], {
			inputValue: 'al',
			getOptionLabel: (o) => o,
		});
		expect(result).toEqual(['Alpha', 'Alpine']);
	});

	it('supports matchFrom start', () => {
		const filter = createFilterOptions<string>({ matchFrom: 'start' });
		const result = filter(['cat', 'scatter', 'catalog'], {
			inputValue: 'cat',
			getOptionLabel: (o) => o,
		});
		expect(result).toEqual(['cat', 'catalog']);
	});
});

describe('AutocompleteComponent', () => {
	let fixture: ComponentFixture<HostComponent>;
	let host: HostComponent;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [HostComponent],
		}).compileComponents();

		fixture = TestBed.createComponent(HostComponent);
		host = fixture.componentInstance;
		// ng-kit runs specs under zone.js (not zoneless), so fixtures do not
		// auto-detect — drive the initial render explicitly.
		fixture.detectChanges();
		await fixture.whenStable();
	});

	function inputEl(): HTMLInputElement {
		return fixture.debugElement.query(By.css('input.ng-input')).nativeElement;
	}

	function optionEls(): HTMLElement[] {
		return fixture.debugElement.queryAll(By.css('[role="option"]')).map((d) => d.nativeElement as HTMLElement);
	}

	it('should create with options', () => {
		expect(fixture.debugElement.query(By.css('autocomplete'))).toBeTruthy();
		expect(inputEl()).toBeTruthy();
	});

	it('filters options on input', async () => {
		const input = inputEl();
		input.dispatchEvent(new Event('focus'));
		input.value = 'pulp';
		input.dispatchEvent(new Event('input'));
		fixture.detectChanges();
		await fixture.whenStable();

		const labels = optionEls().map((el) => el.textContent?.trim());
		expect(labels).toEqual(['Pulp Fiction']);
	});

	it('selects an option and updates value', async () => {
		const input = inputEl();
		input.dispatchEvent(new Event('focus'));
		input.value = 'incep';
		input.dispatchEvent(new Event('input'));
		fixture.detectChanges();
		await fixture.whenStable();

		optionEls()[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
		fixture.detectChanges();
		await fixture.whenStable();

		expect(host.value).toBe('Inception');
		expect(host.inputValue).toBe('Inception');
	});

	it('highlights with keyboard and selects on Enter', async () => {
		const input = inputEl();
		input.dispatchEvent(new Event('focus'));
		input.value = 'i';
		input.dispatchEvent(new Event('input'));
		fixture.detectChanges();
		await fixture.whenStable();

		input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
		fixture.detectChanges();
		input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		fixture.detectChanges();
		await fixture.whenStable();

		expect(host.value).toBeTruthy();
		expect(['Pulp Fiction', 'Inception', 'Interstellar']).toContain(host.value as string);
	});
});

describe('AutocompleteComponent — multiple (chip field layout)', () => {
	@Component({
		imports: [AutocompleteComponent],
		template: ` <autocomplete [options]="options" [(value)]="value" [multiple]="true" label="Movies" placeholder="Add a film" /> `,
	})
	class MultipleHost {
		options = ['The Godfather', 'Pulp Fiction', 'Inception'];
		value = signal<string[]>(['Inception']);
	}

	let fixture: ComponentFixture<MultipleHost>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({ imports: [MultipleHost] }).compileComponents();
		fixture = TestBed.createComponent(MultipleHost);
		fixture.detectChanges();
		await fixture.whenStable();
	});

	// As a sibling of the grid the input is a block, so the caret drops a line.
	it('renders the input inside the chip grid, not as a sibling', () => {
		const input = fixture.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		expect(input.closest('mat-chip-grid')).toBeTruthy();
	});

	// MatChipInput host-binds attr.placeholder, overwriting any [attr.placeholder].
	it('applies the placeholder to the chip input', () => {
		const input = fixture.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		expect(input.getAttribute('placeholder')).toBe('Add a film');
	});

	// The chip input may only share the chip row when the whole placeholder fits,
	// so a tight remainder wraps it to its own line instead of clipping the text.
	it('sizes the chip input wrap threshold to the placeholder', () => {
		const input = fixture.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		expect(input.style.getPropertyValue('--ng-chip-input-min')).toBe(`${'Add a film'.length + 1}ch`);
	});

	it('anchors the panel to Material’s form-field origin', async (): Promise<void> => {
		const input = fixture.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		input.dispatchEvent(new Event('focus'));
		input.value = 'the';
		input.dispatchEvent(new Event('input'));
		fixture.detectChanges();
		await fixture.whenStable();

		const node = fixture.debugElement.queryAllNodes(By.directive(CdkConnectedOverlay))[0];
		const overlay = node.injector.get(CdkConnectedOverlay);
		const formField = fixture.debugElement.query(By.directive(MatFormField)).componentInstance as MatFormField;

		expect(overlay.origin).toBe(formField.getConnectedOverlayOrigin());
	});

	// Chips resize the field under the open panel, which positions only on open.
	// The env has no ResizeObserver, so stub it and drive the callback directly.
	it('repositions the open panel while the field is being observed', async () => {
		const observed: Element[] = [];
		let fire: (() => void) | undefined;
		class ResizeObserverStub {
			constructor(callback: () => void) {
				fire = callback;
			}
			observe(target: Element): void {
				observed.push(target);
			}
			disconnect(): void {}
			unobserve(): void {}
		}
		const globals = globalThis as { ResizeObserver?: unknown };
		const original = globals.ResizeObserver;
		globals.ResizeObserver = ResizeObserverStub;

		try {
			const input = fixture.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
			input.dispatchEvent(new Event('focus'));
			input.value = 'the';
			input.dispatchEvent(new Event('input'));
			fixture.detectChanges();
			await fixture.whenStable();

			// On an <ng-template>, so it is a debug node rather than an element.
			const node = fixture.debugElement.queryAllNodes(By.directive(CdkConnectedOverlay))[0];
			expect(node).toBeTruthy();

			const dir = node.injector.get(CdkConnectedOverlay);
			expect(observed.map((el) => el.classList.contains('ng-field'))).toContain(true);

			const updatePosition = vi.spyOn(dir.overlayRef, 'updatePosition');
			fire?.();
			expect(updatePosition).toHaveBeenCalled();
		} finally {
			globals.ResizeObserver = original;
		}
	});
});

describe('AutocompleteComponent — controlled open', () => {
	// Signals-first host: this is how an Angular v22 consumer binds a two-way
	// model. A plain (non-signal) field does not drive change detection in
	// zoneless mode, so a signal is the correct control surface.
	@Component({
		imports: [AutocompleteComponent],
		template: `<autocomplete [options]="options" [(open)]="open" [getOptionLabel]="id" />`,
	})
	class OpenHost {
		options = ['Alpha', 'Beta'];
		readonly open = signal(false);
		id = (o: string): string => o;
	}

	it('opens the listbox when open is set to true from the host', async () => {
		const fixture = TestBed.createComponent(OpenHost);
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.componentInstance.open.set(true);
		fixture.detectChanges();
		await fixture.whenStable();
		expect(fixture.debugElement.query(By.css('[role="listbox"]'))).toBeTruthy();
	});

	it('reflects internal open back to the host model', async () => {
		const fixture = TestBed.createComponent(OpenHost);
		fixture.detectChanges();
		await fixture.whenStable();
		const input = fixture.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		input.dispatchEvent(new Event('focus'));
		input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
		fixture.detectChanges();
		await fixture.whenStable();
		expect(fixture.componentInstance.open()).toBe(true);
	});
});

describe('AutocompleteComponent — selectOnFocus default (B1)', () => {
	// NOTE: also binds [(value)] so the pre-existing "keep input text in sync
	// with the selected value" effect (Tasks 1-7) doesn't reset inputValue to
	// '' on init when no option is selected — that reset is unrelated to the
	// selectOnFocus behaviour under test here.
	@Component({
		imports: [AutocompleteComponent],
		template: `<autocomplete
			[options]="options"
			[(value)]="value"
			[(inputValue)]="inputValue"
			[getOptionLabel]="id"
			[freeSolo]="freeSolo" />`,
	})
	class Host {
		options = ['Alpha'];
		value = 'Alpha';
		inputValue = 'Alpha';
		freeSolo = false;
		id = (o: string): string => o;
	}

	it('selects input text on focus when not freeSolo (default)', async () => {
		const fixture = TestBed.createComponent(Host);
		fixture.detectChanges();
		await fixture.whenStable();
		const input = fixture.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		input.dispatchEvent(new Event('focus'));
		fixture.detectChanges();
		await fixture.whenStable();
		expect(input.selectionStart).toBe(0);
		expect(input.selectionEnd).toBe('Alpha'.length);
	});

	it('does NOT auto-select on focus when freeSolo (default)', async () => {
		const fixture = TestBed.createComponent(Host);
		fixture.componentInstance.freeSolo = true;
		fixture.detectChanges();
		await fixture.whenStable();
		const input = fixture.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		input.setSelectionRange(5, 5);
		input.dispatchEvent(new Event('focus'));
		fixture.detectChanges();
		await fixture.whenStable();
		expect(input.selectionStart).toBe(input.selectionEnd);
	});
});

describe('AutocompleteComponent — forcePopupIcon (B3)', () => {
	@Component({
		imports: [AutocompleteComponent],
		template: `<autocomplete [options]="o" [getOptionLabel]="id" [freeSolo]="freeSolo" [forcePopupIcon]="force" />`,
	})
	class Host {
		o = ['A'];
		id = (x: string): string => x;
		freeSolo = false;
		force: boolean | 'auto' = 'auto';
	}

	function toggle(f: ComponentFixture<Host>): DebugElement | null {
		return f.debugElement.query(By.css('.ng-toggle'));
	}

	it('shows the popup icon by default (not freeSolo)', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		expect(toggle(f)).toBeTruthy();
	});
	it('hides it in freeSolo with forcePopupIcon=auto', async () => {
		const f = TestBed.createComponent(Host);
		f.componentInstance.freeSolo = true;
		await f.whenStable();
		f.detectChanges();
		expect(toggle(f)).toBeNull();
	});
	it('forces it in freeSolo with forcePopupIcon=true', async () => {
		const f = TestBed.createComponent(Host);
		f.componentInstance.freeSolo = true;
		f.componentInstance.force = true;
		await f.whenStable();
		f.detectChanges();
		expect(toggle(f)).toBeTruthy();
	});
	it('hides it with forcePopupIcon=false', async () => {
		const f = TestBed.createComponent(Host);
		f.componentInstance.force = false;
		await f.whenStable();
		f.detectChanges();
		expect(toggle(f)).toBeNull();
	});
});

describe('AutocompleteComponent — getLimitTagsText', () => {
	@Component({
		imports: [AutocompleteComponent],
		template: `<autocomplete
			[options]="o"
			[(value)]="v"
			[getOptionLabel]="id"
			[multiple]="true"
			[limitTags]="1"
			[getLimitTagsText]="fmt" />`,
	})
	class Host {
		o = ['A', 'B', 'C'];
		v = ['A', 'B', 'C'];
		id = (x: string): string => x;
		fmt = (n: number): string => `and ${n} more`;
	}

	it('uses the custom overflow text', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		expect(f.debugElement.query(By.css('.ng-more')).nativeElement.textContent.trim()).toBe('and 2 more');
	});
});

describe('AutocompleteComponent — fullWidth & appearance', () => {
	@Component({
		imports: [AutocompleteComponent],
		template: `<autocomplete [options]="o" [getOptionLabel]="id" [fullWidth]="true" appearance="outline" />`,
	})
	class Host {
		o = ['A'];
		id = (x: string): string => x;
	}
	it('reflects fullWidth on the host and appearance on the mat-form-field', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		const hostEl = f.debugElement.query(By.css('autocomplete')).nativeElement as HTMLElement;
		expect(hostEl.classList.contains('ng-fullwidth')).toBe(true);
		// `appearance` is now owned by mat-form-field, which reflects it as a class.
		const field = f.debugElement.query(By.css('mat-form-field')).nativeElement as HTMLElement;
		expect(field.classList.contains('mat-form-field-appearance-outline')).toBe(true);
	});
});

describe('AutocompleteComponent — id override', () => {
	@Component({
		imports: [AutocompleteComponent],
		template: `<autocomplete id="films" [options]="o" [getOptionLabel]="id2" label="Film" />`,
	})
	class Host {
		o = ['A'];
		id2 = (x: string): string => x;
	}
	it('derives element ids from the provided id', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		expect(input.id).toBe('films');
		// The label is now a mat-form-field <mat-label>; its text is preserved.
		const label = f.debugElement.query(By.css('mat-label')).nativeElement as HTMLElement;
		expect(label.textContent?.trim()).toBe('Film');
	});
});

describe('AutocompleteComponent — icon slots', () => {
	@Component({
		imports: [AutocompleteComponent, NgPopupIconDef, NgClearIconDef],
		template: ` <autocomplete [options]="o" [(value)]="v" [getOptionLabel]="id">
			<span *ngPopupIcon class="my-caret">CARET</span>
			<span *ngClearIcon class="my-clear">CLR</span>
		</autocomplete>`,
	})
	class Host {
		o = ['A', 'B'];
		v: string | null = 'A';
		id = (x: string): string => x;
	}

	it('renders custom popup and clear icons', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		expect(f.debugElement.query(By.css('.my-caret'))).toBeTruthy();
		expect(f.debugElement.query(By.css('.my-clear'))).toBeTruthy();
	});
});

describe('AutocompleteComponent — paper slot', () => {
	@Component({
		imports: [AutocompleteComponent, NgPaperDef, NgTemplateOutlet],
		template: ` <autocomplete [options]="o" [(open)]="open" [getOptionLabel]="id">
			<div *ngPaper="let body" class="my-paper">
				<ng-container [ngTemplateOutlet]="body" />
			</div>
		</autocomplete>`,
	})
	class Host {
		o = ['A', 'B'];
		readonly open = signal(true);
		id = (x: string): string => x;
	}

	it('renders the projected paper wrapping the listbox body, replacing the default .ng-popup', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		expect(f.debugElement.query(By.css('.my-paper'))).toBeTruthy();
		expect(f.debugElement.query(By.css('.ng-popup'))).toBeNull();
		expect(f.debugElement.queryAll(By.css('[role="option"]')).length).toBe(2);
	});
});

describe('AutocompleteComponent — slotProps', () => {
	@Component({
		imports: [AutocompleteComponent],
		template: `<autocomplete ariaLabel="Base label" [options]="o" [getOptionLabel]="id" [slotProps]="sp()" />`,
	})
	class Host {
		o = ['A'];
		id = (x: string): string => x;
		sp = signal<NgAutocompleteSlotProps>({
			input: { class: 'ng-input custom-input', 'aria-label': 'Slot label', 'data-testid': 'ac-input' },
		});
	}
	it('applies slotProps.input class and attributes', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		expect(input.classList.contains('custom-input')).toBe(true);
		expect(input.getAttribute('aria-label')).toBe('Slot label');
		expect(input.getAttribute('data-testid')).toBe('ac-input');
	});

	it('replaces changed classes and removes dropped attributes', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;

		f.componentInstance.sp.set({ input: { class: 'replacement-input' } });
		f.detectChanges();
		await f.whenStable();

		expect(input.classList.contains('custom-input')).toBe(false);
		expect(input.classList.contains('ng-input')).toBe(true);
		expect(input.classList.contains('replacement-input')).toBe(true);
		expect(input.getAttribute('data-testid')).toBeNull();
		expect(input.getAttribute('aria-label')).toBe('Base label');
	});
});

describe('AutocompleteComponent — window blur reopen guard (B10)', () => {
	@Component({
		imports: [AutocompleteComponent],
		template: `<autocomplete [options]="o" [getOptionLabel]="id" [openOnFocus]="true" />`,
	})
	class Host {
		o = ['A', 'B'];
		id = (x: string): string => x;
	}

	it('does not reopen on the focus that follows a real window blur event', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;

		window.dispatchEvent(new Event('blur'));
		input.focus();
		f.detectChanges();
		await f.whenStable();
		expect(f.debugElement.query(By.css('[role="listbox"]'))).toBeNull();

		// A normal focus afterwards (no intervening window blur) opens as usual.
		input.blur();
		f.detectChanges();
		await f.whenStable();
		input.focus();
		f.detectChanges();
		await f.whenStable();
		expect(f.debugElement.query(By.css('[role="listbox"]'))).toBeTruthy();
	});

	it('removes the window blur listener on destroy', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		const removeSpy = vi.spyOn(window, 'removeEventListener');
		f.destroy();
		expect(removeSpy).toHaveBeenCalledWith('blur', expect.any(Function));
		removeSpy.mockRestore();
	});
});

describe('AutocompleteComponent — blurOnSelect wiring (B9)', () => {
	@Component({
		imports: [AutocompleteComponent],
		template: `<autocomplete [options]="o" [(value)]="v" [getOptionLabel]="id" [blurOnSelect]="true" />`,
	})
	class Host {
		o = ['A', 'B'];
		v: string | null = null;
		id = (x: string): string => x;
	}

	it('blurs the input after a click-select when blurOnSelect is true', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		input.focus();
		input.value = 'A';
		input.dispatchEvent(new Event('input'));
		f.detectChanges();
		await f.whenStable();
		expect(document.activeElement).toBe(input);

		f.debugElement.queryAll(By.css('[role="option"]'))[0].nativeElement.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		f.detectChanges();
		await f.whenStable();

		expect(f.componentInstance.v).toBe('A');
		expect(document.activeElement).not.toBe(input);
	});
});

describe('AutocompleteComponent — single-select chip (B6)', () => {
	@Component({
		imports: [AutocompleteComponent, NgValueDef],
		template: ` <autocomplete [options]="o" [(value)]="v" [freeSolo]="freeSolo()" [(inputValue)]="query" [getOptionLabel]="id">
			<button type="button" *ngValue="let item; label as label; remove as remove" class="single-chip" (click)="remove()">
				{{ label }}
			</button>
		</autocomplete>`,
	})
	class Host {
		o: string[] = ['A', 'B'];
		readonly freeSolo = signal<boolean>(false);
		readonly query = signal<string>('');
		readonly v = signal<string | null>('A');
		id = (x: string): string => x;
	}

	it('clears free text when the parent sets a single chip after blur', async () => {
		const fixture: ComponentFixture<Host> = TestBed.createComponent(Host);
		const host: Host = fixture.componentInstance;
		host.v.set(null);
		host.freeSolo.set(true);
		fixture.detectChanges();
		const input: HTMLInputElement = fixture.debugElement.query(By.css('input.ng-input')).nativeElement;
		input.focus();
		input.value = 'ab';
		input.dispatchEvent(new Event('input'));
		input.blur();
		fixture.detectChanges();
		expect(host.query()).toBe('ab');

		host.v.set('B');
		fixture.detectChanges();
		await fixture.whenStable();
		expect(fixture.debugElement.query(By.css('.single-chip')).nativeElement.textContent.trim()).toBe('B');
		expect(fixture.debugElement.query(By.css('input.ng-input')).nativeElement.value).toBe('');
		expect(host.query()).toBe('');
	});

	it('renders a chip for the single value', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		expect(f.debugElement.query(By.css('.single-chip')).nativeElement.textContent.trim()).toBe('A');
	});

	it('returns to a text field with a null model after projected chip removal', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		f.debugElement.query(By.css('.single-chip')).nativeElement.click();
		f.detectChanges();
		await f.whenStable();
		expect(f.componentInstance.v()).toBeNull();
		expect(f.debugElement.query(By.css('input[matInput]')).nativeElement.value).toBe('');
	});

	it('Backspace on empty input clears the single value', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		// Chip mode: the text mirror stays empty (the chip itself shows the label) —
		// asserting this first stops the test from passing for the wrong reason,
		// since dispatching an 'input' event with '' already clears the value via
		// the pre-existing (non-chip) empty-input-clears logic.
		expect(input.value).toBe('');
		input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
		f.detectChanges();
		await f.whenStable();
		expect(f.componentInstance.v()).toBeNull();
	});
});

describe('AutocompleteComponent — openOnFocus default', () => {
	@Component({
		imports: [AutocompleteComponent],
		selector: 'test-open-on-focus-host',
		template: `<autocomplete [options]="o" [getOptionLabel]="id" />`,
	})
	class Host {
		o = ['A', 'B'];
		id = (x: string): string => x;
	}

	it('leaves the popup closed on plain focus and opens it with ArrowDown', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;

		input.dispatchEvent(new Event('focus'));
		f.detectChanges();
		await f.whenStable();
		expect(f.debugElement.query(By.css('[role="listbox"]'))).toBeNull();

		input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
		f.detectChanges();
		await f.whenStable();
		expect(f.debugElement.query(By.css('[role="listbox"]'))).toBeTruthy();
	});
});

describe('AutocompleteComponent — duplicate labels', () => {
	@Component({
		imports: [AutocompleteComponent],
		selector: 'test-duplicate-labels-host',
		template: `<autocomplete [options]="o" [getOptionLabel]="label" />`,
	})
	class Host {
		o = [
			{ id: 1, label: 'Alpha' },
			{ id: 2, label: 'Alpha' },
			{ id: 3, label: 'Beta' },
		];
		label = (option: { id: number; label: string }): string => option.label;
	}

	it('renders without an NG0955 duplicate-track warning', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		try {
			const f = TestBed.createComponent(Host);
			await f.whenStable();
			f.detectChanges();
			const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
			input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
			f.detectChanges();
			await f.whenStable();

			expect(f.debugElement.queryAll(By.css('[role="option"]')).length).toBe(3);
			expect(warn.mock.calls.flat().join(' ')).not.toContain('NG0955');
		} finally {
			warn.mockRestore();
		}
	});
});

describe('AutocompleteComponent — virtual listbox dimensions', () => {
	@Component({
		imports: [AutocompleteComponent],
		selector: 'test-virtual-dimensions-host',
		template: `<autocomplete [options]="o" [getOptionLabel]="id" [virtualize]="true" [maxVisibleItems]="2" />`,
	})
	class Host {
		o = ['A', 'B', 'C', 'D', 'E'];
		id = (x: string): string => x;
	}

	it('scrolls to a highlighted row inside the CDK buffer but below the visible area', async () => {
		const f = TestBed.createComponent(Host);
		f.detectChanges();
		const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		for (let i = 0; i < 4; i++) {
			input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
			f.detectChanges();
			await f.whenStable();
		}
		const viewport = f.debugElement.query(By.css('.cdk-virtual-scroll-viewport')).nativeElement as HTMLElement;
		expect(viewport.scrollTop).toBeGreaterThanOrEqual(48);
	});

	it('uses the item size for the viewport and rendered rows', async () => {
		const f = TestBed.createComponent(Host);
		await f.whenStable();
		f.detectChanges();
		const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
		f.detectChanges();
		await f.whenStable();

		const viewport = f.debugElement.query(By.css('.cdk-virtual-scroll-viewport')).nativeElement as HTMLElement;
		expect(viewport.style.height).toBe('96px');
		expect(viewport.style.maxHeight).toBe('96px');
		expect(viewport.style.getPropertyValue('--ng-row')).toBe('48px');
	});
});

describe('AutocompleteComponent — helperText & error state', () => {
	@Component({
		imports: [AutocompleteComponent],
		selector: 'test-helper-text-host',
		template: `<autocomplete
			[options]="o"
			[getOptionLabel]="id"
			[multiple]="multiple()"
			[invalid]="invalid()"
			[required]="true"
			[helperText]="helperText()"
			label="Movie" />`,
	})
	class Host {
		o = ['A', 'B'];
		id = (x: string): string => x;
		multiple = signal(false);
		invalid = signal(false);
		helperText = signal<string | null>('Pick a film');
	}

	async function render(f: ComponentFixture<Host>): Promise<void> {
		f.detectChanges();
		await f.whenStable();
		f.detectChanges();
	}

	function formField(f: ComponentFixture<Host>): HTMLElement {
		return f.debugElement.query(By.css('mat-form-field')).nativeElement as HTMLElement;
	}

	it('renders helperText as a mat-hint while valid', async () => {
		const f = TestBed.createComponent(Host);
		await render(f);

		expect(f.debugElement.query(By.css('.mat-mdc-form-field-hint-wrapper > mat-hint')).nativeElement.textContent.trim()).toBe(
			'Pick a film',
		);
		expect(f.debugElement.query(By.css('.mat-mdc-form-field-infix mat-hint'))).toBeNull();
		expect(f.debugElement.query(By.css('mat-error'))).toBeNull();
		expect(formField(f).classList).not.toContain('mat-form-field-invalid');
	});

	it('renders helperText as a linked mat-error and marks the field invalid while invalid', async () => {
		const f = TestBed.createComponent(Host);
		await render(f);
		f.componentInstance.invalid.set(true);
		f.componentInstance.helperText.set('Movie is required');
		await render(f);

		const error = f.debugElement.query(By.css('.mat-mdc-form-field-error-wrapper > mat-error')).nativeElement as HTMLElement;
		expect(error.textContent.trim()).toBe('Movie is required');
		expect(f.debugElement.query(By.css('.mat-mdc-form-field-infix mat-error'))).toBeNull();
		expect(f.debugElement.query(By.css('mat-hint'))).toBeNull();
		expect(formField(f).classList).toContain('mat-form-field-invalid');
		const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		expect(input.getAttribute('aria-describedby')).toContain(error.id);

		f.componentInstance.invalid.set(false);
		await render(f);
		expect(formField(f).classList).not.toContain('mat-form-field-invalid');
		expect(f.debugElement.query(By.css('mat-error'))).toBeNull();
	});

	it('renders no subscript text without helperText, even while invalid', async () => {
		const f = TestBed.createComponent(Host);
		f.componentInstance.helperText.set(null);
		f.componentInstance.invalid.set(true);
		await render(f);

		expect(f.debugElement.query(By.css('mat-error'))).toBeNull();
		expect(f.debugElement.query(By.css('mat-hint'))).toBeNull();
		expect(formField(f).classList).toContain('mat-form-field-invalid');
	});

	it('shows the required marker on a single-select field', async () => {
		const f = TestBed.createComponent(Host);
		await render(f);

		expect(f.debugElement.query(By.css('.mat-mdc-form-field-required-marker'))).toBeTruthy();
		const input = f.debugElement.query(By.css('input.ng-input')).nativeElement as HTMLInputElement;
		expect(input.getAttribute('aria-required')).toBe('true');
	});

	it('applies the error state to the chip grid in multiple mode', async () => {
		const f = TestBed.createComponent(Host);
		f.componentInstance.multiple.set(true);
		await render(f);
		f.componentInstance.invalid.set(true);
		f.componentInstance.helperText.set('Pick at least one film');
		await render(f);

		expect(formField(f).classList).toContain('mat-form-field-invalid');
		expect(f.debugElement.query(By.css('.mat-mdc-form-field-error-wrapper > mat-error')).nativeElement.textContent.trim()).toBe(
			'Pick at least one film',
		);
		expect(f.debugElement.query(By.css('.mat-mdc-form-field-infix mat-error'))).toBeNull();
	});
});

describe('AutocompleteComponent reactive forms', () => {
	interface City {
		id: number;
		label: string;
	}

	@Component({
		imports: [AutocompleteComponent, ReactiveFormsModule],
		template: `<autocomplete [formControl]="city" [options]="cities" [autoSelect]="true" [freeSolo]="true" [disablePortal]="true" />`,
	})
	class CityForm {
		readonly cities: City[] = [{ id: 1, label: 'Atlanta' }];
		readonly city = new FormControl<City | string | null>(null);
	}

	it('keeps a selected object on blur and commits genuinely new text as a string', async () => {
		const fixture = TestBed.createComponent(CityForm);
		fixture.detectChanges();
		const field: HTMLInputElement = fixture.nativeElement.querySelector('input');
		const form: CityForm = fixture.componentInstance;
		field.focus();
		field.value = 'Atl';
		field.dispatchEvent(new Event('input'));
		fixture.detectChanges();
		const option: HTMLElement = fixture.nativeElement.querySelector('[role="option"]');
		option.click();
		fixture.detectChanges();
		field.blur();
		await fixture.whenStable();
		expect(form.city.value).toBe(form.cities[0]);
		expect(form.city.touched).toBe(true);

		field.focus();
		field.value = 'Melbourne';
		field.dispatchEvent(new Event('input'));
		fixture.detectChanges();
		field.blur();
		expect(form.city.value).toBe('Melbourne');
	});
});
