import { computed, signal, type WritableSignal } from '@angular/core';
import { vi } from 'vitest';
import { NgAutocompleteState, type NgAutocompleteStateEvents } from './autocomplete-state';
import { DEFAULT_CONFIG, type NgAutocompleteConfig } from './autocomplete.types';
import { defaultFilterOptions } from './create-filter-options';

interface MakeStateOptions {
	options?: string[];
	value?: string | readonly string[] | null;
	inputValue?: string;
	events?: NgAutocompleteStateEvents<string>;
}

interface TestState {
	state: NgAutocompleteState<string>;
	options: WritableSignal<readonly string[]>;
	value: WritableSignal<string | readonly string[] | null>;
	inputValue: WritableSignal<string>;
	open: WritableSignal<boolean>;
	config: WritableSignal<NgAutocompleteConfig<string>>;
}

function makeState(cfg: Partial<NgAutocompleteConfig<string>> = {}, opts: MakeStateOptions = {}): TestState {
	const options = signal<readonly string[]>(opts.options ?? ['Alpha', 'Beta', 'Gamma']);
	const value = signal<string | readonly string[] | null>(opts.value ?? null);
	const inputValue = signal<string>(opts.inputValue ?? '');
	const open = signal<boolean>(false);
	const config = signal<NgAutocompleteConfig<string>>({
		...(DEFAULT_CONFIG as unknown as NgAutocompleteConfig<string>),
		filterOptions: defaultFilterOptions as never,
		...cfg,
	});
	const state = new NgAutocompleteState<string>({ options, value, inputValue, open, config, events: opts.events });
	return { state, options, value, inputValue, open, config };
}

describe('NgAutocompleteState — dirty & clearVisible (B2)', () => {
	it('is not dirty and hides clear when empty', () => {
		const { state } = makeState();
		expect(state.dirty()).toBe(false);
		expect(state.clearVisible()).toBe(false);
	});

	it('is dirty and shows clear when a value is selected', () => {
		const { state } = makeState({}, { value: 'Alpha' });
		expect(state.dirty()).toBe(true);
		expect(state.clearVisible()).toBe(true);
	});

	it('is dirty from freeSolo typed text even with no value (B2)', () => {
		const { state } = makeState({ freeSolo: true }, { inputValue: 'typed' });
		expect(state.dirty()).toBe(true);
		expect(state.clearVisible()).toBe(true);
	});

	it('hides clear when disableClearable / disabled / readOnly', () => {
		expect(makeState({ disableClearable: true }, { value: 'Alpha' }).state.clearVisible()).toBe(false);
		expect(makeState({ disabled: true }, { value: 'Alpha' }).state.clearVisible()).toBe(false);
		expect(makeState({ readOnly: true }, { value: 'Alpha' }).state.clearVisible()).toBe(false);
	});
});

