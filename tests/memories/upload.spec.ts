import { test, expect } from '@playwright/test';

test.describe('Trip Memories', () => {
    test('should allow creating a trip, navigating to memories tab and uploading a photo', async ({ page }) => {
        // 1. Login
        await page.goto('http://localhost:3000/login');
        await page.fill('input[type="email"]', 'test@example.com');
        await page.fill('input[type="password"]', 'password123');
        await page.click('button:has-text("Sign In")');

        // 2. Create a new trip ensuring we have one
        // Navigate directly to avoid dashboard redirect race conditions
        await page.goto('http://localhost:3000/trip/new');

        await page.fill('input[name="name"]', 'Memory Lane Trip');
        await page.fill('input[name="location"]', 'Paris');
        // Set dates
        await page.fill('input[name="startDate"]', '2025-06-01');
        await page.fill('input[name="endDate"]', '2025-06-07');
        await page.click('button:has-text("Create Trip")');

        // Wait for redirection to trip page
        await expect(page).toHaveURL(/\/trip\//);

        // 3. Navigate to Memories tab
        await page.click('[data-testid="tab-memories"]');
        await expect(page.locator('h3', { hasText: 'Add to the Album' })).toBeVisible();

        // 4. Mock file upload
        // Create a buffer for a fake image
        const buffer = Buffer.from('fake image content');

        // Ensure input is present
        const fileInput = page.locator('input[type="file"]');
        await fileInput.setInputFiles({
            name: 'test-photo.png',
            mimeType: 'image/png',
            buffer
        });

        // 5. Verify preview appears
        await expect(page.locator('text=test-photo.png')).toBeVisible();
        await expect(page.locator('button', { hasText: 'Upload' })).toBeVisible();

        // 6. Click Upload and check for loading state
        await page.click('button:has-text("Upload")');
        // We expect the loader to appear. If unauthorized, it might fail later, but the UI click works.
        await expect(page.locator('svg.animate-spin')).toBeVisible();
    });
});
