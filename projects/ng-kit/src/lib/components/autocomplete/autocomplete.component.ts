import type { ConnectedPosition } from '@angular/cdk/overlay';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf } from '@angular/cdk/scrolling';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
	Component,
	DOCUMENT,
	DestroyRef,
	ElementRef,
	PLATFORM_ID,
	TemplateRef,
	computed,
	contentChild,
	effect,
	forwardRef,
	inject,
	input,
	model,
	output,
	signal,
	untracked,
	viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatIconButton } from '@angular/material/button';
import { MatChipGrid, MatChipInput, MatChipRow, MatChipRemove } from '@angular/material/chips';
import { MatFormField, MatLabel, MatError, MatHint, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { NgAutocompleteState } from './autocomplete-state';
import {
	NgClearIconDef,
	NgEmptyDef,
	NgGroupHeaderDef,
	NgLoadingDef,
	NgOptionDef,
	NgPaperDef,
	NgPopupIconDef,
	NgValueDef,
} from './autocomplete-templates';
import {
	DEFAULT_CONFIG,
	type ChangeReason,
	type CloseReason,
	type FilterOptionsFn,
	type HighlightChangeReason,
	type InputChangeReason,
	type NgAutocompleteAppearance,
	type NgAutocompleteConfig,
	type NgAutocompleteSlotProps,
	type OpenReason,
	type RenderedOption,
} from './autocomplete.types';
import { defaultFilterOptions } from './create-filter-options';

let nextId = 0;

@Component({
	selector: 'autocomplete, lib-autocomplete',
	imports: [
		NgTemplateOutlet,
		CdkConnectedOverlay,
		CdkOverlayOrigin,
		CdkVirtualScrollViewport,
		CdkFixedSizeVirtualScroll,
		CdkVirtualForOf,
		MatFormField,
		MatLabel,
		MatError,
		MatHint,
		MatSuffix,
		MatInput,
		MatChipGrid,
		MatChipInput,
		MatChipRow,
		MatChipRemove,
		MatIconButton,
	],
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => AutocompleteComponent),
			multi: true,
		},
	],
	host: {
		class: 'ng-autocomplete',
		'[class.ng-disabled]': 'disabled()',
		'[class.ng-readonly]': 'readOnly()',
		'[class.ng-fullwidth]': 'fullWidth()',
		'[attr.data-size]': 'size()',
	},
	styleUrl: './autocomplete.component.scss',
	templateUrl: './autocomplete.component.html',
})
export class AutocompleteComponent<T> implements ControlValueAccessor {
	private readonly uid = nextId++;
	readonly id = input<string | null>(null);
	private base(): string {
		return this.id() ?? `ng-${this.uid}`;
	}
	get inputId(): string {
		return this.base();
	}
	get listboxId(): string {
		return `${this.base()}-listbox`;
	}
	optionId = (index: number): string => `${this.base()}-option-${index}`;

	// ── data ─────────────────────────────────────────────────────────────────
	readonly options = input.required<readonly T[]>();
	readonly value = model<T | readonly T[] | null>(null);
	readonly inputValue = model<string>('');
	readonly open = model<boolean>(false);

	// ── identity & labels ────────────────────────────────────────────────────
	readonly getOptionLabel = input<(option: T) => string>(DEFAULT_CONFIG.getOptionLabel as (option: T) => string);
	readonly getOptionKey = input<(option: T) => string | number>(DEFAULT_CONFIG.getOptionKey as (option: T) => string | number);
	/** Opt in to indexed selection for objects sharing a stable key across refreshes. Custom equality takes precedence. */
	readonly getSelectionKey = input<(option: T) => string | number>();
	readonly getOptionDisabled = input<(option: T) => boolean>(() => false);
	readonly isOptionEqualToValue = input<(option: T, value: T) => boolean>(DEFAULT_CONFIG.isOptionEqualToValue);
	readonly groupBy = input<((option: T) => string) | null>(null);
	readonly filterOptions = input<FilterOptionsFn<T>>(defaultFilterOptions as unknown as FilterOptionsFn<T>);

	// ── modes ────────────────────────────────────────────────────────────────
	readonly multiple = input(false);
	readonly freeSolo = input(false);
	readonly disabled = model(false);
	readonly readOnly = input(false);
	readonly loading = input(false);
	readonly required = input(false);
	readonly invalid = input(false);

