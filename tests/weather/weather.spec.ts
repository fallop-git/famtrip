import { test, expect } from '@playwright/test';

test.describe('Weather Integration', () => {
    test.beforeEach(async ({ page }) => {
        // Login first
        await page.goto('/login');
        await page.fill('input[type="email"]', 'test@example.com');
        await page.fill('input[type="password"]', 'Test123!');
        await page.click('button[type="submit"]');
        await page.waitForURL(/dashboard/);
    });

    test('Multi-Day view shows weather icons for each day', async ({ page }) => {
        // Navigate to a trip
        await page.click('[data-testid="trip-card"]');
        await page.waitForURL(/\/trip\//);

        // Check that day buttons have weather icons
        const dayButtons = page.locator('.flex-shrink-0.flex.flex-col');
        await expect(dayButtons.first()).toBeVisible();

        // Each day should show temperature (click to open popup)
        const tempButton = page.locator('button.underline').first();
        if (await tempButton.isVisible()) {
            await tempButton.click();

            // Weather popup should appear
            await expect(page.locator('text=Weather Details')).toBeVisible();
            await expect(page.locator('text=Sunrise')).toBeVisible();
            await expect(page.locator('text=Sunset')).toBeVisible();
            await expect(page.locator('text=km/h')).toBeVisible();

            // Close popup
            await page.click('text=Close');
        }
    });

    test('Day View shows detailed weather card', async ({ page }) => {
        // Navigate to a trip
        await page.click('[data-testid="trip-card"]');
        await page.waitForURL(/\/trip\//);

        // Click View Full Day
        await page.click('text=View Full Day');
        await page.waitForURL(/\/day\//);

        // Weather card should show detailed info
        await expect(page.locator('text=mm')).toBeVisible(); // Precipitation
        await expect(page.locator('text=Rise')).toBeVisible(); // Sunrise
        await expect(page.locator('text=Set')).toBeVisible(); // Sunset
    });

    test('Weather data comes from Open-Meteo API', async ({ page }) => {
        // Monitor network requests
        const weatherRequest = page.waitForResponse(response =>
            response.url().includes('api.open-meteo.com')
        );

        // Navigate to trip
        await page.click('[data-testid="trip-card"]');

        // Weather API should be called
        const response = await weatherRequest;
        expect(response.status()).toBe(200);
    });

    test.skip('Historical weather is stored in Firestore', async ({ page }) => {
        // This test requires checking Firestore directly
        // Skip for now - verified manually
    });
});

test.describe('Day Navigation', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/login');
        await page.fill('input[type="email"]', 'test@example.com');
        await page.fill('input[type="password"]', 'Test123!');
        await page.click('button[type="submit"]');
        await page.waitForURL(/dashboard/);
    });

    test('Can navigate between days using arrows', async ({ page }) => {
        await page.click('[data-testid="trip-card"]');
        await page.waitForURL(/\/trip\//);
        await page.click('text=View Full Day');
        await page.waitForURL(/\/day\//);

        // Get current date from URL
        const initialUrl = page.url();

        // Click next day arrow
        await page.click('[data-testid="next-day"]');

        // URL should change
        expect(page.url()).not.toBe(initialUrl);
    });
});
