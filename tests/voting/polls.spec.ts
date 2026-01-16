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
    await expect(page).toHaveURL(/.*\/onboarding\/family/, { timeout: 15000 });
    await page.click('text=Create a Family');
    await page.fill('input[placeholder*="Smiths"]', `${testId} Family`);
    await page.click('text=Create Family');

    // Trip
    await expect(page).toHaveURL(/.*\/onboarding\/trip/, { timeout: 10000 });
    await page.fill('input[name="name"]', 'Polls Trip');
    await page.fill('input[name="location"]', 'Fiji');
    await page.fill('input[name="startDate"]', '2026-07-01');
    await page.fill('input[name="endDate"]', '2026-07-05');
    await page.click('text=Start Planning');

    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 15000 });
}

test.describe('Polls Voting', () => {
    test('should allow creating a new poll', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `poll_create_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // Open create poll modal (Polls are inline, no tab)
        // Look for the create button visible in the header
        await page.click('button:has-text("Create Poll")');

        // Fill poll details
        await page.fill('input[placeholder*="What should we do"]', 'What should we eat?');

        // Add options
        await page.fill('input[placeholder="Option 1"]', 'Pizza');
        await page.fill('input[placeholder="Option 2"]', 'Sushi');

        // Submit - press Enter in the last input
        await page.press('input[placeholder="Option 2"]', 'Enter');

        // Verify newly created poll appears (wait for modal to close)
        await expect(page.locator('button:has-text("🗳️ Create Poll")')).not.toBeVisible();
        await expect(page.locator('text=What should we eat?')).toBeVisible();
        await expect(page.locator('text=Pizza')).toBeVisible();
        await expect(page.locator('text=Sushi')).toBeVisible();
    });

    test('should allow voting on a poll', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `poll_vote_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // Create poll first
        await page.click('button:has-text("Create Poll")');
        await page.fill('input[placeholder*="What should we do"]', 'Vote Test');
        await page.fill('input[placeholder="Option 1"]', 'Option A');
        await page.fill('input[placeholder="Option 2"]', 'Option B');
        await page.press('input[placeholder="Option 2"]', 'Enter');

        // Wait for modal close
        await expect(page.locator('button:has-text("🗳️ Create Poll")')).not.toBeVisible();

        // Wait for poll to appear
        await expect(page.locator('text=Vote Test')).toBeVisible();

        // Vote on Option A
        // The option itself is a button
        await page.click('button:has-text("Option A")');

        // Verify vote recorded - user avatar or checkmark should appear
        // Or percentage update
        await expect(page.locator('text=100%')).toBeVisible(); // First vote = 100%
    });
});