	// ── behaviour flags ──────────────────────────────────────────────────────
	readonly autoComplete = input(false);
	readonly autoHighlight = input(false);
	readonly autoSelect = input(false);
	readonly blurOnSelect = input<boolean | 'mouse' | 'touch'>(false);
	readonly clearOnBlur = input<boolean | undefined>(undefined); // default: !freeSolo
	readonly clearOnEscape = input(false);
	readonly disableClearable = input(false);
	readonly disableCloseOnSelect = input(false);
	readonly disabledItemsFocusable = input(false);
	readonly disableListWrap = input(false);
	readonly disablePortal = input(false);
	readonly filterSelectedOptions = input(false);
	readonly handleHomeEndKeys = input<boolean | undefined>(undefined); // default: !freeSolo
	readonly includeInputInList = input(false);
	readonly openOnFocus = input(false);
	readonly resetHighlightOnMouseLeave = input(false);
	readonly selectOnFocus = input<boolean | undefined>(undefined); // default: !freeSolo (useAutocomplete:125)
	readonly fixedOptions = input<readonly T[]>([]);

	// ── presentation ─────────────────────────────────────────────────────────
	readonly label = input<string | null>(null);
	readonly ariaLabel = input<string | null>(null);
	readonly placeholder = input<string | null>(null);
	readonly size = input<'small' | 'medium'>('medium');
	readonly limitTags = input<number>(-1);
	readonly showCheckboxes = input(false);
	readonly noOptionsText = input('No options');
	readonly loadingText = input('Loading…');
	readonly virtualize = input(false);
	readonly itemSize = input(48);
	readonly maxVisibleItems = input(8);
	readonly forcePopupIcon = input<boolean | 'auto'>('auto');
	readonly openText = input('Open');
	readonly closeText = input('Close');
	readonly clearText = input('Clear');
	readonly getLimitTagsText = input<(more: number) => string>((more) => `+${more}`);
	readonly fullWidth = input(false);
	readonly appearance = input<NgAutocompleteAppearance>('fill');
	/**
	 * Text under the field, mirroring MUI's `helperText`: a `mat-hint` normally,
	 * a `mat-error` (red, announced via `aria-describedby`) while `invalid`.
	 */
	readonly helperText = input<string | null>(null);

	/** Per-element class/attribute pass-through, mirroring MUI's `slotProps`. */
	readonly slotProps = input<NgAutocompleteSlotProps>({});

	private slotClass(key: keyof NgAutocompleteSlotProps): string {
		return this.slotProps()[key]?.class ?? '';
	}
	private slotAttrs(key: keyof NgAutocompleteSlotProps): Record<string, string | number | boolean> {
		const { class: _class, ...rest } = this.slotProps()[key] ?? {};
		return rest;
	}

	// ── outputs ──────────────────────────────────────────────────────────────
	readonly valueChanged = output<{ value: T | readonly T[] | null; reason: ChangeReason; option?: T }>();
	readonly inputChanged = output<{ value: string; reason: InputChangeReason }>();
	readonly opened = output<OpenReason>();
	readonly closed = output<CloseReason>();
	readonly highlightChanged = output<{ option: T | null; reason: HighlightChangeReason }>();

	// ── content templates ────────────────────────────────────────────────────
	readonly optionTpl = contentChild(NgOptionDef<T>);
	readonly groupTpl = contentChild(NgGroupHeaderDef);
	readonly valueTpl = contentChild(NgValueDef<T>);
	readonly emptyTpl = contentChild(NgEmptyDef);
	readonly loadingTpl = contentChild(NgLoadingDef);
	readonly popupIconTpl = contentChild(NgPopupIconDef);
	readonly clearIconTpl = contentChild(NgClearIconDef);
	readonly paperTpl = contentChild(NgPaperDef);

	private readonly inputEl = viewChild<ElementRef<HTMLInputElement>>('inputEl');
	private readonly listEl = viewChild<ElementRef<HTMLElement>>('listEl');
	private readonly viewport = viewChild(CdkVirtualScrollViewport);
	protected readonly formField = viewChild(MatFormField);
	private readonly matInput = viewChild(MatInput);
	private readonly chipGrid = viewChild(MatChipGrid);
	protected readonly listboxRef = viewChild<TemplateRef<unknown>>('listbox');
	private readonly connectedOverlay = viewChild(CdkConnectedOverlay);
	private readonly host = inject(ElementRef<HTMLElement>);

	/** What `slotProps` last applied to each target, so changes can be undone. */
	private readonly slotState = new Map<
		keyof NgAutocompleteSlotProps,
		{ element: HTMLElement; classes: Set<string>; attrs: Map<string, string | null> }
	>();

