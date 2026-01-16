import { test, expect } from '@playwright/test';

async function setupUserWithTrip(page: any, testId: string) {
    await page.goto('/register');
    await page.fill('input[type="email"]', `${testId}@test.com`);
    await page.fill('input[type="password"]', 'Password123!');
    await page.click('button[type="submit"]');

    if (await page.locator('text=Let\'s set up').isVisible({ timeout: 3000 }).catch(() => false)) {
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
    await page.fill('input[name="startDate"]', '2026-06-01');
    await page.fill('input[name="endDate"]', '2026-06-05');
    await page.click('text=Start Planning');

    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 15000 });
}

test.describe('Chores Management', () => {
    test('should allow creating and completing a chore', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `chore_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // 1. Navigate to Chores tab
        // Use exact text match for tab button
        await page.click('button:has-text("🧹 Chores")');

        // 2. Verify empty state
        await expect(page.locator('text=No chores yet')).toBeVisible();

        // 3. Create a chore
        await page.click('button:has-text("Add Chore")');
        await expect(page.locator('h3:has-text("New Chore")')).toBeVisible();

        await page.fill('input[placeholder*="Chore name"]', 'Wash Dishes');
        // Select assignee (defaults to unassigned or current user, simple text input or dropdown for now)
        // Let's assume simple input for MVP or current user auto-assigned
        // await page.click('text=Assign to me'); 

        await page.click('button:has-text("Save Chore")');

        // 4. Verify listed
        await expect(page.locator('h3:has-text("New Chore")')).not.toBeVisible();
        await expect(page.locator('text=Wash Dishes')).toBeVisible();

        // 5. Complete chore
        // Find the checkbox or complete button associated with 'Wash Dishes'
        const choreCard = page.locator('div:has-text("Wash Dishes")').last();
        await choreCard.locator('button[aria-label="Mark complete"]').click();

        // 6. Verify status change (strikethrough or completed section)
        // For now, looking for visual indication or move to "Completed" list
        // Let's assume styling change:
        await expect(choreCard).toHaveClass(/opacity-50/); // Simple check for visual "done" state
    });
});
