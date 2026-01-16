import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
    const timestamp = new Date().getTime();
    const email = `testuser_${timestamp}@example.com`;
    const password = 'Password123!';

    test('should allow user to register', async ({ page }) => {
        await page.goto('/register');

        // Fill registration form
        await page.fill('input[type="email"]', email);
        await page.fill('input[type="password"]', password);
        await page.click('button[type="submit"]');

        // Should redirect to onboarding family page for new users
        await expect(page).toHaveURL(/.*\/onboarding\/family/);
        await expect(page.locator('text=Create a Family')).toBeVisible();
    });

    test('should allow user to logout', async ({ page }) => {
        // Assuming user is logged in from previous test state preservation or re-login
        // For simplicity, we just register again or login (Playwright isolates contexts by default)
        // Let's do a fresh login flow here or just register a new one for isolation.

        // Login first
        await page.goto('/login');
        // We can't login if we just registered in another test (isolation).
        // So we need to create a user or register in THIS test.

        // Register flow again for isolation
        await page.goto('/register');
        const newEmail = `logout_${timestamp}@example.com`;
        await page.fill('input[type="email"]', newEmail);
        await page.fill('input[type="password"]', password);
        await page.click('button[type="submit"]');
        await expect(page).toHaveURL(/.*\/onboarding\/family/);

        // Go to profile to logout
        await page.goto('/profile');
        await page.click('button:has-text("Sign Out")');

        // Should redirect to login
        await expect(page).toHaveURL(/.*\/login/);
    });

    test('should allow user to login', async ({ page }) => {
        // We need an existing user. 
        // Since tests run in parallel/isolation, we must register first or seed DB.
        // For now, let's register then logout then login.
        const loginEmail = `login_${timestamp}@example.com`;

        await page.goto('/register');
        await page.fill('input[type="email"]', loginEmail);
        await page.fill('input[type="password"]', password);
        await page.click('button[type="submit"]');
        await expect(page).toHaveURL(/.*\/onboarding\/family/);

        // Logout
        await page.goto('/profile');
        await page.click('button:has-text("Sign Out")');

        // Login
        await page.goto('/login');
        await page.fill('input[type="email"]', loginEmail);
        await page.fill('input[type="password"]', password);
        await page.click('button[type="submit"]');

        await expect(page).toHaveURL(/.*\/onboarding\/family/);
    });

    test('should show error for invalid credentials', async ({ page }) => {
        await page.goto('/login');
        await page.fill('input[type="email"]', 'wrong@example.com');
        await page.fill('input[type="password"]', 'wrongpassword');
        await page.click('button[type="submit"]');

        // Expect error message
        await expect(page.locator('.text-red-500')).toBeVisible();
        // Note: The actual error message from Firebase might vary ("Firebase: Error..."), 
        // but our component sets "Failed to login" if msg is empty or generic catch. 
        // Actually our component uses err.message. Firebase usually returns "Firebase: Error (auth/invalid-credential)."
        // Let's just check for red text or "Error" generic if specific msg is unsure.
        // But in our component: setError(err.message || "Failed to login");
    });
});
