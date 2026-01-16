import { test, expect } from '@playwright/test';

test.describe('Family Workspace', () => {
    test.beforeEach(async ({ page }) => {
        // 1. Register a new user (who has no family)
        const timestamp = new Date().getTime();
        const email = `family_test_${timestamp}@example.com`;
        const password = 'Password123!';

        await page.goto('/register');
        await page.fill('input[type="email"]', email);
        await page.fill('input[type="password"]', password);
        await page.click('button[type="submit"]');

        // Wait for redirect to onboarding family
        await expect(page).toHaveURL(/.*\/onboarding\/family/);
    });

    test('should redirect new user to family selection/onboarding', async ({ page }) => {
        // Since the user has no family, accessing dashboard should ideally 
        // prompt them to create or join a family. 
        // For now, let's assume we have a call to action or a redirect.
        // Implementation plan says: "If no family, show Create or Join CTA"
        // Let's verify the CTA exists.
        await expect(page.locator('text=Create a Family')).toBeVisible();
        await expect(page.locator('text=Join a Family')).toBeVisible();
    });

    test('should allow creating a new family', async ({ page }) => {
        // Click Create
        await page.getByRole('button', { name: /Create a Family/ }).click();
        await expect(page.locator('input[name="familyName"]')).toBeVisible();

        // Fill form
        const familyName = 'The Jetsons';
        await page.fill('input[name="familyName"]', familyName);
        await page.click('button[type="submit"]');

        // Should redirect to trip onboarding
        await expect(page).toHaveURL(/.*\/onboarding\/trip/);
        await expect(page.locator(`text=${familyName}`)).toBeVisible();

        // Should show invite code (format might vary, checking for label)
        await expect(page.locator('text=Invite Code')).toBeVisible();
    });

    test('should allow joining an existing family', async ({ page, browser }) => {
        // THIS TEST NEEDS TWO USERS.
        // For simplicity in this single test file without global setup, 
        // we will create Family A with User A, get code, then User B joins.

        // --- USER A: Create Family ---
        await page.click('text=Create a Family');
        await page.fill('input[name="familyName"]', 'The Flintstones');
        await page.click('button[type="submit"]');
        await expect(page.locator('text=The Flintstones')).toBeVisible();

        // Get invite code
        const codeElement = page.locator('[data-testid="invite-code"]');
        await expect(codeElement).toBeVisible();
        const inviteCode = await codeElement.innerText();
        expect(inviteCode).toHaveLength(6);

        // --- USER B: Join Family ---
        // Create new context for User B
        const contextB = await browser.newContext();
        const pageB = await contextB.newPage();

        // Register User B
        const timestamp = new Date().getTime();
        const emailB = `joiner_${timestamp}@example.com`;
        await pageB.goto('/register');
        await pageB.fill('input[type="email"]', emailB);
        await pageB.fill('input[type="password"]', 'Password123!');
        await pageB.click('button[type="submit"]');
        await expect(pageB).toHaveURL(/.*\/onboarding\/family/);

        // Join
        await pageB.click('text=Join a Family');
        await expect(pageB.locator('input[name="inviteCode"]')).toBeVisible();

        await pageB.fill('input[name="inviteCode"]', inviteCode);
        await pageB.click('button[type="submit"]');

        // Verify User B is part of family (redirects to trip onboarding)
        await expect(pageB).toHaveURL(/.*\/onboarding\/trip/);
        await expect(pageB.locator('text=The Flintstones')).toBeVisible();
    });
});
