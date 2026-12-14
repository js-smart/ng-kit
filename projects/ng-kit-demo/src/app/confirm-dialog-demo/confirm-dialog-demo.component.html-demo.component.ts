import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent, type ConfirmDialogData, PrimaryButtonDirective } from '@js-smart/ng-kit';

@Component({
	selector: 'ng-kit-confirm-dialog-demo',
	templateUrl: './confirm-dialog-demo.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [PrimaryButtonDirective, MatButton],
})
export class ConfirmDialogDemoComponent {
	dialog = inject(MatDialog);
	confirmStatus = signal('');
	confirm(): void {
		const ref = this.dialog.open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
			disableClose: false,
			data: {
				title: 'Confirm',
				message: 'Are you sure you want to do this?',
			},
		});

		ref.afterClosed().subscribe((status: boolean | undefined): void => {
			this.confirmStatus.set(status === true ? 'Confirmed' : 'Canceled');
		});
	}
}