describe('NgAutocompleteState — highlight syncs to the value on open', () => {
	it('highlights the selected option so the list opens scrolled to it', () => {
		const { state } = makeState({}, { value: 'Gamma', inputValue: 'Gamma' });
		expect(state.highlightedIndex()).toBe(-1);

		state.openPopup('toggleInput');

		expect(state.highlightedIndex()).toBe(2);
		expect(state.highlightedOption()?.option).toBe('Gamma');
	});

	it('leaves the highlight unset when nothing is selected', () => {
		const { state } = makeState();
		state.openPopup('toggleInput');
		expect(state.highlightedIndex()).toBe(-1);
	});

	it('falls back to the autoHighlight default when the value is not in the list', () => {
		const { state } = makeState({ autoHighlight: true }, { value: 'Delta' });
		state.openPopup('toggleInput');
		expect(state.highlightedIndex()).toBe(0);
	});

	it('does not emit highlightChange — the sync is programmatic', () => {
		const options = signal<readonly string[]>(['Alpha', 'Beta', 'Gamma']);
		const value = signal<string | readonly string[] | null>('Beta');
		const inputValue = signal('Beta');
		const open = signal(false);
		const config = signal<NgAutocompleteConfig<string>>({
			...(DEFAULT_CONFIG as unknown as NgAutocompleteConfig<string>),
			filterOptions: defaultFilterOptions as never,
		});
		const highlightChange = vi.fn();
		const state = new NgAutocompleteState<string>({
			options,
			value,
			inputValue,
			open,
			config,
			events: { highlightChange },
		});

		state.openPopup('toggleInput');

		expect(state.highlightedIndex()).toBe(1);
		expect(highlightChange).not.toHaveBeenCalled();
	});

	it('keeps a multiple-mode highlight that already sits on a selected value', () => {
		const { state } = makeState({ multiple: true }, { value: ['Alpha', 'Gamma'] });
		state.openPopup('toggleInput');
		// Alpha (index 0) is selected, so the sync settles there...
		expect(state.highlightedIndex()).toBe(0);

		state.setHighlight(2, 'keyboard'); // ...user moves to Gamma, also selected
		state.closePopup('toggleInput');
		state.openPopup('toggleInput');

		expect(state.highlightedIndex()).toBe(2);
	});
});

describe('NgAutocompleteState — autoSelect blur gating (B4/B7)', () => {
	it('does NOT auto-select a mouse-highlighted option on blur', () => {
		const changes: string[] = [];
		const { state } = makeState(
			{ autoSelect: true },
			{
				inputValue: '',
				events: {
					change: (value): void => {
						if (typeof value === 'string') {
							changes.push(value);
						}
					},
				},
			},
		);
		state.openPopup('input');
		state.setHighlight(0, 'mouse');
		state.handleBlur();
		expect(changes).toEqual([]); // mouse highlight is incidental
	});

	it('auto-selects a keyboard-highlighted option on blur', () => {
		const { state, value } = makeState({ autoSelect: true }, { inputValue: '' });
		state.openPopup('input');
		state.setHighlight(0, 'keyboard');
		state.handleBlur();
		expect(value()).toBe('Alpha');
	});

	it('does not emit highlightChange for programmatic (auto) highlight (B7)', () => {
		const reasons: string[] = [];
		const { state } = makeState(
			{ autoHighlight: true },
			{
				events: {
					highlightChange: (_option, reason): void => {
						reasons.push(reason);
					},
				},
			},
		);
		state.openPopup('input');
		state.moveHighlight('reset');
		expect(reasons).not.toContain('auto');
	});
});

describe('NgAutocompleteState — Enter freeSolo vs highlighted (B5)', () => {
	it('commits typed freeSolo text over a programmatic (autoHighlight) highlight', () => {
		// Options that MATCH the typed prefix, so autoHighlight produces a real
		// programmatic highlight at index 0 ('Alpha'). The B5 decision must still
		// commit the typed text 'Alp' — a naive "select highlighted on Enter"
		// implementation would instead commit 'Alpha', so this genuinely goes RED
		// without the programmatic-highlight guard.
		const { state, value } = makeState({ freeSolo: true, autoHighlight: true }, { options: ['Alpha', 'Alpine'] });
		state.openPopup('input');
		state.handleInput('Alp');
		// Precondition: there IS a highlighted option, and it was set programmatically.
		expect(state.highlightedIndex()).toBe(0);
		expect(state.highlightReason()).toBeNull();
		const consumed = state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
		expect(consumed).toBe(true);
		expect(value()).toBe('Alp'); // typed text, NOT the highlighted 'Alpha'
	});

	it('selects the highlighted option when the user arrowed to it (keyboard)', () => {
		const { state, value } = makeState({ freeSolo: true });
		state.openPopup('input');
		state.handleInput('A');
		state.moveHighlight(1); // keyboard highlight -> 'Alpha'
		state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
		expect(value()).toBe('Alpha');
	});
});

