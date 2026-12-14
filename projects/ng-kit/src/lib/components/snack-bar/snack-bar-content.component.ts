import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MAT_SNACK_BAR_DATA, MatSnackBarRef } from '@angular/material/snack-bar';

export interface SnackBarContentData {
	message: string;
	closeLabel: string;
}

@Component({
	selector: 'ng-kit-snack-bar-content',
	imports: [MatIconButton, MatIcon],
	template: `
		<mat-icon class="status-icon">{{ icon() }}</mat-icon>
		<span class="message">{{ data.message }}</span>
		<button matIconButton type="button" (click)="close()" [attr.aria-label]="data.closeLabel">
			<mat-icon>close</mat-icon>
		</button>
	`,
	styles: `
		:host {
			display: flex;
			align-items: center;
			gap: 0.5rem;
		}

		.status-icon {
			flex: none;
		}

		.message {
			flex: 1;
			overflow-wrap: anywhere;
		}

		button {
			flex: none;
			color: var(--mat-snack-bar-button-color, currentColor);
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SnackBarContentComponent {
	readonly icon = input.required<string>();
	protected readonly data: SnackBarContentData = inject<SnackBarContentData>(MAT_SNACK_BAR_DATA);
	private readonly snackBarRef: MatSnackBarRef<unknown> = inject(MatSnackBarRef);

	protected close(): void {
		this.snackBarRef.dismissWithAction();
	}
}