	protected readonly overlayPositions: ConnectedPosition[] = [
		{ originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 0 },
		{ originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: 0 },
	];

	// ── the headless core ────────────────────────────────────────────────────
	private readonly config = computed<NgAutocompleteConfig<T>>(() => ({
		getOptionLabel: this.getOptionLabel(),
		getOptionKey: this.getOptionKey(),
		getSelectionKey: this.getSelectionKey(),
		getOptionDisabled: this.getOptionDisabled(),
		isOptionEqualToValue: this.isOptionEqualToValue(),
		groupBy: this.groupBy(),
		filterOptions: this.filterOptions(),
		multiple: this.multiple(),
		freeSolo: this.freeSolo(),
		disabled: this.disabled(),
		readOnly: this.readOnly(),
		loading: this.loading(),
		autoComplete: this.autoComplete(),
		autoHighlight: this.autoHighlight(),
		autoSelect: this.autoSelect(),
		blurOnSelect: this.blurOnSelect(),
		clearOnBlur: this.clearOnBlur() ?? !this.freeSolo(),
		clearOnEscape: this.clearOnEscape(),
		disableClearable: this.disableClearable(),
		disableCloseOnSelect: this.disableCloseOnSelect(),
		disabledItemsFocusable: this.disabledItemsFocusable(),
		disableListWrap: this.disableListWrap(),
		filterSelectedOptions: this.filterSelectedOptions(),
		handleHomeEndKeys: this.handleHomeEndKeys() ?? !this.freeSolo(),
		includeInputInList: this.includeInputInList(),
		openOnFocus: this.openOnFocus(),
		resetHighlightOnMouseLeave: this.resetHighlightOnMouseLeave(),
		selectOnFocus: this.selectOnFocus() ?? !this.freeSolo(),
		fixedOptions: this.fixedOptions(),
		singleChip: !this.multiple() && !!this.valueTpl(),
	}));

	readonly state = new NgAutocompleteState<T>({
		options: this.options,
		value: this.value,
		inputValue: this.inputValue,
		open: this.open,
		config: this.config,
		events: {
			change: (value, reason, option): void => {
				this.onChangeFn(value);
				this.valueChanged.emit({ value, reason, option });
			},
			inputChange: (value, reason): void => this.inputChanged.emit({ value, reason }),
			opened: (reason): void => this.opened.emit(reason),
			closed: (reason): void => this.closed.emit(reason),
			highlightChange: (option, reason): void => this.highlightChanged.emit({ option, reason }),
			requestBlur: (): void => this.inputEl()?.nativeElement.blur(),
		},
	});

	// ── derived view data ────────────────────────────────────────────────────
	protected readonly activeDescendant = computed(() => {
		const i = this.state.highlightedIndex();
		return this.state.open() && i >= 0 ? this.optionId(i) : null;
	});

	// Autocomplete:557
	protected readonly hasPopupIcon = computed(() => (!this.freeSolo() || this.forcePopupIcon() === true) && this.forcePopupIcon() !== false);

	/** Single mode + a projected `ngValue` template + a value -> render a chip, not text. */
	protected readonly showSingleChip = computed(() => !this.multiple() && !!this.valueTpl() && this.state.hasValue());

	private readonly valueContexts = computed(() =>
		this.state.selectedValues().map((item, index) => ({
			key: this.getOptionKey()(item),
			context: {
				$implicit: item,
				index,
				label: this.getOptionLabel()(item),
				disabled: this.disabled(),
				fixed: this.state.isFixed(item),
				focused: this.state.focusedItemIndex() === index,
				remove: (): void => this.state.removeValueAt(index),
			},
		})),
	);

	protected readonly visibleValues = computed(() => {
		const all = this.valueContexts();
		const limit = this.limitTags();
		if (limit < 0 || this.state.focused()) {
			return all;
		}
		return all.slice(0, limit);
	});

	protected readonly hiddenCount = computed(() => this.valueContexts().length - this.visibleValues().length);

	protected readonly viewportHeight = computed(() => Math.min(this.state.flatOptions().length, this.maxVisibleItems()) * this.itemSize());

	protected readonly fieldWidth = signal<number | null>(null);

	/**
	 * Width the chip input needs before it may share the chip row — enough for the
	 * whole placeholder, so it wraps to its own line instead of being clipped.
	 */
	protected readonly chipInputMinWidth = computed(() => {
		const placeholder = this.placeholder();
		return placeholder ? `${placeholder.length + 1}ch` : '30px';
	});

