import { Directive, input } from '@angular/core';
import { BaseButtonDirective } from '../base-button/base-button.directive';

@Directive({
	selector: '[manageButton]',
	host: { class: 'mr-3 secondary-button' },
})
export class ManageButtonDirective extends BaseButtonDirective {
	override icon = input<string>('settings');
}
