import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SnackBarContentComponent } from '../snack-bar-content.component';

@Component({
	selector: 'app-error-snack-bar',
	imports: [SnackBarContentComponent],
	template: `<ng-kit-snack-bar-content class="app-flex-center error-snackbar" icon="error" />`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorSnackBarComponent {}
