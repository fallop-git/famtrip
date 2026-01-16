import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
    test('should display dashboard for user with family', async ({ page }) => {
        const timestamp = new Date().getTime();
        const email = `dashboard_${timestamp}@example.com`;
        const password = 'Password123!';

        // 1. Register
        await page.goto('/register');
        await page.fill('input[type="email"]', email);
        await page.fill('input[type="password"]', password);
        await page.click('button[type="submit"]');

        // 2. Create Family (to get to dashboard)
        await page.click('text=Create a Family');
        await page.fill('input[name="familyName"]', 'Dashboard Family');
        await page.click('button[type="submit"]');

        // 3. Verify Dashboard
        await expect(page).toHaveURL(/.*\/dashboard/);
        await expect(page.locator('text=Dashboard')).toBeVisible();
        await expect(page.locator('text=My Trips')).toBeVisible();

        // 4. Verify Empty State or Create Trip button
        // exact text depends on implementation, but usually "Create Trip" or "Plan a New Trip"
        await expect(page.locator('text=Create New Trip')).toBeVisible();
    });
});
