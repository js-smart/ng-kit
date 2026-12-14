import { Directive, input } from '@angular/core';
import { BaseButtonDirective } from '../base-button/base-button.directive';

@Directive({
	selector: '[searchButton]',
	host: { class: 'btn-primary primary-button' },
})
export class SearchButtonDirective extends BaseButtonDirective {
	override icon = input<string>('search');
	override loadingLabel = input<string>('Searching...');
}
