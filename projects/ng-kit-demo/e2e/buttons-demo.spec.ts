import { expect, test } from '@playwright/test';

test('has all buttons', async ({ page }) => {
	await page.goto('/buttons-demo');
	await expect(page.locator('[data-cy=primary-button]', { hasText: 'Primary Button' })).toBeVisible();
	await expect(page.locator('[data-cy=save-primary-button]')).toBeVisible();
	await expect(page.locator('[data-cy=view-button]')).toBeVisible();
	await expect(page.locator('[data-cy=edit-button]')).toBeVisible();
	await expect(page.locator('[data-cy=edit-svg-icon-button]').first()).toBeVisible();
	await expect(page.locator('[data-cy=edit-bs-button]')).toBeVisible();
	await expect(page.locator('[data-cy=bs-link-button]')).toBeVisible();
	await expect(page.locator('[data-cy=success-button]')).toBeVisible();
	await expect(page.locator('[data-cy=delete-button]')).toBeVisible();
	await expect(page.locator('[data-cy=manage-button]')).toBeVisible();
	await expect(page.locator('[data-cy=search-button]', { hasText: 'Search' })).toBeVisible();
	await expect(page.locator('[data-cy=pdf-export-button]')).toBeVisible();
	await expect(page.locator('[data-cy=excel-export-button]')).toBeVisible();
});

test('has progress states', async ({ page }) => {
	await page.goto('/buttons-demo');

	await page.locator('[data-cy=success-button]').click();
	await expect(page.getByText('Updating...').first()).toBeVisible();
	await expect(page.getByText('Deleting...').first()).toBeVisible();
	await expect(page.getByText('Saving...').first()).toBeVisible();
});

test('keeps Material focus and touch targets when adding button content', async ({ page }) => {
	await page.goto('/buttons-demo');

	for (const id of ['primary-button', 'edit-bs-button', 'edit-svg-icon-button']) {
		const button = page.getByTestId(id);
		await expect(button.locator('.mdc-button__label')).toBeAttached();
		await expect(button.locator('.mat-focus-indicator')).toBeAttached();
		await expect(button.locator('.mat-mdc-button-touch-target')).toBeAttached();
	}

	await expect(page.getByTestId('primary-button')).toHaveAccessibleName('Primary Button');
});