	constructor() {
		// Window losing focus (e.g. alt-tab) is not a user-initiated focus of
		// this control; note it so the next `focus` event skips `openOnFocus`.
		const browserWindow: Window | null = isPlatformBrowser(inject(PLATFORM_ID)) ? inject(DOCUMENT).defaultView : null;
		const onWindowBlur = (): void => this.state.noteWindowBlur();
		browserWindow?.addEventListener('blur', onWindowBlur);
		inject(DestroyRef).onDestroy(() => browserWindow?.removeEventListener('blur', onWindowBlur));

		// Apply `slotProps` class/attribute pass-through to the input and host root,
		// diffing against what was last applied so removed props are cleaned up.
		effect(() => {
			const targets: [keyof NgAutocompleteSlotProps, HTMLElement | null | undefined][] = [
				['input', this.inputEl()?.nativeElement],
				['root', this.host.nativeElement],
			];
			for (const [key, el] of targets) {
				if (!el) {
					continue;
				}
				let applied = this.slotState.get(key);
				if (!applied || applied.element !== el) {
					applied = { element: el, classes: new Set<string>(), attrs: new Map<string, string | null>() };
					this.slotState.set(key, applied);
				}

				const attrs = this.slotAttrs(key);
				const attrNames = new Set(Object.keys(attrs));
				for (const [name, originalValue] of applied.attrs) {
					if (!attrNames.has(name)) {
						if (originalValue === null) {
							el.removeAttribute(name);
						} else {
							el.setAttribute(name, originalValue);
						}
						applied.attrs.delete(name);
					}
				}
				for (const [name, val] of Object.entries(attrs)) {
					if (!applied.attrs.has(name)) {
						applied.attrs.set(name, el.getAttribute(name));
					}
					el.setAttribute(name, String(val));
				}

				const classes = new Set(this.slotClass(key).split(/\s+/).filter(Boolean));
				for (const cls of applied.classes) {
					if (!classes.has(cls)) {
						el.classList.remove(cls);
						applied.classes.delete(cls);
					}
				}
				for (const cls of classes) {
					if (!el.classList.contains(cls)) {
						el.classList.add(cls);
						applied.classes.add(cls);
					}
				}
			}
		});

		// Mirror `invalid` onto the Material control. The form control binds to this
		// host, so the inner matInput / chip grid has no NgControl and Material never
		// computes an error state itself — without this the field would never turn
		// red or switch its subscript from `mat-hint` to `mat-error`.
		effect(() => {
			const invalid = this.invalid();
			const control = this.matInput() ?? this.chipGrid();
			if (control && control.errorState !== invalid) {
				control.errorState = invalid;
				control.stateChanges.next();
			}
		});

		// Keep the text box in sync when the value is changed from the outside
		// (patchValue, another component, a reset).
		effect(() => {
			const selected: readonly T[] = this.state.selectedValues();
			untracked(() => {
				if (this.state.focused()) {
					return;
				}
				if (this.multiple()) {
					return;
				}
				if (this.showSingleChip()) {
					this.state.setInputValue('', 'reset');
					return;
				}
				const current: string = this.inputValue();
				const expected: string = selected[0] === undefined ? '' : this.getOptionLabel()(selected[0]);
				if (current !== expected && !this.freeSolo()) {
					this.state.setInputValue(expected, 'reset');
				}
			});
		});

		// Scroll the highlighted option into view — plain list or virtual.
		effect(() => {
			const index = this.state.highlightedIndex();
			if (!browserWindow || index < 0 || !this.state.open()) {
				return;
			}
			const viewport = this.viewport();
			if (viewport) {
				// CDK renders a buffer outside the visible viewport.
				const start: number = viewport.measureScrollOffset();
				const height: number = viewport.getViewportSize();
				const top: number = index * this.itemSize();
				const bottom: number = top + this.itemSize();
				if (top < start || !height) {
					viewport.scrollToIndex(index);
				} else if (bottom > start + height) {
					viewport.scrollToOffset(bottom - height);
				}
				return;
			}
			const list = this.listEl()?.nativeElement;
			queueMicrotask(() => {
				const option = list?.querySelector(`[data-index="${index}"]`) as HTMLElement | null;
				option?.scrollIntoView?.({ block: 'nearest' });
			});
		});

		// Inline completion (`autoComplete`): write the full label into the input
		// and select the part the user has not typed yet.
		effect(() => {
			const completion = this.state.inlineCompletion();
			const el = this.inputEl()?.nativeElement;
			if (!browserWindow || !el || completion == null) {
				return;
			}
			const typedLength = untracked(this.inputValue).length;
			queueMicrotask(() => {
				el.value = completion;
				el.setSelectionRange(typedLength, completion.length);
			});
		});

		// Match the overlay to the field, and keep it anchored: a connected overlay
		// positions itself only on open, but chips resize the field under it.
		effect((onCleanup) => {
			if (!browserWindow || !this.state.open()) {
				return;
			}
			const field = this.host.nativeElement.querySelector('.ng-field') as HTMLElement | null;
			if (!field) {
				return;
			}

			const sync = (): void => {
				this.fieldWidth.set(field.getBoundingClientRect().width);
				this.connectedOverlay()?.overlayRef?.updatePosition();
			};
			sync();

			// Non-browser/test environments keep just the initial sync above.
			if (typeof ResizeObserver === 'undefined') {
				return;
			}
			const observer = new ResizeObserver(sync);
			observer.observe(field);
			onCleanup(() => observer.disconnect());
		});
	}

