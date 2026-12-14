import {
	afterNextRender,
	booleanAttribute,
	computed,
	Directive,
	DOCUMENT,
	effect,
	ElementRef,
	inject,
	Injector,
	input,
	OnInit,
	signal,
	WritableSignal,
} from '@angular/core';

@Directive({
	host: {
		class: 'btn',
		'[attr.disabled]': 'isDisabled() ? "" : null',
		'[attr.aria-disabled]': 'isDisabled() ? "true" : null',
		'[attr.aria-busy]': 'loading() ? "true" : null',
	},
})
export abstract class BaseButtonDirective implements OnInit {
	icon = input<string>('');
	label = input<string>('');
	loadingLabel = input<string>('Loading...');
	loading = input<boolean>(false);
	disabled = input(false, { transform: booleanAttribute });
	elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	document = inject(DOCUMENT);
	readonly isDisabled = computed(() => this.disabled() || this.loading());

	/** The initial text of the host, available to customized button renderers. */
	protected originalText: WritableSignal<string> = signal('');
	/** The icon DOM node prepared by `createIcon`. */
	protected iconSpan: WritableSignal<HTMLElement | null> = signal(null);

	private readonly injector: Injector = inject(Injector);
	private readonly iconElement: HTMLElement = this.document.createElement('mat-icon');
	private readonly spinnerElement: HTMLElement = this.document.createElement('span');
	private readonly projectedContent: HTMLElement = this.document.createElement('span');
	private readonly generatedContent: HTMLElement = this.document.createElement('span');
	private readonly fallbackLabel: WritableSignal<string | null> = signal(null);
	private initialText = '';
	private iconAnchor: Element = this.projectedContent;
	private renderedIcon: HTMLElement | null = null;

	constructor() {
		this.iconElement.classList.add('mat-icon', 'material-icons', 'pe-2');
		this.iconElement.setAttribute('aria-hidden', 'true');
		this.spinnerElement.classList.add('spinner-border', 'spinner-border-sm', 'me-2');
		this.spinnerElement.setAttribute('aria-hidden', 'true');
		this.generatedContent.style.display = 'contents';

		effect(() => {
			if (this.fallbackLabel() !== null) {
				this.createIcon();
				this.updateContent();
			}
		});
	}

	ngOnInit(): void {
		afterNextRender({ mixedReadWrite: () => this.mountContent() }, { injector: this.injector });
	}

	private mountContent(): void {
		const element: HTMLElement = this.elementRef.nativeElement;
		const materialLabel: Element | undefined = Array.from(element.children).find((child) => child.classList.contains('mdc-button__label'));
		const labelContainer: Element = materialLabel ?? element;
		const projectedNodes: Node[] = materialLabel ? Array.from(materialLabel.childNodes) : this.hostContent(element);

		// Keep projected nodes and their Angular bindings intact, including control flow anchors.
		labelContainer.insertBefore(this.projectedContent, projectedNodes[0] ?? null);
		this.projectedContent.append(...projectedNodes);
		this.projectedContent.after(this.generatedContent);
		this.iconAnchor = materialLabel ?? this.projectedContent;
		this.initialText = this.projectedContent.textContent?.trim() || 'Button';
		this.originalText.set(this.initialText);
		this.fallbackLabel.set(projectedNodes.length ? '' : 'Button');
		this.createIcon();
		this.updateContent();
	}

	private hostContent(element: HTMLElement): Node[] {
		const ripple: Element | null = element.querySelector(':scope > .mat-mdc-button-persistent-ripple');
		const focusIndicator: Element | null = element.querySelector(':scope > .mat-focus-indicator');
		if (!ripple || !focusIndicator) {
			return Array.from(element.childNodes);
		}

		// Material icon buttons project between the ripple and the progress block or focus indicator.
		const progress: Element | null = element.querySelector(':scope > .mat-mdc-button-progress-indicator-container');
		const previous: ChildNode | null = focusIndicator.previousSibling;
		const end: Node = progress ?? (previous?.nodeType === Node.COMMENT_NODE ? previous : focusIndicator);
		const children: Node[] = Array.from(element.childNodes);
		return children.slice(children.indexOf(ripple) + 1, children.indexOf(end));
	}

	/** Updates the icon node for the current `icon` input. */
	protected createIcon(): void {
		const icon: string = this.icon();
		this.iconElement.textContent = icon;
		this.iconSpan.set(icon ? this.iconElement : null);
	}

	/** Refreshes the directive-owned button content for the current state. */
	protected updateContent(): void {
		this.renderedIcon?.remove();
		this.generatedContent.replaceChildren();
		if (this.loading()) {
			this.projectedContent.style.display = 'none';
			this.showLoadingState(this.generatedContent);
		} else {
			this.showNormalState(this.generatedContent);
		}
	}

	/** Renders loading content inside the supplied element owned by the directive. */
	protected showLoadingState(element: HTMLElement): void {
		element.append(this.spinnerElement, this.loadingLabel());
	}

	/** Renders the normal icon and any label that replaces the projected content. */
	protected showNormalState(element: HTMLElement): void {
		const icon: HTMLElement | null = this.iconSpan();
		this.renderedIcon = icon;
		if (icon) {
			this.iconAnchor.before(icon);
		}

		const originalText: string = this.originalText();
		const fallback: string | null = originalText === this.initialText ? this.fallbackLabel() : originalText;
		const label: string = this.label() || (fallback ?? '');
		this.projectedContent.style.display = label ? 'none' : 'contents';
		element.append(label);
	}
}