describe('NgAutocompleteState — nav keys open popup (B8)', () => {
	it('PageDown opens the popup when closed', () => {
		const { state } = makeState();
		expect(state.open()).toBe(false);
		state.handleKeyDown(new KeyboardEvent('keydown', { key: 'PageDown' }));
		expect(state.open()).toBe(true);
	});
});

describe('NgAutocompleteState — single-select chip mode (B6)', () => {
	it('Backspace on empty input clears the value via removeOption when singleChip', () => {
		const { state, value } = makeState({ singleChip: true }, { value: 'Alpha', inputValue: '' });
		const consumed = state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Backspace' }));
		expect(consumed).toBe(true);
		expect(value()).toBeNull();
	});

	it('does nothing on Backspace when not in singleChip mode (single, no valueTpl)', () => {
		const { state, value } = makeState({ singleChip: false }, { value: 'Alpha', inputValue: '' });
		const consumed = state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Backspace' }));
		expect(consumed).toBe(false);
		expect(value()).toBe('Alpha');
	});

	it('ArrowLeft focuses the single chip', () => {
		const { state } = makeState({ singleChip: true }, { value: 'Alpha', inputValue: '' });
		expect(state.focusedItemIndex()).toBe(-1);
		const consumed = state.handleKeyDown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
		expect(consumed).toBe(true);
		expect(state.focusedItemIndex()).toBe(0);
	});
});

describe('NgAutocompleteState — touch semantics (B9)', () => {
	it('does not select a stale highlight on Enter after a touch-scroll', () => {
		const { state, value } = makeState({}, { inputValue: 'A' });
		state.openPopup('input');
		state.handleOptionTouchStart(0); // touch highlight on 'Alpha'
		state.notifyScroll(); // user scrolled -> stale
		const consumed = state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
		expect(value()).toBeNull();
		expect(consumed).toBe(true); // closes without selecting
	});

	it('does NOT call requestBlur on a touch selection when blurOnSelect is "mouse"', () => {
		let blurred = false;
		const { state } = makeState(
			{ blurOnSelect: 'mouse' },
			{
				inputValue: 'A',
				events: {
					requestBlur: (): void => {
						blurred = true;
					},
				},
			},
		);
		state.openPopup('input');
		state.handleOptionTouchStart(0);
		state.selectOption('Alpha', 'selectOption');
		expect(blurred).toBe(false);
	});

	it('calls requestBlur on a touch selection when blurOnSelect is "touch"', () => {
		let blurred = false;
		const { state } = makeState(
			{ blurOnSelect: 'touch' },
			{
				inputValue: 'A',
				events: {
					requestBlur: (): void => {
						blurred = true;
					},
				},
			},
		);
		state.openPopup('input');
		state.handleOptionTouchStart(0);
		state.selectOption('Alpha', 'selectOption');
		expect(blurred).toBe(true);
	});

	it('calls requestBlur on a non-touch (mouse/keyboard) selection when blurOnSelect is "mouse"', () => {
		let blurred = false;
		const { state } = makeState(
			{ blurOnSelect: 'mouse' },
			{
				inputValue: 'A',
				events: {
					requestBlur: (): void => {
						blurred = true;
					},
				},
			},
		);
		state.openPopup('input');
		state.selectOption('Alpha', 'selectOption');
		expect(blurred).toBe(true);
	});
});

describe('NgAutocompleteState — window blur reopen guard (B10)', () => {
	it('does not reopen via openOnFocus on the focus that follows a window blur', () => {
		const { state } = makeState({ openOnFocus: true });
		state.noteWindowBlur();
		state.handleFocus();
		expect(state.open()).toBe(false);
		// subsequent focus behaves normally
		state.handleBlur();
		state.handleFocus();
		expect(state.open()).toBe(true);
	});
});

