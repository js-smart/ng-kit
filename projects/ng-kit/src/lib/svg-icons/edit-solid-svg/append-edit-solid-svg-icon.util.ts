import { ComponentRef, ViewContainerRef } from '@angular/core';
import { EditSolidSvgComponent } from './edit-solid-svg.component';

/**
 * Inserts {@link EditSolidSvgComponent} before the host label and supplies a fallback label for empty hosts.
 * Destroys any previously mounted icon component reference.
 */
export function mountEditSolidSvgIcon(
	viewContainerRef: ViewContainerRef,
	document: Document,
	host: HTMLElement,
	fallbackLabel: string,
	iconComponentRef: ComponentRef<EditSolidSvgComponent> | null,
): ComponentRef<EditSolidSvgComponent> {
	iconComponentRef?.destroy();

	const materialLabel: Element | undefined = Array.from(host.children).find((child) => child.classList.contains('mdc-button__label'));
	const labelContainer: Element = materialLabel ?? host;
	if (!labelContainer.hasChildNodes()) {
		labelContainer.appendChild(document.createTextNode(fallbackLabel));
	}

	const componentRef: ComponentRef<EditSolidSvgComponent> = viewContainerRef.createComponent(EditSolidSvgComponent);
	host.insertBefore(componentRef.location.nativeElement, materialLabel ?? host.firstChild);
	return componentRef;
}
