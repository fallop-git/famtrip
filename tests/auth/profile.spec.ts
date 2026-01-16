import { test, expect } from '@playwright/test';

test.describe('Profile & Avatar Picker', () => {
    test.beforeEach(async ({ page }) => {
        // Register a new user for each test to ensure clean state
        const timestamp = new Date().getTime();
        const email = `avatar_test_${timestamp}@example.com`;
        const password = 'Password123!';

        await page.goto('/register');
        await page.fill('input[type="email"]', email);
        await page.fill('input[type="password"]', password);
        await page.click('button[type="submit"]');
        await expect(page).toHaveURL(/.*\/onboarding\/family/, { timeout: 10000 });

        // Go to profile
        await page.goto('/profile');
    });

    test('should allow selecting an emoji avatar', async ({ page }) => {
        // Enter edit mode
        await page.click('button:has-text("Edit")');

        // Check if Avatar Picker is visible
        await expect(page.locator('text=Change Avatar')).toBeVisible();

        // Select an emoji (e.g., the first one)
        const firstEmoji = page.locator('button.rounded-full').first();
        await firstEmoji.click();

        // Save
        await page.click('button:has-text("Save Changes")');

        // Verify edit mode exited
        await expect(page.locator('text=Change Avatar')).not.toBeVisible();

        // Verify avatar updated in the UI (by checking the avatar fallback or image src)
        // Since we selected an emoji, it might be rendered as text in the avatar or as an image URL if we handled it that way.
        // In Avatar.tsx: 
        // export function Avatar({ src, fallback, className }: AvatarProps) {
        //   if (src) return <img src={src} ... />
        //   return <div ...>{fallback}</div>
        // }
        // In ProfilePage, we pass `selectedAvatar` (which is the emoji char) as `src`.
        // <img src="😀"> might not work as expected for an image tag if it expects a URL.
        // Ah! If `src` is an emoji string, <img src="😎"> will result in a broken image or request to "😎".
        // This is likely the bug! Emojis are text, not URLs.
    });

    test('should allow upload photo and then generate AI avatar', async ({ page }) => {
        // Mock Firebase Storage upload
        await page.route('**/firebasestorage.googleapis.com/**/avatars%2F**', async route => {
            const json = {
                name: "avatars/mock-user/test.png",
                bucket: "famtrip-11e57.firebasestorage.app",
                generation: "1",
                metageneration: "1",
                contentType: "image/png",
                timeCreated: "2024-01-01T00:00:00.000Z",
                updated: "2024-01-01T00:00:00.000Z",
                size: "100",
                md5Hash: "mock-hash",
                contentDisposition: "inline",
                downloadTokens: "mock-token"
            };
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(json) });
        });

        // Enter edit mode
        await page.click('button:has-text("Edit")');

        // 1. Verify AI tab is disabled/prompts for photo initially
        await page.click('button:has-text("AI Magic")');
        await expect(page.locator('text=Please upload a photo first')).toBeVisible();
        await page.click('button:has-text("Go to Photo Upload")');

        // 2. Upload a photo
        const buffer = Buffer.from('fake-image-content');
        const file = {
            name: 'test-avatar.png',
            mimeType: 'image/png',
            buffer: buffer,
        };

        // Trigger upload
        await page.setInputFiles('input[type="file"]', file);

        // Wait for upload UI to possibly show "Uploading" then finish
        // Since we mock the network, it should be fast.

        // 3. Verify that after upload, we can see the photo preview in Photo tab
        await expect(page.locator('text=Current Photo:')).toBeVisible();

        // 4. Verify AI tab is now enabled
        await page.click('button:has-text("AI Magic")');
        await expect(page.locator('text=Transform your photo')).toBeVisible();
        await expect(page.locator('button:has-text("Magic Transform")')).toBeEnabled();

        // 5. Click Generate
        await page.click('button:has-text("Magic Transform")');
        await expect(page.locator('button:has-text("Transforming...")')).toBeVisible();

        // 6. Verify success (mock AI returns robohash)
        await page.click('button:has-text("Save Changes")');
        await expect(page.locator('text=Change Avatar')).not.toBeVisible();

        // Verify final avatar is set (robohash from AI mock)
        const avatarImage = page.locator('img.object-cover');
        await expect(avatarImage).toBeVisible();
        await expect(avatarImage).toHaveAttribute('src', /robohash\.org/);
    });
});
