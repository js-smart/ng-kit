import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { ThemePalette } from '@angular/material/core';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

@Component({
	selector: 'spinner,lib-spinner',
	imports: [MatProgressSpinner],
	templateUrl: './spinner.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
	styleUrls: ['./spinner.component.scss'],
})
export class SpinnerComponent {
	/**
	 * Use the Bootstrap spinner. Defaults to `true`.
	 */
	bootstrapSpinner = input(true);

	/**
	 * Diameter of the Angular Material spinner
	 */
	diameter = input(50);

	/**
	 * Color of the Angular Material spinner with Material 2 themes.
	 */
	color = input<ThemePalette>('primary');

	/**
	 *  Stroke Width of the Angular Material spinner
	 */
	strokeWidth = input(5);

	/** Loading message for assistive technology. */
	label = input<string>('Loading…');
}
