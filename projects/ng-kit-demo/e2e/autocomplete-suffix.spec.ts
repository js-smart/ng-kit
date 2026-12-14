import { expect, test } from '@playwright/test';

for (const [index, placement] of ['projected', 'automatic'].entries()) {
	test(`selects and clears a value with ${placement} suffix placement`, async ({ page }) => {
		await page.goto('/autocomplete-suffix-demo');
		const form = page.locator('form').nth(index);
		await form.getByRole('button', { name: 'Open options' }).click();
		await page.getByRole('option', { name: 'Boston' }).click();
		await expect(form.getByRole('combobox')).toHaveValue('Boston');
		await form.getByRole('button', { name: 'Clear value' }).click();
		await expect(form.getByRole('combobox')).toHaveValue('');
		await expect(form.getByRole('button', { name: 'Clear value' })).toBeHidden();
	});
}

test('applies Material icon suffix styling to bare placement', async ({ page }): Promise<void> => {
	await page.goto('/autocomplete-suffix-demo');
	const form = page.locator('form').nth(1);
	const suffix = form.locator('.mat-mdc-form-field-icon-suffix');
	await expect(suffix.getByRole('button', { name: 'Open options' })).toBeVisible();
	await expect(suffix).toHaveCSS('align-self', 'center');
	await expect(suffix).toHaveCSS('padding-left', '4px');
	await expect(suffix).toHaveCSS('z-index', '1');
});
