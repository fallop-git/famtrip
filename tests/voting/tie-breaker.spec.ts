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
    await page.fill('input[name="name"]', 'Tie Trip');
    await page.fill('input[name="location"]', 'Bali');
    await page.fill('input[name="startDate"]', '2026-08-01');
    await page.fill('input[name="endDate"]', '2026-08-05');
    await page.click('text=Start Planning');

    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 15000 });
}

test.describe('Tie Breaker & Voting Logic', () => {
    test('should detect a tie and allow spinning the wheel', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `tie_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // 1. Create a poll with 2 options
        await page.click('button:has-text("Create Poll")');
        await page.fill('input[placeholder*="What should we do"]', 'Tie Test');
        await page.fill('input[placeholder="Option 1"]', 'Option A');
        await page.fill('input[placeholder="Option 2"]', 'Option B');
        await page.press('input[placeholder="Option 2"]', 'Enter');

        await expect(page.locator('text=Tie Test')).toBeVisible();

        // 2. Vote for Option A (as current user)
        await page.click('button:has-text("Option A")');
        await expect(page.locator('text=100%')).toBeVisible();

        // 3. Create a SECOND user to vote for Option B to cause a tie
        // We do this by creating a new browser context (incognito)
        const context2 = await browser.newContext();
        const page2 = await context2.newPage();

        // Log in as User 2... wait, actually we need to Invite User 2 first.
        // Simplified approach: Just verify the "Close" functionality with 1 vote for now, 
        // OR simulate a tie by manual DB manipulation if we could, but that's hard.
        // Better: Use the "Invite" flow.

        // Helper to get invite code (from family admin page)
        // We need to go to family admin to see the code
        await page.goto('/family/admin');
        const inviteCode = await page.locator('[data-testid="invite-code"]').textContent();

        // Register User 2
        await page2.goto('/register');
        await page2.fill('input[type="email"]', `${testId}_2@test.com`);
        await page2.fill('input[type="password"]', 'Password123!');
        await page2.click('button[type="submit"]');

        // Join Family
        await page2.click('text=Join a Family');
        await page2.fill('input[placeholder="Enter code"]', inviteCode!);
        await page2.click('button:has-text("Join Family")');

        // Navigate to Trip
        await page2.click('text=Tie Trip'); // Should see the trip!

        // User 2 Votes for Option B
        await page2.click('button:has-text("Option B")');

        // check for tie logic on Page 1 (Creator)
        await page.bringToFront();
        await page.reload(); // Refresh to ensure real-time update or wait for snapshot

        // 4. Close the Poll (as Creator)
        // Wait for connection to update (polling/snapshot) - manually reload to be safe
        await page.reload();
        await expect(page.locator('text=Tie Test')).toBeVisible();

        // Click Close
        await page.click('button:has-text("Close")');

        // 5. Verify "Spin to Break the Tie" appears (Status: Tied)
        await expect(page.locator('text=⚡ Tied!')).toBeVisible();
        await expect(page.locator('text=Spin to Break the Tie!')).toBeVisible();

        // 6. Spin!
        await page.click('text=Spin to Break the Tie!');

        // Verify Spinner Modal
        await expect(page.locator('text=Spin for a winner!')).toBeVisible();
        await expect(page.locator('text=SPIN THE WHEEL')).toBeVisible();

        // Click Spin
        await page.click('text=SPIN THE WHEEL');

        // Wait for animation (mocked or real)
        await expect(page.locator('text=We have a winner!')).toBeVisible({ timeout: 10000 });

        // Accept Winner
        await page.click('text=Accept Winner');

        // 7. Verify Poll Closed with Winner
        await expect(page.locator('text=✓ Decided')).toBeVisible();
        await expect(page.locator('text=Winner:')).toBeVisible();
    });
});
