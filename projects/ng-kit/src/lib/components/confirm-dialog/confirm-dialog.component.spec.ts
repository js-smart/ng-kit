/// <reference types="vitest/globals" />
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ConfirmDialogComponent, type ConfirmDialogData } from './confirm-dialog.component';

describe('ConfirmDialogComponent', (): void => {
	it('uses the configured action labels and returns the corresponding boolean', (): void => {
		const data: ConfirmDialogData = {
			title: 'Delete record?',
			message: 'This will delete the selected record.',
			cancelLabel: 'Keep record',
			confirmLabel: 'Delete record',
		};
		const close: ReturnType<typeof vi.fn> = vi.fn();
		TestBed.configureTestingModule({
			providers: [
				{ provide: MAT_DIALOG_DATA, useValue: data },
				{ provide: MatDialogRef, useValue: { close } },
			],
		});
		const fixture: ComponentFixture<ConfirmDialogComponent> = TestBed.createComponent(ConfirmDialogComponent);
		fixture.detectChanges();
		const element: HTMLElement = fixture.nativeElement;
		const buttons: NodeListOf<HTMLButtonElement> = element.querySelectorAll('button');
		expect(Array.from(buttons, (button: HTMLButtonElement): string | undefined => button.textContent?.trim())).toEqual([
			'Keep record',
			'Delete record',
		]);

		buttons[0].click();
		buttons[1].click();
		expect(close.mock.calls).toEqual([[false], [true]]);
	});
});
