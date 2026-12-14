import { expect, test } from '@playwright/test';

test('has confirm button', async ({ page }) => {
	await page.goto('/confirm-dialog-demo');
	await expect(page.getByRole('button', { name: 'Click to Confirm' })).toBeVisible();
});

test('opens confirm dialog and shows Confirm status on Yes', async ({ page }) => {
	await page.goto('/confirm-dialog-demo');
	await page.getByRole('button', { name: 'Click to Confirm' }).click();

	const dialog = page.getByRole('dialog', { name: 'Confirm', exact: true });
	await expect(dialog.getByText('Are you sure you want to do this?')).toBeVisible();
	await expect(dialog.getByRole('heading', { name: 'Confirm', exact: true })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'Yes' })).toBeVisible();
	await expect(dialog.getByRole('button', { name: 'No' })).toBeVisible();

	await dialog.getByRole('button', { name: 'Yes' }).click();
	await expect(dialog).toBeHidden();
	await expect(page.getByText('Confirm Status:Confirmed')).toBeVisible();
});

test('opens confirm dialog and shows Canceled status on No', async ({ page }) => {
	await page.goto('/confirm-dialog-demo');
	await page.getByRole('button', { name: 'Click to Confirm' }).click();

	await expect(page.getByText('Are you sure you want to do this?')).toBeVisible();
	await page.getByRole('button', { name: 'No' }).click();
	await expect(page.getByText('Are you sure you want to do this?')).toBeHidden();
	await expect(page.getByText('Confirm Status:Canceled')).toBeVisible();
});

test('dismisses the dialog on Escape and reports cancellation', async ({ page }): Promise<void> => {
	await page.goto('/confirm-dialog-demo');
	await page.getByRole('button', { name: 'Click to Confirm' }).click();
	const dialog = page.getByRole('dialog', { name: 'Confirm' });
	await expect(dialog).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(page.getByText('Confirm Status:Canceled')).toBeVisible();
});

test('has open in stackblitz button', async ({ page }) => {
	// The StackBlitz launcher moved to the gallery card header (Examples tab).
	await page.goto('/confirm-dialog#examples');
	await expect(page.getByRole('button', { name: 'Open in StackBlitz' })).toBeVisible();
});
