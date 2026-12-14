import { Directive } from '@angular/core';
import { BaseButtonDirective } from '../base-button/base-button.directive';

@Directive({
	selector: '[excelExportButton]',
	host: { style: 'margin-left: 20px; margin-right: 20px; width: 100px; color: white; background-color: darkgreen; border-radius: 24px;' },
})
export class ExcelExportButtonDirective extends BaseButtonDirective {}
