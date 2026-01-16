import { test, expect } from '@playwright/test';

async function setupUserWithTrip(page: any, testId: string) {
    await page.goto('/register');
    await page.fill('input[type="email"]', `${testId}@test.com`);
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    // Profile
    if (await page.locator('text=Let\'s set up').isVisible({ timeout: 3000 }).catch(() => false)) {
        await page.fill('input[placeholder*="call you"]', 'Test User');
        await page.click('text=Continue');
    }

    // Family
    await expect(page).toHaveURL(/.*\/onboarding\/family/, { timeout: 10000 });
    await page.click('text=Create a Family');
    await page.fill('input[placeholder*="Smiths"]', `${testId} Family`);
    await page.click('text=Create Family');

    // Trip
    await expect(page).toHaveURL(/.*\/onboarding\/trip/, { timeout: 10000 });
    await page.fill('input[name="name"]', 'Japan 2026');
    await page.fill('input[name="location"]', 'Tokyo');
    await page.fill('input[name="startDate"]', '2026-04-01');
    await page.fill('input[name="endDate"]', '2026-04-10');
    await page.click('text=Start Planning');

    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 15000 });
}

test.describe('Trip Details', () => {
    test('should verify tabs and add activity flow', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `details_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // 1. Verify Header
        await expect(page.locator('h1')).toContainText('Japan 2026');

        // 2. Verify Tabs
        await expect(page.locator('button:has-text("📅 Schedule")')).toBeVisible();
        await expect(page.locator('button:has-text("💡 Ideas")')).toBeVisible();

        // 3. Switch to Ideas Tab
        await page.locator('button:has-text("💡 Ideas")').click();
        await expect(page.locator('text=No ideas yet')).toBeVisible();

        // 4. Switch back to Schedule
        await page.locator('button:has-text("📅 Schedule")').click();

        // 5. Verify Day Selector and Empty State
        await expect(page.locator('text=No activities planned')).toBeVisible();

        // 6. Navigate to Add Activity
        // Use the empty state button
        await page.click('text=Add one now');
        await expect(page).toHaveURL(/.*\/activity\/new/);

        // 7. Add Activity
        await page.fill('input[name="name"]', 'Sushi');
        await page.fill('input[name="location"]', 'Tokyo');
        await page.fill('input[name="startTime"]', '2026-04-01T12:00');
        await page.selectOption('select[name="category"]', 'food');
        await page.click('button[type="submit"]');

        // 8. Verify Itinerary updated
        await expect(page).toHaveURL(/.*\/day\//); // Redirects to Day View typically? Or Trip Page?
        // TripPage.tsx line 189: router.push(`/trip/${activeTrip.id}/day/${selectedDay...}`); matches Day View redirect
        // But let's check if we return to trip details or day view.
        // The Add Activity page redirects to `day/[date]`.
        // So we might need to navigate back to Trip Details to see it in the list IF the list is on Trip Page.
        // Actually, Trip Page has the list too?
        // Let's verify we see the activity somewhere.
        await expect(page.locator('text=Sushi')).toBeVisible();
    });
});