	// ── event handlers ───────────────────────────────────────────────────────
	protected onInput(event: Event): void {
		this.state.handleInput((event.target as HTMLInputElement).value);
	}

	protected onFocus(): void {
		this.state.handleFocus();
		const selectOnFocus = this.selectOnFocus() ?? !this.freeSolo();
		if (selectOnFocus) {
			queueMicrotask(() => this.inputEl()?.nativeElement.select());
		}
	}

	protected onBlur(): void {
		this.state.handleBlur();
		this.onTouchedFn();
	}

	protected onKeyDown(event: KeyboardEvent): void {
		if (this.state.handleKeyDown(event)) {
			event.preventDefault();
		}
	}

	protected onFieldMouseDown(event: MouseEvent): void {
		if ((event.target as HTMLElement).closest('button')) {
			return;
		}
		if (event.target !== this.inputEl()?.nativeElement) {
			event.preventDefault();
			this.focusInput();
		}
		if (!this.state.open() && !this.readOnly()) {
			this.state.openPopup('toggleInput');
		}
	}

	protected onOptionHover(item: RenderedOption<T>): void {
		if (item.disabled && !this.disabledItemsFocusable()) {
			return;
		}
		if (this.state.highlightedIndex() !== item.index) {
			this.state.setHighlight(item.index, 'mouse');
		}
	}

	protected onListMouseLeave(): void {
		if (this.resetHighlightOnMouseLeave()) {
			this.state.moveHighlight('reset');
		}
	}

	protected onOptionClick(item: RenderedOption<T>, event: MouseEvent): void {
		event.preventDefault();
		if (item.disabled) {
			return;
		}
		// `selectOption` now owns the blurOnSelect decision (touch/mouse resolved
		// against `state.isTouch`) and fires `requestBlur` synchronously when a
		// blur is due, which re-enters `onBlur()` -> `state.handleBlur()` before
		// `selectOption` returns. So `state.focused()` already reflects whether
		// that happened, and re-focusing here only when it did NOT keeps a plain
		// click's "stay focused" behaviour without fighting an intentional blur.
		this.state.selectOption(item.option, 'selectOption');
		this.state.isTouch.set(false);
		if (this.state.focused()) {
			this.focusInput();
		}
	}

	protected onOutsideClick(event: MouseEvent): void {
		if (this.host.nativeElement.contains(event.target as Node)) {
			return;
		}
		this.state.closePopup('blur');
	}

	protected trackOption = (_: number, item: RenderedOption<T>): string | number => item.key;

	focusInput(): void {
		this.inputEl()?.nativeElement.focus();
	}

	// ── ControlValueAccessor ─────────────────────────────────────────────────
	private onChangeFn: (value: unknown) => void = () => {};
	private onTouchedFn: () => void = () => {};

	writeValue(value: T | readonly T[] | null): void {
		this.value.set(value ?? (this.multiple() ? [] : null));
		this.state.resetInputValue('reset');
	}
	registerOnChange(fn: (value: unknown) => void): void {
		this.onChangeFn = fn;
	}
	registerOnTouched(fn: () => void): void {
		this.onTouchedFn = fn;
	}
	setDisabledState(isDisabled: boolean): void {
		this.disabled.set(isDisabled);
	}
}
