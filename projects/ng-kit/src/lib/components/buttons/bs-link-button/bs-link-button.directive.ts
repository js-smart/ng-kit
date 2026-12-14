import { afterNextRender, Directive, DOCUMENT, effect, ElementRef, inject, input, signal, WritableSignal } from '@angular/core';

@Directive({
	selector: '[bsLinkButton]',
	host: { class: 'btn text-primary' },
})
export class BsLinkButtonDirective {
	/** Material icon name rendered before the link label. */
	readonly icon = input<string>('search');

	private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly document = inject(DOCUMENT);
	private readonly iconElement: HTMLElement = this.document.createElement('span');
	private readonly ready: WritableSignal<boolean> = signal(false);

	constructor() {
		this.iconElement.classList.add('material-icons', 'pe-2');
		this.iconElement.setAttribute('aria-hidden', 'true');
		afterNextRender({
			mixedReadWrite: () => {
				this.ready.set(true);
				this.renderIcon();
			},
		});

		effect(() => {
			if (this.ready()) {
				this.renderIcon();
			}
		});
	}

	private renderIcon(): void {
		const icon: string = this.icon();

		if (!icon) {
			this.iconElement.remove();
			return;
		}

		this.iconElement.textContent = icon;
		const element: HTMLElement = this.elementRef.nativeElement;
		const label: HTMLElement | null = element.querySelector(':scope > .mdc-button__label');
		element.insertBefore(this.iconElement, label ?? element.firstChild);
	}
}
