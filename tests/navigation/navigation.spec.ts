import { test, expect } from '@playwright/test';

/**
 * Helper to set up a user with family and trip for navigation tests
 */
async function setupUserWithTrip(page: any, testId: string) {
    await page.goto('/register');
    await page.fill('input[type="email"]', `${testId}@test.com`);
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    // Profile if needed
    if (await page.locator('text=Let\'s set up').isVisible({ timeout: 3000 }).catch(() => false)) {
        await page.fill('input[placeholder*="call you"]', 'Nav User');
        await page.click('text=Continue');
    }

    // Family
    await expect(page).toHaveURL(/.*\/onboarding\/family/, { timeout: 10000 });
    await page.click('text=Create a Family');
    await page.fill('input[placeholder*="Smiths"]', `${testId} Family`);
    await page.click('text=Create Family');

    // Trip
    await expect(page).toHaveURL(/.*\/onboarding\/trip/, { timeout: 10000 });
    await page.fill('input[name="name"]', 'Nav Test Trip');
    await page.fill('input[name="location"]', 'Wellington');
    await page.fill('input[name="startDate"]', '2026-05-01');
    await page.fill('input[name="endDate"]', '2026-05-05');
    await page.click('text=Start Planning');

    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 15000 });
}

test.describe('Trip Dropdown Navigation', () => {
    test('trip dropdown should display active trip name', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `dropdown_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // Verify dropdown shows trip name
        await expect(page.locator('text=Nav Test Trip')).toBeVisible();
    });

    test('trip dropdown should open and show trip list', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `dropdown_open_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // Click dropdown
        await page.click('button:has-text("Nav Test Trip")');

        // Should show Manage Trips and New Trip options
        await expect(page.locator('text=Manage Trips')).toBeVisible();
        await expect(page.locator('text=New Trip')).toBeVisible();
    });

    test('clicking Manage Trips should navigate to /trips', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `manage_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        await page.click('button:has-text("Nav Test Trip")');
        await page.click('text=Manage Trips');

        await expect(page).toHaveURL(/.*\/trips/);
        await expect(page.locator('text=Manage Trips')).toBeVisible();
    });

    test('clicking New Trip should navigate to /trip/new', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `new_trip_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        await page.click('button:has-text("Nav Test Trip")');
        await page.click('text=New Trip');

        await expect(page).toHaveURL(/.*\/trip\/new/);
    });

    test('profile icon should navigate to profile page', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `profile_nav_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // Click profile icon (User icon in header)
        await page.click('[aria-label="Profile"]');

        await expect(page).toHaveURL(/.*\/profile/);
    });
});

test.describe('Manage Trips Page', () => {
    test('should display active trips list', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `trips_list_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        await page.goto('/trips');

        await expect(page.locator('text=Active Trips')).toBeVisible();
        await expect(page.locator('text=Nav Test Trip')).toBeVisible();
    });

    test('should be able to archive a trip', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `archive_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        await page.goto('/trips');

        // Click archive button
        await page.click('[title="Archive"]');

        // Trip should move to archived section
        await expect(page.locator('text=Archived')).toBeVisible({ timeout: 5000 });
    });

    test('create new trip button should work', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `new_from_manage_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        await page.goto('/trips');
        await page.click('text=Create New Trip');

        await expect(page).toHaveURL(/.*\/trip\/new/);
    });
});
