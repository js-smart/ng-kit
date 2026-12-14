import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDivider } from '@angular/material/divider';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';

@Component({
	selector: 'app-confirm-dialog',
	imports: [MatButton, MatDivider, MatDialogActions, MatDialogContent, MatDialogTitle],
	template: `
		<h2 mat-dialog-title style="text-align: center">{{ title }}</h2>

		<mat-divider></mat-divider>
		<div mat-dialog-content style="margin: 20px">
			<p>{{ message }}</p>
		</div>

		<div align="end" class="modal-footer" mat-dialog-actions>
			<button (click)="onDismiss()" matButton="elevated" type="button">{{ data.cancelLabel ?? 'No' }}</button>
			<button (click)="onConfirm()" class="primary-button" matButton="elevated" type="button">{{ data.confirmLabel ?? 'Yes' }}</button>
		</div>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
	/** Visible dialog title. */
	title: string;
	/** Visible confirmation message. */
	message: string;

	/** Constructor injection preserves the public super(data, dialogRef) call used by subclasses. */
	constructor(
		@Inject(MAT_DIALOG_DATA) public data: ConfirmDialogData,
		public dialogRef: MatDialogRef<ConfirmDialogComponent>,
	) {
		this.title = data.title;
		this.message = data.message;
	}

	/** Closes the dialog with a false result. */
	onDismiss(): void {
		this.dialogRef.close(false);
	}

	/** Closes the dialog with a true result. */
	onConfirm(): void {
		this.dialogRef.close(true);
	}
}

/**
 * Data for a confirmation dialog.
 */
export interface ConfirmDialogData {
	/** Visible title and accessible name of the dialog. */
	title: string;
	/** Question or action the user is asked to confirm. */
	message: string;
	/** Label for the cancel button. Defaults to No. */
	cancelLabel?: string;
	/** Label for the confirmation button. Defaults to Yes. */
	confirmLabel?: string;
}
