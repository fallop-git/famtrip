import { test, expect } from '@playwright/test';

/**
 * TDD: Accessibility & Themes Tests
 * These tests are written BEFORE the implementation (RED phase).
 * They should all FAIL initially.
 */

test.describe('Accessibility & Themes', () => {

    test.beforeEach(async ({ page }) => {
        // Login first
        await page.goto('http://localhost:3000/login');
        await page.fill('input[type="email"]', 'test@example.com');
        await page.fill('input[type="password"]', 'password123');
        await page.click('button:has-text("Sign In")');
        await page.waitForURL(/\/(trip|dashboard)/);
    });

    test.describe('Dark Mode', () => {
        test('should have dark mode toggle in profile', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await expect(page.locator('[data-testid="dark-mode-toggle"]')).toBeVisible();
        });

        test('should set data-color-mode="dark" on html when toggled', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.click('[data-testid="dark-mode-toggle"]');
            await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
        });

        test('should persist dark mode after reload', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.click('[data-testid="dark-mode-toggle"]');
            await page.reload();
            await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
        });

        test('should change background color in dark mode', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.click('[data-testid="dark-mode-toggle"]');
            const bgColor = await page.locator('body').evaluate(el =>
                getComputedStyle(el).backgroundColor
            );
            // Should be a dark color, not white
            expect(bgColor).not.toBe('rgb(255, 255, 255)');
        });
    });

    test.describe('Accessibility Mode Selector', () => {
        test('should have accessibility mode dropdown in profile', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await expect(page.locator('[data-testid="accessibility-mode"]')).toBeVisible();
        });
    });

    test.describe('Old Eyes Mode', () => {
        test('should increase base font size to 20px+', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="accessibility-mode"]', 'old-eyes');
            const fontSize = await page.locator('body').evaluate(el =>
                getComputedStyle(el).fontSize
            );
            expect(parseInt(fontSize)).toBeGreaterThanOrEqual(20);
        });

        test('should set data-accessibility="old-eyes" on html', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="accessibility-mode"]', 'old-eyes');
            await expect(page.locator('html')).toHaveAttribute('data-accessibility', 'old-eyes');
        });
    });

    test.describe('Neurodiverse Mode', () => {
        test('should use OpenDyslexic font family', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="accessibility-mode"]', 'neurodiverse');
            const fontFamily = await page.locator('body').evaluate(el =>
                getComputedStyle(el).fontFamily
            );
            expect(fontFamily.toLowerCase()).toContain('opendyslexic');
        });

        test('should set data-accessibility="neurodiverse" on html', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="accessibility-mode"]', 'neurodiverse');
            await expect(page.locator('html')).toHaveAttribute('data-accessibility', 'neurodiverse');
        });

        test('should use cream background for softer contrast', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="accessibility-mode"]', 'neurodiverse');
            const bgColor = await page.locator('body').evaluate(el =>
                getComputedStyle(el).backgroundColor
            );
            // Should NOT be pure white
            expect(bgColor).not.toBe('rgb(255, 255, 255)');
        });

        test('should increase line height to 1.8+', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="accessibility-mode"]', 'neurodiverse');
            const lineHeight = await page.locator('body').evaluate(el =>
                getComputedStyle(el).lineHeight
            );
            // Line height could be a number or px value
            const numericValue = parseFloat(lineHeight);
            expect(numericValue).toBeGreaterThanOrEqual(1.8);
        });
    });

    test.describe('Destination Themes', () => {
        test('should have theme selector in profile', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await expect(page.locator('[data-testid="theme-select"]')).toBeVisible();
        });

        test('should set data-theme="beach" when beach theme selected', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="theme-select"]', 'beach');
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'beach');
        });

        test('should change primary color for beach theme', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="theme-select"]', 'beach');
            const primaryColor = await page.evaluate(() =>
                getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim()
            );
            // Beach theme primary is ocean blue
            expect(primaryColor).toBe('#0077B6');
        });

        test('should set data-theme="mountain" when mountain theme selected', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="theme-select"]', 'mountain');
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'mountain');
        });

        test('should set data-theme="urban" when urban theme selected', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="theme-select"]', 'urban');
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'urban');
        });
    });

    test.describe('Persistence', () => {
        test('should persist accessibility mode after reload', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="accessibility-mode"]', 'old-eyes');
            await page.reload();
            await expect(page.locator('html')).toHaveAttribute('data-accessibility', 'old-eyes');
        });

        test('should persist theme after reload', async ({ page }) => {
            await page.goto('http://localhost:3000/profile');
            await page.selectOption('[data-testid="theme-select"]', 'beach');
            await page.reload();
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'beach');
        });
    });
});
