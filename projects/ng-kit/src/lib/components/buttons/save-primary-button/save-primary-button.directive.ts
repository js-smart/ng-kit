import { Directive, input } from '@angular/core';
import { BaseButtonDirective } from '../base-button/base-button.directive';

@Directive({
	selector: '[savePrimaryButton]',
	host: { class: 'btn-primary primary-button' },
})
export class SavePrimaryButtonDirective extends BaseButtonDirective {
	override icon = input<string>('save');
	override loadingLabel = input<string>('Saving...');
}
