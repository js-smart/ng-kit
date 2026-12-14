import { inject, Injectable, type Type } from '@angular/core';
import {
	MatSnackBar,
	type MatSnackBarConfig,
	type MatSnackBarHorizontalPosition,
	type MatSnackBarVerticalPosition,
} from '@angular/material/snack-bar';
import { ErrorSnackBarComponent } from '../components/snack-bar/error-snack-bar/error-snack-bar.component';
import type { SnackBarContentData } from '../components/snack-bar/snack-bar-content.component';
import { SuccessSnackBarComponent } from '../components/snack-bar/success-snack-bar/success-snack-bar.component';

@Injectable({
	providedIn: 'root',
})
export class MatSnackBarService {
	snackBar = inject(MatSnackBar);
	/**
	 * Duration (in milliseconds) of the Snack Bar to be open. Defaults to 5 seconds (5000 milliseconds)
	 */
	duration = 5000;

	/**
	 * Horizontal Position of the MatSnackBar. Defaults to right side
	 */
	horizontalPosition: MatSnackBarHorizontalPosition = 'right';

	/**
	 * Vertical Position of the MatSnackBar. Defaults to top of the page
	 */
	verticalPosition: MatSnackBarVerticalPosition = 'top';

	/**
	 * Opens Success Snack Bar
	 *
	 * @param message Message to display on Snack Bar
	 * @param options Options of the Snack Bar
	 *
	 * @author Pavan Kumar Jadda
	 * @since 2.2.3
	 */
	success(message: string, options?: MatSnackBarOptions): void {
		this.openThemed(SuccessSnackBarComponent, message, 'success-snackbar', options);
	}

	/**
	 * Opens Error Snack Bar
	 *
	 * @param message Message to display on Snack Bar
	 * @param options Options of the Snack Bar
	 *
	 * @author Pavan Kumar Jadda
	 * @since 2.2.3
	 */
	error(message: string, options?: MatSnackBarOptions): void {
		this.openThemed(ErrorSnackBarComponent, message, 'error-snackbar', options);
	}

	/**
	 * Opens Generic Snack Bar
	 *
	 * @param message Message to display on Snack Bar
	 * @param options Options of the Snack Bar
	 *
	 * @author Pavan Kumar Jadda
	 * @since 2.2.3
	 */
	open(message: string, options?: MatSnackBarOptions): void {
		this.snackBar.open(message, options?.closeLabel ?? 'Close', this.getConfig(options));
	}

	private openThemed(component: Type<unknown>, message: string, panelClass: string, options?: MatSnackBarOptions): void {
		const config: MatSnackBarConfig<SnackBarContentData> = {
			...this.getConfig(options, panelClass),
			data: { message, closeLabel: options?.closeLabel ?? 'Close' },
		};
		this.snackBar.openFromComponent(component, config);
	}

	private getConfig(options?: MatSnackBarOptions, defaultPanelClass?: string): MatSnackBarConfig<SnackBarContentData> {
		const panelClass: string | string[] | undefined = options?.panelClass ?? defaultPanelClass;
		return {
			duration: options?.duration ?? this.duration,
			horizontalPosition: options?.horizontalPosition ?? this.horizontalPosition,
			verticalPosition: options?.verticalPosition ?? this.verticalPosition,
			...(panelClass === undefined ? {} : { panelClass }),
		};
	}
}

/**
 * MatSnackBarOptions for Snack Bar
 *
 * Available panelClass options:
 * - 'success-snackbar': Green background (default for success)
 * - 'error-snackbar': Red background (default for error)
 * - 'light-success-snackbar': Light green background
 * - 'light-error-snackbar': Light red background
 * - 'primary-snackbar': Primary theme color
 * - 'info-snackbar': Blue background
 * - 'warning-snackbar': Yellow background
 * - Custom CSS class names for additional styling
 *
 * @author Pavan Kumar Jadda
 * @since 2.7.19
 */
export interface MatSnackBarOptions {
	/** Duration in milliseconds. Use zero to keep the snack bar open until dismissed. */
	duration?: number;
	/** Horizontal position of the overlay. */
	horizontalPosition?: MatSnackBarHorizontalPosition;
	/** Vertical position of the overlay. */
	verticalPosition?: MatSnackBarVerticalPosition;
	/** Overrides the default panel class with one or more CSS classes. */
	panelClass?: string | string[];
	/** Accessible name of the close action. Defaults to Close. */
	closeLabel?: string;
}
