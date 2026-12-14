import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

@Component({
	selector: 'autocomplete-clear-button',
	standalone: true,
	imports: [MatIconButton, MatIcon],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			mat-icon-button
			type="button"
			[disabled]="disabled()"
			aria-label="Clear value"
			style="padding: 0 !important; width: 32px; height: 32px;"
			(click)="clicked.emit($event)">
			<mat-icon>close</mat-icon>
		</button>
	`,
})
export class AutocompleteClearButtonComponent {
	/** Disable interaction when the input is unavailable. */
	readonly disabled = input(false);
	/** Native click from the suffix action. */
	readonly clicked = output<MouseEvent>();
}
