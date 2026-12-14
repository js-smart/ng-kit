import { Directive, input } from '@angular/core';
import { BaseButtonDirective } from '../base-button/base-button.directive';

@Directive({
	selector: '[successButton]',
	host: { class: 'success-button' },
})
export class SuccessButtonDirective extends BaseButtonDirective {
	override icon = input<string>('save');
	override label = input<string>('Update');
	override loadingLabel = input<string>('Updating...');
}
