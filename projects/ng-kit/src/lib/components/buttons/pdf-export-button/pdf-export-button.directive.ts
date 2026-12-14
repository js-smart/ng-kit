import { Directive } from '@angular/core';
import { BaseButtonDirective } from '../base-button/base-button.directive';

@Directive({
	selector: '[pdfExportButton]',
	host: { style: 'margin-left: 20px; width: 100px; color: white; background-color: #a3071b; border-radius: 24px;' },
})
export class PdfExportButtonDirective extends BaseButtonDirective {}
