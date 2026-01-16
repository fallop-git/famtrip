import { test, expect } from '@playwright/test';

test.describe('Trip Creation', () => {
    let adminEmail = '';

    test.beforeAll(async ({ browser }) => {
        // We can optionally setup a family here, or do it inside the test
    });

    test('should allow user to create a new trip and see it on dashboard', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const timestamp = new Date().getTime();
        adminEmail = `trip_creator_${timestamp}@example.com`;

        // 1. Register & Create Family
        await page.goto('/register');
        await page.fill('input[type="email"]', adminEmail);
        await page.fill('input[type="password"]', 'Password123!');
        await page.click('button[type="submit"]');
        await expect(page).toHaveURL(/.*\/dashboard/);

        await page.click('text=Create a Family');
        await page.fill('input[name="familyName"]', 'Travel Bugs');
        await page.click('button[type="submit"]');

        // 2. Navigate to New Trip Page
        // Assuming there is a "+ New Trip" button on dashboard (dashboard/page.tsx has it)
        await page.click('text=+ New Trip');
        await expect(page).toHaveURL(/.*\/trip\/new/);

        // 3. Fill Trip Form
        const tripName = 'Summer Vacation 2026';
        const location = 'Hawaii';

        await page.fill('input[name="name"]', tripName);
        await page.fill('input[name="location"]', location);

        // Date handling can be tricky with native inputs, fill usually works if format is YYYY-MM-DD
        await page.fill('input[name="startDate"]', '2026-06-01');
        await page.fill('input[name="endDate"]', '2026-06-10');

        await page.click('button[type="submit"]');

        // 4. Verify Redirect & Dashboard Display
        await expect(page).toHaveURL(/.*\/dashboard/);

        // Check if trip card exists
        await expect(page.locator(`text=${tripName}`)).toBeVisible();
        await expect(page.locator(`text=${location}`)).toBeVisible();
    });
});
