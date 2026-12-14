import { expect, test } from '@playwright/test';

test('has demo title and export button', async ({ page }) => {
	await page.goto('/ngx-print-demo');
	await expect(page.getByRole('heading', { name: 'NGX Print Directive Demo' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Export to PDF' })).toBeVisible();
});

test('has table with expected columns', async ({ page }) => {
	await page.goto('/ngx-print-demo');
	await expect(page.getByRole('columnheader', { name: 'Name' })).toBeVisible();
	await expect(page.getByRole('columnheader', { name: 'Email' })).toBeVisible();
	await expect(page.getByRole('columnheader', { name: 'Phone' })).toBeVisible();
	await expect(page.getByRole('columnheader', { name: 'Website' })).toBeVisible();
});

test('table loads data', async ({ page }) => {
	await page.goto('/ngx-print-demo');
	// Wait for data from API (jsonplaceholder)
	await expect(page.locator('table mat-row').first()).toBeVisible({ timeout: 10000 });
});

test('prints every row in a separate window and restores the original page', async ({ page }) => {
	await page.route('**/users', (route) =>
		route.fulfill({
			json: Array.from({ length: 12 }, (_, id) => ({
				id,
				name: 'User ' + id,
				email: 'user@example.org',
				phone: '123',
				website: 'example.org',
			})),
		}),
	);
	await page.addInitScript(() => {
		const open = window.open.bind(window);
		window.open = (...args: Parameters<typeof open>): Window | null => {
			const popup: Window | null = open(...args);
			if (popup) {
				popup.print = (): void => {
					popup.document.body.dataset['printed'] = 'yes';
				};
			}
			return popup;
		};
	});
	await page.goto('/ngx-print-demo');
	await expect(page.locator('#print_id mat-row')).toHaveCount(5);
	const preview = page.waitForEvent('popup');
	await page.getByRole('button', { name: 'Export to PDF' }).click();
	const popup = await preview;
	await expect(popup.locator('body')).toHaveAttribute('data-printed', 'yes');
	await expect(popup.locator('#print_id mat-row')).toHaveCount(12);
	await expect(page.locator('#print_id mat-row')).toHaveCount(5);
	await expect(page.locator('#mat-paginator')).toBeVisible();
	await popup.close();
});
