import { ChangeDetectionStrategy, Component, effect, input, linkedSignal, output } from '@angular/core';

export type AlertType = 'info' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'dark' | 'light';

/**
 * Boostrap Alert component that can be used to alert messages to the user
 *
 * @author Pavan Kumar Jadda
 * @since 12.0.0
 */
@Component({
	selector: 'lib-alert, alert',
	templateUrl: './alert.component.html',
	styleUrls: ['./alert.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertComponent {
	/**
	 * Type of the BootStrap Alert. Following values are supported. See BootStrap docs for more information
	 */
	type = input<AlertType>('info');

	/**
	 *  Is alert visible or open
	 */
	isOpen = input(true);

	/**
	 *  Writable signal for isOpen
	 */
	open = linkedSignal((): boolean => this.isOpen());

	/**
	 * If set, displays an inline “Close” button
	 */
	dismissible = input(true);

	/** Accessible name of the close button. */
	closeLabel = input('Close');

	/**
	 * If set, dismisses the alert after Dismiss Timeout
	 */
	dismissOnTimeout = input(true);

	/**
	 * Number in milliseconds, after which alert will be closed. Default value is 5000 ms
	 */
	dismissTimeout = input(5000);

	/**
	 * Additional classes to be added to the alert. This can be used to add custom styles to the alert
	 */
	class = input('');

	/**
	 * Emits when the alert is closed.
	 */
	closed = output<void>();

	constructor() {
		effect((onCleanup): void => {
			if (!this.open() || !this.dismissOnTimeout()) {
				return;
			}

			const timeout: ReturnType<typeof setTimeout> = setTimeout((): void => this.closeAlert(), this.dismissTimeout());
			onCleanup((): void => clearTimeout(timeout));
		});
	}

	/**
	 * Closes the alert and emits `closed` when the alert is open.
	 *
	 * @author Pavan Kumar Jadda
	 * @since 12.0.0
	 */
	closeAlert(): void {
		if (!this.open()) {
			return;
		}
		this.open.set(false);
		this.closed.emit();
	}
}
