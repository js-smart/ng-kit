import { Directive, input } from '@angular/core';
import { BaseButtonDirective } from '../base-button/base-button.directive';

@Directive({
	selector: '[viewPrimaryButton]',
	host: { class: 'btn-primary primary-button' },
})
export class ViewPrimaryButtonDirective extends BaseButtonDirective {
	override icon = input<string>('visibility');
}
