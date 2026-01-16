import { test, expect } from '@playwright/test';

test.describe('Onboarding Flow', () => {
    test('new user should be guided through profile setup', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `onboard_profile_${Date.now()}`;

        // Register new user
        await page.goto('/register');
        await page.fill('input[type="email"]', `${testId}@test.com`);
        await page.fill('input[type="password"]', 'Password123!');
        await page.click('button[type="submit"]');

        // Should redirect to onboarding or trip
        await page.waitForURL(/.*\/(onboarding|trip)/, { timeout: 15000 });
    });

    test('user without family should be directed to family onboarding', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `onboard_family_${Date.now()}`;

        await page.goto('/register');
        await page.fill('input[type="email"]', `${testId}@test.com`);
        await page.fill('input[type="password"]', 'Password123!');
        await page.click('button[type="submit"]');

        // Complete profile if shown
        if (await page.locator('text=Let\'s set up your profile').isVisible({ timeout: 3000 }).catch(() => false)) {
            await page.fill('input[placeholder*="call you"]', 'Test User');
            await page.click('text=Continue');
        }

        // Should reach family onboarding, create family
        await expect(page).toHaveURL(/.*\/onboarding\/family/, { timeout: 10000 });
        await page.click('text=Create a Family');
        await page.fill('input[placeholder*="Smiths"]', `${testId} Family`);
        await page.click('text=Create Family');

        // Should proceed to trip onboarding
        await expect(page).toHaveURL(/.*\/onboarding\/trip/, { timeout: 10000 });
    });

    test('completing full onboarding should land on trip page', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `onboard_full_${Date.now()}`;

        await page.goto('/register');
        await page.fill('input[type="email"]', `${testId}@test.com`);
        await page.fill('input[type="password"]', 'Password123!');
        await page.click('button[type="submit"]');

        // Profile if needed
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
        await page.fill('input[name="name"]', 'First Trip');
        await page.fill('input[name="location"]', 'Auckland');
        await page.fill('input[name="startDate"]', '2026-06-01');
        await page.fill('input[name="endDate"]', '2026-06-05');
        await page.click('text=Start Planning');

        // Should land on trip page
        await expect(page).toHaveURL(/.*\/trip\//, { timeout: 15000 });
        await expect(page.locator('text=First Trip')).toBeVisible({ timeout: 10000 });
    });

    test('join family with invalid code shows error', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `join_family_${Date.now()}`;

        await page.goto('/register');
        await page.fill('input[type="email"]', `${testId}@test.com`);
        await page.fill('input[type="password"]', 'Password123!');
        await page.click('button[type="submit"]');

        // Profile if shown
        if (await page.locator('text=Let\'s set up').isVisible({ timeout: 3000 }).catch(() => false)) {
            await page.fill('input[placeholder*="call you"]', 'Test User');
            await page.click('text=Continue');
        }

        // Family - choose join
        await expect(page).toHaveURL(/.*\/onboarding\/family/, { timeout: 10000 });
        await page.click('text=Join a Family');

        // Wait for join form
        await expect(page.locator('label:has-text("Invite Code")')).toBeVisible({ timeout: 5000 });

        // Fill invalid code (use class selector for the tracking-widest styled input)
        await page.fill('input.tracking-widest', 'BADCOD');
        await page.click('button:has-text("Join Family")');

        // Should show error
        await expect(page.locator('text=Invalid invite code')).toBeVisible({ timeout: 5000 });
    });
});
