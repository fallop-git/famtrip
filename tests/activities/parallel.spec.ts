import { test, expect } from '@playwright/test';

async function setupUserWithTrip(page: any, testId: string) {
    await page.goto('/register');
    await page.fill('input[type="email"]', `${testId}@test.com`);
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    // Profile
    if (await page.locator('text=Let\'s set up').isVisible({ timeout: 5000 }).catch(() => false)) {
        await page.fill('input[placeholder*="call you"]', 'Test User');
        await page.click('text=Continue');
    }

    // Family
    await expect(page).toHaveURL(/.*\/onboarding\/family/, { timeout: 15000 });
    await page.click('text=Create a Family');
    await page.fill('input[placeholder*="Smiths"]', `${testId} Family`);
    await page.click('text=Create Family');

    // Trip
    await expect(page).toHaveURL(/.*\/onboarding\/trip/, { timeout: 10000 });
    await page.fill('input[name="name"]', 'Parallel Trip');
    await page.fill('input[name="location"]', 'Queenstown');
    await page.fill('input[name="startDate"]', '2026-06-01');
    await page.fill('input[name="endDate"]', '2026-06-05');
    await page.click('text=Start Planning');

    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 15000 });
}

test.describe('Parallel Activities', () => {
    test('should allow splitting an activity and joining different options', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `parallel_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // 1. Create first activity
        await page.click('text=+ Add Activity');
        await expect(page).toHaveURL(/.*\/activity\/new/);

        await page.fill('input[name="name"]', 'Morning Hike');
        await page.fill('input[name="location"]', 'Ben Lomond');
        // Select time (assuming default date is today/selected)
        await page.fill('input[type="time"]', '09:00');
        await page.selectOption('select[name="category"]', 'adventure');
        await page.click('button[type="submit"]');

        // Verify it appears
        await expect(page.locator('text=Morning Hike')).toBeVisible();

        // 2. Split it (Create alternative)
        // Hover over the activity to reveal buttons (if needed, but click works on hidden if forced or via accessibility tree)
        // But Playwright can click if strict mode allows. 
        // The button is in a group that shows on hover, but we can target it.
        // We'll use force: true if needed or just hover first.
        const activityRow = page.locator('text=Morning Hike').locator('..').locator('..');
        await activityRow.hover();

        await page.click('button[aria-label="Add alternative to Morning Hike"]');

        // Check verification that we are adding alternative (URL should have parallelGroupId)
        await expect(page).toHaveURL(/.*\/activity\/new\?parallelGroupId=.*/);

        // Create the alternative
        await page.fill('input[name="name"]', 'Sleeping In');
        await page.fill('input[name="location"]', 'Hotel');
        // Time should be pre-filled, verify or just leave it
        await page.selectOption('select[name="category"]', 'relax');
        await page.click('button[type="submit"]');

        // 3. Verify Parallel Group Display
        await expect(page.locator('text=PARALLEL OPTIONS')).toBeVisible();
        await expect(page.locator('text=Morning Hike')).toBeVisible();
        await expect(page.locator('text=Sleeping In')).toBeVisible();

        // 4. Test Joining
        // Join "Sleeping In"
        // Target the Join button specifically for Sleeping In
        // The structure is ParallelGroup -> div(activity) -> button(Join)
        const sleepingInCard = page.locator('div', { hasText: 'Sleeping In' }).filter({ hasText: 'Hotel' });
        await sleepingInCard.locator('button:text("Join")').click();

        // Verify "Going" status
        await expect(sleepingInCard.locator('text=Going')).toBeVisible();

        // Verify "Morning Hike" is NOT joined (still has Join button)
        const hikeCard = page.locator('div', { hasText: 'Morning Hike' }).filter({ hasText: 'Ben Lomond' });
        await expect(hikeCard.locator('button:text("Join")')).toBeVisible();

        // 5. Switch to "Morning Hike"
        await hikeCard.locator('button:text("Join")').click();

        // Verify "Morning Hike" is now Going
        await expect(hikeCard.locator('text=Going')).toBeVisible();

        // Verify "Sleeping In" is no longer Going (has Join button)
        await expect(sleepingInCard.locator('button:text("Join")')).toBeVisible();
    });
});
