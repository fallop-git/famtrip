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
    await page.fill('input[name="name"]', 'Chores Trip');
    await page.fill('input[name="location"]', 'Home');
    await page.fill('input[name="startDate"]', '2026-07-01');
    await page.fill('input[name="endDate"]', '2026-07-07');
    await page.click('text=Start Planning');

    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 15000 });
}

test.describe('Chores Planning', () => {
    test('should allow creating and completing chores', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `chore_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // Switch to Chores tab
        await page.click('text=Chores');

        // Add Chore
        await page.click('text=Add Chore');
        await page.fill('input[placeholder*="Chore name"]', 'Wash Dishes');

        // Assign to me
        // Wait for animation
        await page.waitForTimeout(500);
        await page.click('text=Assign to me');

        await page.click('text=Save Chore');

        // Verify
        await expect(page.locator('text=Wash Dishes')).toBeVisible();

        // Verify assignee (Test User)
        await expect(page.locator('text=Test')).toBeVisible();

        // Complete the chore
        const choreRow = page.locator('div', { hasText: 'Wash Dishes' }).last();
        await choreRow.locator('button[aria-label="Mark complete"]').click();

        // Verify completed state (line-through or check color)
        await expect(choreRow.locator('p.line-through')).toBeVisible();
    });
});
