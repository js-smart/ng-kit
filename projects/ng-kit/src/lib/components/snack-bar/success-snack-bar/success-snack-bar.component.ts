import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SnackBarContentComponent } from '../snack-bar-content.component';

@Component({
	selector: 'app-success-snack-bar',
	imports: [SnackBarContentComponent],
	template: `<ng-kit-snack-bar-content class="app-flex-center success-snackbar" icon="check_circle" />`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuccessSnackBarComponent {}