describe('NgAutocompleteState — VoiceOver synthetic Backspace guard (B10)', () => {
	it('ignores a synthetic Backspace that immediately follows a chip removal by index', () => {
		const { state, value } = makeState({ multiple: true }, { value: ['Alpha', 'Beta'], inputValue: '' });
		state.focusedItemIndex.set(0);
		// Removing a chip by focused index (VoiceOver's own delete gesture).
		const first = state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Backspace' }));
		expect(first).toBe(true);
		expect(value()).toEqual(['Beta']);
		// VoiceOver then re-dispatches a synthetic Backspace on the now-empty,
		// unfocused-item input; without the guard this would delete 'Beta' too.
		const synthetic = state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Backspace' }));
		expect(synthetic).toBe(false);
		expect(value()).toEqual(['Beta']);
		// A real, later Backspace should behave normally again.
		const later = state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Backspace' }));
		expect(later).toBe(true);
		expect(value()).toEqual([]);
	});
});

describe('DEFAULT_CONFIG.getOptionKey (identity)', () => {
	it('assigns distinct stable ids to distinct objects with the same label', () => {
		const a = { label: 'X' };
		const b = { label: 'X' };
		const keyA = DEFAULT_CONFIG.getOptionKey(a);
		const keyB = DEFAULT_CONFIG.getOptionKey(b);
		expect(keyA).not.toBe(keyB);
		expect(DEFAULT_CONFIG.getOptionKey(a)).toBe(keyA);
	});

	it('uses stable, type-safe value identity for primitives', () => {
		expect(DEFAULT_CONFIG.getOptionKey('Alpha')).toBe(DEFAULT_CONFIG.getOptionKey('Alpha'));
		expect(DEFAULT_CONFIG.getOptionKey(42)).toBe(DEFAULT_CONFIG.getOptionKey(42));
		expect(DEFAULT_CONFIG.getOptionKey('42')).not.toBe(DEFAULT_CONFIG.getOptionKey(42));
		expect(DEFAULT_CONFIG.getOptionKey(true)).not.toBe(DEFAULT_CONFIG.getOptionKey('true'));
	});
});

describe('DEFAULT_CONFIG.getOptionLabel (B11)', () => {
	it('returns option.label when present', () => {
		expect(DEFAULT_CONFIG.getOptionLabel({ label: 'X' })).toBe('X');
	});
	it('coerces the whole option via String() when no label (useAutocomplete:106,133)', () => {
		expect(DEFAULT_CONFIG.getOptionLabel(42 as unknown)).toBe('42');
		expect(DEFAULT_CONFIG.getOptionLabel('str')).toBe('str');
	});
});

