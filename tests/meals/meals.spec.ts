import { test, expect } from '@playwright/test';

async function setupUserWithTrip(page: any, testId: string) {
    // Shared setup logic (matching authorized flow)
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

    await expect(page).toHaveURL(/.*\/onboarding\/trip/, { timeout: 15000 });
    await page.fill('input[name="name"]', 'Meals Trip');
    await page.fill('input[name="location"]', 'Rome');
    await page.fill('input[name="startDate"]', '2026-08-01');
    await page.fill('input[name="endDate"]', '2026-08-05');
    await page.click('text=Start Planning');

    await expect(page).toHaveURL(/.*\/trip\//, { timeout: 20000 });
}

test.describe('Meal Planning', () => {
    test('should allow creating and verifying a meal plan', async ({ browser }) => {
        const context = await browser.newContext();
        const page = await context.newPage();
        const testId = `meal_${Date.now()}`;

        await setupUserWithTrip(page, testId);

        // 1. Navigate to Meals tab
        // Assuming we add a new tab "🍽️ Meals" or similar
        await page.click('button:has-text("🍽️ Meals")');

        // 2. Verify empty state
        await expect(page.locator('text=No meals planned yet')).toBeVisible();

        // 3. Add a Meal
        await page.click('button:has-text("Add Meal")');

        // Modal / Form
        await expect(page.locator('h3:has-text("Plan a Meal")')).toBeVisible();

        await page.fill('input[placeholder="Meal name"]', 'Pasta Night');
        // Select day (dropdown or radio) - defaults to first day usually, let's explicit select if possible or just use default
        // await page.selectOption('select[name="day"]', ...); 

        // Select type: Dinner
        await page.click('text=Dinner');

        // Assign cook (optional, assume self for now or unassigned)
        // await page.click('text=I\'ll cook'); 

        await page.click('button:has-text("Save Meal")');

        // 4. Verify listed
        await expect(page.locator('h3:has-text("Plan a Meal")')).not.toBeVisible();

        // Should show up in the list
        await expect(page.locator('text=Pasta Night')).toBeVisible();
        await expect(page.locator('text=Dinner')).toBeVisible();
    });
});
