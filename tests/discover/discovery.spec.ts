import { test, expect } from '@playwright/test';

/**
 * Helper: Complete full onboarding flow (profile → family → trip)
 * Returns page ready for testing
 */
async function completeOnboarding(page: any, testId: string) {
    // Register
    await page.goto('/register');
    await page.fill('input[type="email"]', `${testId}@test.com`);
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    // Profile onboarding (may redirect here for new users)
    if (await page.locator('text=Let\'s set up your profile').isVisible({ timeout: 3000 }).catch(() => false)) {
        await page.fill('input[placeholder*="call you"]', 'Test User');
        await page.click('text=Continue');
    }

    // Family onboarding
    await expect(page).toHaveURL(/.*\/onboarding\/family/, { timeout: 10000 });
    await page.click('text=Create a Family');
    await page.fill('input[placeholder*="Smiths"]', `${testId} Family`);
    await page.click('text=Create Family');

    // Trip onboarding - use dates in the future
    await expect(page).toHaveURL(/.*\/onboarding\/trip/, { timeout: 10000 });
    await page.fill('input[name="name"]', 'Test Trip');
    await page.fill('input[name="location"]', 'Wellington');
    await page.fill('input[name="startDate"]', '2026-05-01');
    await page.fill('input[name="endDate"]', '2026-05-05');
    await page.click('text=Start Planning');

    // Should land on trip page
    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 10000 });
}

test.describe('Activity Discovery', () => {
    test('should display discovery page with filters and activity cards', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `discover_${Date.now()}`;

        await completeOnboarding(page, testId);

        // Navigate to Discover via bottom nav
        await page.click('[href="/discover"]');
        await expect(page).toHaveURL(/.*\/discover/);

        // Verify page title
        await expect(page.locator('text=Discover Activities')).toBeVisible({ timeout: 10000 });

        // Filter chips should be visible
        await expect(page.locator('button:has-text("Outdoor")')).toBeVisible({ timeout: 5000 });

        // Activity cards should load (wait longer for API)
        await expect(page.locator('[data-testid="activity-card"]').first()).toBeVisible({ timeout: 15000 });
    });

    test('should open add to itinerary modal when clicking button', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `modal_${Date.now()}`;

        await completeOnboarding(page, testId);
        await page.goto('/discover');

        // Wait for cards to load
        await expect(page.locator('[data-testid="activity-card"]').first()).toBeVisible({ timeout: 15000 });

        // Click "Add to Itinerary" button on first card
        await page.locator('[data-testid="activity-card"]').first().locator('button:has-text("Add to Itinerary")').click();

        // Modal should appear
        await expect(page.locator('h3:has-text("Add to Itinerary")')).toBeVisible({ timeout: 5000 });

        // Day selector should be visible
        await expect(page.locator('text=Select Day')).toBeVisible();

        // Schedule and Save as Idea buttons should exist
        await expect(page.locator('button:has-text("Schedule for")')).toBeVisible();
        await expect(page.locator('button:has-text("Save as Idea")')).toBeVisible();
    });

    test('should pre-select day when navigating with ?day= parameter', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `dayinfer_${Date.now()}`;

        await completeOnboarding(page, testId);

        // Navigate to Discover with day param
        await page.goto('/discover?day=2026-05-03');

        // Wait for activities
        await expect(page.locator('[data-testid="activity-card"]').first()).toBeVisible({ timeout: 15000 });

        // Click add to itinerary on first card
        await page.locator('[data-testid="activity-card"]').first().locator('button:has-text("Add to Itinerary")').click();

        // Modal should show May 3 pre-selected in the schedule button
        // Modal should show May 3 pre-selected in the schedule button
        await expect(page.locator('button:has-text("Schedule for")')).toContainText('May');
        await expect(page.locator('button:has-text("Schedule for")')).toContainText('3');
    });

    test('should save activity as idea', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `idea_${Date.now()}`;

        await completeOnboarding(page, testId);
        await page.goto('/discover');

        // Wait for cards
        await expect(page.locator('[data-testid="activity-card"]').first()).toBeVisible({ timeout: 15000 });

        // Open modal
        await page.locator('[data-testid="activity-card"]').first().locator('button:has-text("Add to Itinerary")').click();
        await expect(page.locator('h3:has-text("Add to Itinerary")')).toBeVisible();

        // Handle alert dialogs
        // Click save as idea and wait for dialog
        // Note: page.on('dialog') must be set up before the action that triggers it
        const dialogPromise = page.waitForEvent('dialog');
        await page.click('button:has-text("Save as Idea")');
        const dialog = await dialogPromise;
        expect(dialog.message()).toContain('Ideas');
        await dialog.dismiss();

        // Should stay on discover page (no navigation)
        await expect(page).toHaveURL(/.*\/discover/);
    });

    test('should filter activities when clicking category chips', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `filter_${Date.now()}`;

        await completeOnboarding(page, testId);
        await page.goto('/discover');

        // Wait for cards
        await expect(page.locator('[data-testid="activity-card"]').first()).toBeVisible({ timeout: 15000 });

        // Click Outdoor filter
        await page.click('button:has-text("Outdoor")');

        // Should still show cards (filtered)
        await page.waitForTimeout(500); // Brief wait for filter to apply
        await expect(page.locator('[data-testid="activity-card"]').first()).toBeVisible();
    });
});
