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
    await page.fill('input[name="name"]', 'Travel Trip');
    await page.fill('input[name="location"]', 'London');
    await page.fill('input[name="startDate"]', '2026-07-01');
    await page.fill('input[name="endDate"]', '2026-07-07');
    await page.click('text=Start Planning');

    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 15000 });
}

test.describe('Travel Details', () => {
    test('should allow adding travel details', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `travel_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // Ensure page loaded
        await expect(page.getByTestId('tab-schedule')).toBeVisible({ timeout: 10000 });

        // Switch to Travel tab
        await page.click('data-testid=tab-travel');

        // Add Flight
        // Wait for the button (Add Details)
        await page.click('data-testid=add-travel-btn');

        // Modal should appear
        await expect(page.locator('text=Add Travel Detail')).toBeVisible();

        // Fill Flight details
        await page.fill('input[placeholder*="Flight to Rome"]', 'Flight to LHR');
        await page.fill('input[placeholder*="Optional"]', 'BA123'); // Reference

        await page.click('text=Save');

        // Wait for modal to close
        await expect(page.locator('text=Add Travel Detail')).not.toBeVisible();

        // Verify Flight
        await expect(page.locator('text=Flight to LHR')).toBeVisible({ timeout: 10000 });
        await expect(page.locator('text=BA123')).toBeVisible();
        await expect(page.locator('text=FLIGHT')).toBeVisible(); // Type badge

        // Add Hotel
        await page.click('data-testid=add-travel-btn');
        await page.click('text=Stay'); // Type button
        await page.fill('input[placeholder*="Hotel"]', 'The Ritz');
        await page.fill('input[placeholder*="Address"]', 'Piccadilly');
        await page.click('text=Save');

        // Verify Hotel
        await expect(page.locator('text=The Ritz')).toBeVisible();
        await expect(page.locator('text=Piccadilly')).toBeVisible();
    });
});
