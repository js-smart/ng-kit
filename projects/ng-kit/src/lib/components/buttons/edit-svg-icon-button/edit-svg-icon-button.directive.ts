import {
	afterNextRender,
	ComponentRef,
	Directive,
	DOCUMENT,
	ElementRef,
	inject,
	Injector,
	OnDestroy,
	OnInit,
	signal,
	ViewContainerRef,
	WritableSignal,
} from '@angular/core';
import { mountEditSolidSvgIcon } from '../../../svg-icons/edit-solid-svg/append-edit-solid-svg-icon.util';
import { EditSolidSvgComponent } from '../../../svg-icons/edit-solid-svg/edit-solid-svg.component';

@Directive({
	selector: '[editSvgIconButton]',
	host: { 'data-cy': 'edit-svg-icon-button', class: 'mat-raised-button primary-button gap-1' },
})
export class EditSvgIconButtonDirective implements OnInit, OnDestroy {
	elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	viewContainerRef = inject(ViewContainerRef);
	document = inject(DOCUMENT);

	/** Initial label text, or the default label for an empty button. */
	protected originalText: WritableSignal<string> = signal('');
	private readonly injector: Injector = inject(Injector);
	private iconComponentRef: ComponentRef<EditSolidSvgComponent> | null = null;

	ngOnInit(): void {
		afterNextRender(
			{
				mixedReadWrite: () => {
					const host: HTMLElement = this.elementRef.nativeElement;
					this.originalText.set(host.textContent?.trim() || 'Edit');
					this.updateContent();
				},
			},
			{ injector: this.injector },
		);
	}

	ngOnDestroy(): void {
		this.iconComponentRef?.destroy();
	}

	private updateContent(): void {
		this.iconComponentRef = mountEditSolidSvgIcon(
			this.viewContainerRef,
			this.document,
			this.elementRef.nativeElement,
			this.originalText(),
			this.iconComponentRef,
		);
	}
}
