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
    await page.fill('input[name="name"]', 'UX Trip');
    await page.fill('input[name="location"]', 'Test City');
    await page.fill('input[name="startDate"]', '2026-07-01');
    await page.fill('input[name="endDate"]', '2026-07-07');
    await page.click('text=Start Planning');

    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 15000 });
}

test.describe('Smart UX Defaults', () => {
    test.beforeEach(async ({ page }) => {
        // Set fixed time to Morning (09:00) to test Breakfast default
        await page.clock.install({ time: new Date('2026-06-01T09:00:00') });
    });

    test('should auto-select Breakfast in morning', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        await page.clock.install({ time: new Date('2026-06-01T09:00:00') }); // 9 AM

        const testId = `ux_${Date.now()}`;
        await setupUserWithTrip(page, testId);

        // Meal Default Test
        await page.click('data-testid=tab-meals');
        await page.click('button:has-text("Plan Meal")');

        // Should default to Breakfast
        await expect(page.locator('select')).toHaveValue('Breakfast');
    });

    test('should auto-update travel end date/time', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `ux_travel_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // Travel Default Test
        await page.click('data-testid=tab-travel');
        await page.click('data-testid=add-travel-btn');

        // Change Start Time to 10:00
        // Default start is 12:00, default end 14:00 (+2h)
        // If we type 10:00, end should become 12:00
        const inputs = page.locator('input[type="time"]');
        const startInput = inputs.first();
        const endInput = inputs.last();

        await startInput.fill('10:00');
        await expect(endInput).toHaveValue('12:00');

        // Change date
        // Note: Default date is from trip start (2026-07-01)
        const dateInputs = page.locator('input[type="date"]');
        const startDateInput = dateInputs.first();
        const endDateInput = dateInputs.last();

        await startDateInput.fill('2026-07-05');
        await expect(endDateInput).toHaveValue('2026-07-05');
    });
});
