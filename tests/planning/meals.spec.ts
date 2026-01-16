import { test, expect } from '@playwright/test';

async function setupUserWithTrip(page: any, testId: string) {
    await page.goto('/register');
    await page.fill('input[type="email"]', `${testId}@test.com`);
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    if (await page.locator('text=Let\'s set up').isVisible({ timeout: 5000 }).catch(() => false)) {
        await page.fill('input[placeholder*="call you"]', 'Test User');
        await page.click('text=Continue');
    }

    await expect(page).toHaveURL(/.*\/onboarding\/family/, { timeout: 15000 });
    await page.click('text=Create a Family');
    await page.fill('input[placeholder*="Smiths"]', `${testId} Family`);
    await page.click('text=Create Family');

    await expect(page).toHaveURL(/.*\/onboarding\/trip/, { timeout: 10000 });
    await page.fill('input[name="name"]', 'Meals Trip');
    await page.fill('input[name="location"]', 'Italy');
    await page.fill('input[name="startDate"]', '2026-07-01');
    await page.fill('input[name="endDate"]', '2026-07-07');
    await page.click('text=Start Planning');

    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 15000 });
}

test.describe('Meal Planning', () => {
    test('should allow creating a meal plan', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `meal_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // Ensure page is loaded
        await expect(page.getByTestId('tab-schedule')).toBeVisible({ timeout: 20000 });

        // Switch to Meals tab
        await page.click('data-testid=tab-meals');

        // Wait for the Meals header to appear to ensure tab switched
        await expect(page.locator('text=Meal Planner')).toBeVisible({ timeout: 10000 });

        // Wait for the Meals header to appear to ensure tab switched
        await expect(page.locator('h2', { hasText: 'Meal Planner' })).toBeVisible({ timeout: 10000 });

        // Add Meal
        await page.click('button:has-text("Plan Meal")');
        await page.fill('input[placeholder*="e.g. Tacos"]', 'Pizza Night');

        // Select Dinner (default)
        // Add cook (Me)
        const meButton = page.locator('button', { hasText: 'Test' }).first();
        if (await meButton.isVisible()) {
            await meButton.click();
        }

        await page.click('text=Save Meal');

        // Verify
        await expect(page.locator('text=Pizza Night')).toBeVisible();
        // Use span to avoid matching the select option
        await expect(page.locator('span', { hasText: 'Dinner' }).first()).toBeVisible();

        // Add another meal - Dining Out
        await page.click('text=Plan Meal');
        await page.fill('input[placeholder*="e.g. Tacos"]', 'Fancy Lunch');
        await page.selectOption('select', 'Lunch');
        await page.check('text=We are dining out');
        await page.fill('input[placeholder*="Where"]', 'Luigi\'s Trattoria');
        await page.click('text=Save Meal');

        // Verify
        await expect(page.locator('text=Fancy Lunch')).toBeVisible();
        await expect(page.locator('text=DINING OUT')).toBeVisible();
        await expect(page.locator('text=Luigi\'s Trattoria')).toBeVisible();
    });
});
