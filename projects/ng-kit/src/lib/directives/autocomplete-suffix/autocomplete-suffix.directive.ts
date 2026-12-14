import {
	afterEveryRender,
	afterNextRender,
	ComponentRef,
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	Injector,
	input,
	Renderer2,
	ViewContainerRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgControl } from '@angular/forms';
import { MatAutocomplete, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { AutocompleteClearButtonComponent } from './autocomplete-clear-button.component';
import { AutocompleteDropdownButtonComponent } from './autocomplete-dropdown-button.component';

const nativeSuffixSelector = '.mat-mdc-form-field-icon-suffix:not([data-ng-kit-autocomplete-suffix])';

/**
 * Adds clear and dropdown buttons to a Material autocomplete.
 * Pass a projected suffix to avoid depending on the form field's internal layout.
 * @example
 * <input matInput [matAutocomplete]="auto" [autocompleteSuffix]="actions" />
 * <span matSuffix #actions></span>
 */
@Directive({
	selector: 'input[matAutocomplete][autocompleteSuffix]',
	host: { '(input)': 'syncButtons()' },
})
export class AutocompleteSuffixDirective {
	/** Optional element carrying matSuffix. Bare autocompleteSuffix retains automatic placement. */
	readonly autocompleteSuffix = input<HTMLElement | '' | null | undefined>('');
	private readonly trigger: MatAutocompleteTrigger = inject(MatAutocompleteTrigger);
	private readonly el: HTMLInputElement = inject(ElementRef<HTMLInputElement>).nativeElement;
	private readonly renderer: Renderer2 = inject(Renderer2);
	private readonly destroyRef: DestroyRef = inject(DestroyRef);
	private readonly injector: Injector = inject(Injector);
	private readonly ngControl: NgControl | null = inject(NgControl, { optional: true, self: true });
	private readonly views: ViewContainerRef = inject(ViewContainerRef);
	private container?: HTMLElement;
	private automaticTarget?: HTMLElement;
	private automaticWrapper?: HTMLElement;
	private suffixObserver?: MutationObserver;
	private clearRef?: ComponentRef<AutocompleteClearButtonComponent>;
	private dropdownRef?: ComponentRef<AutocompleteDropdownButtonComponent>;
	private disabled: boolean | undefined;
	private visible: boolean | undefined;

	constructor() {
		// Native readonly and silent form updates need not emit statusChanges.
		afterEveryRender((): void => {
			this.placeButtons();
			this.syncButtons();
		});
		this.destroyRef.onDestroy((): void => {
			this.suffixObserver?.disconnect();
			this.container?.remove();
			this.automaticWrapper?.remove();
		});
	}

	private placeButtons(): void {
		const explicitTarget: HTMLElement | '' | null | undefined = this.autocompleteSuffix();
		if (explicitTarget && this.automaticTarget) {
			this.suffixObserver?.disconnect();
			this.suffixObserver = undefined;
			this.automaticTarget = undefined;
		}
		const target: HTMLElement | null = explicitTarget || this.getAutomaticTarget();
		if (target) {
			this.container ??= this.createButtons();
			if (this.container.parentElement !== target) {
				target.append(this.container);
			}
		} else {
			this.container?.remove();
		}
		if (this.automaticWrapper && this.automaticWrapper !== target) {
			this.automaticWrapper.remove();
			this.automaticWrapper = undefined;
		}
	}

	private getAutomaticTarget(): HTMLElement | null {
		if (this.automaticTarget) {
			return this.automaticTarget;
		}

		const flex: HTMLElement | null | undefined = this.el.closest('mat-form-field')?.querySelector<HTMLElement>('.mat-mdc-form-field-flex');
		if (!flex) {
			return null;
		}

		this.automaticTarget = this.findAutomaticTarget(flex);
		// Material conditionally creates its native suffix when the projected suffix list changes.
		this.suffixObserver = new MutationObserver((records: MutationRecord[]): void => {
			const targetChanged: boolean = records.some(
				(record: MutationRecord): boolean =>
					Array.from(record.removedNodes).some((node: Node): boolean => node === this.automaticTarget) ||
					Array.from(record.addedNodes).some((node: Node): boolean => node instanceof Element && node.matches(nativeSuffixSelector)),
			);
			if (targetChanged) {
				this.automaticTarget = this.findAutomaticTarget(flex);
				this.placeButtons();
			}
		});
		this.suffixObserver.observe(flex, { childList: true });
		return this.automaticTarget;
	}

	private findAutomaticTarget(flex: HTMLElement): HTMLElement {
		const nativeSuffix: HTMLElement | null = flex.querySelector(`:scope > ${nativeSuffixSelector}`);
		if (nativeSuffix) {
			return nativeSuffix;
		}

		if (!this.automaticWrapper) {
			this.automaticWrapper = this.renderer.createElement('div') as HTMLElement;
			this.renderer.addClass(this.automaticWrapper, 'mat-mdc-form-field-icon-suffix');
			this.renderer.setAttribute(this.automaticWrapper, 'data-mat-icon-type', 'font');
			this.renderer.setAttribute(this.automaticWrapper, 'data-ng-kit-autocomplete-suffix', '');
		}
		if (this.automaticWrapper.parentElement !== flex) {
			flex.append(this.automaticWrapper);
		}
		return this.automaticWrapper;
	}

	private createButtons(): HTMLElement {
		const container: HTMLElement = this.renderer.createElement('span');
		this.renderer.setStyle(container, 'display', 'inline-flex');
		this.renderer.setStyle(container, 'align-items', 'center');
		this.clearRef = this.views.createComponent(AutocompleteClearButtonComponent);
		this.dropdownRef = this.views.createComponent(AutocompleteDropdownButtonComponent);
		this.clearRef.instance.clicked.subscribe((event: MouseEvent) => this.clearInput(event));
		this.dropdownRef.instance.clicked.subscribe((event: MouseEvent) => this.togglePanel(event));
		container.append(this.clearRef.location.nativeElement, this.dropdownRef.location.nativeElement);
		const autocomplete: MatAutocomplete = this.trigger.autocomplete;
		autocomplete.opened.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
			this.dropdownRef?.instance.expanded.set(true);
			afterNextRender(
				() => {
					if (!this.trigger.panelOpen) {
						return;
					}
					const panel: HTMLElement | undefined = autocomplete.panel?.nativeElement;
					panel?.querySelector('[role="option"][aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
				},
				{ injector: this.injector },
			);
		});
		autocomplete.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.dropdownRef?.instance.expanded.set(false));
		this.ngControl?.control?.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.syncButtons());
		return container;
	}

	private get blocked(): boolean {
		return this.el.disabled || this.el.readOnly || !!this.ngControl?.disabled || this.trigger.autocompleteDisabled;
	}

	protected syncButtons(): void {
		if (!this.clearRef || !this.dropdownRef) {
			return;
		}
		const disabled: boolean = this.blocked;
		const value: unknown = this.ngControl?.value;
		const visible: boolean = !disabled && (this.el.value !== '' || (value != null && value !== ''));
		if (disabled !== this.disabled) {
			this.disabled = disabled;
			this.clearRef.setInput('disabled', disabled);
			this.dropdownRef.setInput('disabled', disabled);
			this.clearRef.changeDetectorRef.detectChanges();
			this.dropdownRef.changeDetectorRef.detectChanges();
		}
		if (visible !== this.visible) {
			this.visible = visible;
			this.renderer.setStyle(this.clearRef.location.nativeElement, 'visibility', visible ? 'visible' : 'hidden');
		}
		if (disabled && this.trigger.panelOpen) {
			this.trigger.closePanel();
		}
	}

	private clearInput(event: MouseEvent): void {
		event.preventDefault();
		event.stopPropagation();
		if (this.blocked) {
			return;
		}
		this.trigger.closePanel();
		this.el.value = '';
		this.ngControl?.control?.setValue(null);
		this.ngControl?.control?.markAsDirty();
		this.ngControl?.control?.markAsTouched();
		this.syncButtons();
		queueMicrotask(() => {
			if (!this.destroyRef.destroyed && !this.blocked) {
				this.el.focus();
			}
		});
	}

	private togglePanel(event: MouseEvent): void {
		event.stopPropagation();
		if (this.blocked) {
			return;
		}
		if (this.trigger.panelOpen) {
			this.trigger.closePanel();
		} else {
			this.trigger.openPanel();
		}
	}
}