describe('NgAutocompleteState interaction sequences', () => {
	it('preserves the selected object when a freeSolo field blurs', () => {
		const option = { label: 'Alpha' };
		const state = new NgAutocompleteState({
			options: signal([option]),
			value: signal<typeof option | readonly (typeof option)[] | null>(null),
			inputValue: signal(''),
			open: signal(false),
			config: signal({ ...DEFAULT_CONFIG, autoSelect: true, freeSolo: true } as NgAutocompleteConfig<typeof option>),
		});
		state.openPopup('input');
		state.selectOption(option);
		state.handleBlur();
		expect(state.value()).toBe(option);
	});

	it('removes a selected single chip after reset with Backspace', () => {
		const { state, value } = makeState({ singleChip: true });
		state.selectOption('Alpha');
		expect(state.inputValue()).toBe('');
		state.resetInputValue();
		expect(state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Backspace' }))).toBe(true);
		expect(value()).toBeNull();
	});

	it('allows keyboard selection after the touch-scrolled popup has closed', () => {
		const { state, value } = makeState();
		state.openPopup('input');
		state.handleOptionTouchStart(0);
		state.notifyScroll();
		state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
		state.openPopup('keyboard');
		state.moveHighlight(1);
		state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
		expect(value()).toBe('Alpha');
	});

	it('leaves Enter to an active input method editor', () => {
		const { state, value } = makeState({ autoHighlight: true });
		state.openPopup('input');
		expect(state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true }))).toBe(false);
		expect(value()).toBeNull();
	});

	it.each([false, true])('ignores WebKit IME confirmation with freeSolo=%s', (freeSolo: boolean) => {
		const { state, value }: TestState = makeState({ autoHighlight: true, freeSolo });
		state.handleInput('Al');
		const confirmation: KeyboardEvent = new KeyboardEvent('keydown', { key: 'Enter', isComposing: false });
		Object.defineProperty(confirmation, 'keyCode', { value: 229 });
		expect(state.handleKeyDown(confirmation)).toBe(false);
		expect(value()).toBeNull();
		expect(state.open()).toBe(true);
		expect(state.handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }))).toBe(true);
		expect(value()).toBe(freeSolo ? 'Al' : 'Alpha');
	});

	it('uses the selection key for fixed chips and toggling refreshed options', () => {
		const { state, value }: TestState = makeState(
			{
				multiple: true,
				getSelectionKey: (item: string): string => item.toLowerCase(),
				fixedOptions: ['alpha'],
			},
			{ value: ['Alpha', 'Beta'] },
		);
		expect(state.isFixed('ALPHA')).toBe(true);
		state.removeValueAt(0);
		state.selectOption('ALPHA');
		expect(value()).toEqual(['Alpha', 'Beta']);
		state.selectOption('BETA');
		expect(value()).toEqual(['Alpha']);
		state.selectOption('beta');
		expect(value()).toEqual(['Alpha', 'beta']);
	});

	it('gives a custom comparator priority over matching selection keys', () => {
		const { state, value }: TestState = makeState(
			{
				multiple: true,
				getSelectionKey: (item: string): string => item.toLowerCase(),
				isOptionEqualToValue: (option: string, selected: string): boolean => option === selected,
				fixedOptions: ['Alpha'],
			},
			{ value: ['Alpha'] },
		);
		expect(state.isFixed('ALPHA')).toBe(false);
		expect(state.isSelected('ALPHA')).toBe(false);
		state.selectOption('ALPHA');
		expect(value()).toEqual(['Alpha', 'ALPHA']);
		state.selectOption('ALPHA');
		expect(value()).toEqual(['Alpha']);
	});

	it('indexes refreshed objects once per selection and once per option', () => {
		interface Item {
			id: number;
		}
		const options: Item[] = Array.from({ length: 10000 }, (_, id) => ({ id }));
		const getSelectionKey = vi.fn((item: Item): number => item.id);
		const state = new NgAutocompleteState<Item>({
			options: signal(options),
			value: signal<Item | readonly Item[] | null>(options.slice(0, 100).map((item) => ({ ...item }))),
			inputValue: signal(''),
			open: signal(false),
			config: signal({ ...DEFAULT_CONFIG, multiple: true, getSelectionKey } as NgAutocompleteConfig<Item>),
		});
		expect(state.flatOptions().filter((item) => item.selected)).toHaveLength(100);
		expect(getSelectionKey).toHaveBeenCalledTimes(10100);
		state.selectOption(options[0]);
		expect(state.selectedValues()).toHaveLength(99);
		expect(state.isSelected(options[0])).toBe(false);
	});

	it('rebuilds selection membership on changes and respects custom comparators', () => {
		const { state, value, config } = makeState({ multiple: true }, { value: ['Alpha'] });
		expect(state.flatOptions().map((item) => item.selected)).toEqual([true, false, false]);
		value.set(['Beta', 'gamma']);
		expect(state.flatOptions().map((item) => item.selected)).toEqual([false, true, false]);
		config.update((c) => ({ ...c, isOptionEqualToValue: (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase() }));
		expect(state.flatOptions().map((item) => item.selected)).toEqual([false, true, true]);
		config.update((c) => ({ ...c, filterSelectedOptions: true }));
		expect(state.flatOptions().map((item) => item.option)).toEqual(['Alpha']);
	});
});
