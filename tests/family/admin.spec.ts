import { test, expect } from '@playwright/test';

test.describe('Family Admin', () => {
    // Shared state for the tests
    let adminEmail = '';
    let memberEmail = '';
    const familyName = 'Admin Test Family';

    test.beforeAll(async ({ browser }) => {
        // Setup: Create Family with Admin, and add a Member
        // optimized to run once if possible, but for isolation we might do it per test
        // or just use unique names. Let's use per-test flow for simplicity in this file.
    });

    test('should allow admin to view members and remove a member', async ({ browser }) => {
        // 1. Create Context for Admin
        const contextAdmin = await browser.newContext();
        const pageAdmin = await contextAdmin.newPage();

        const timestamp = new Date().getTime();
        adminEmail = `admin_${timestamp}@example.com`;

        // Register Admin
        await pageAdmin.goto('/register');
        await pageAdmin.fill('input[type="email"]', adminEmail);
        await pageAdmin.fill('input[type="password"]', 'Password123!');
        await pageAdmin.click('button[type="submit"]');
        await expect(pageAdmin).toHaveURL(/.*\/onboarding\/family/);

        // Create Family
        await pageAdmin.click('text=Create a Family');
        await pageAdmin.fill('input[name="familyName"]', familyName);
        await pageAdmin.click('button[type="submit"]');
        await expect(pageAdmin).toHaveURL(/.*\/onboarding\/trip/);

        // Get Code
        const codeElement = pageAdmin.locator('[data-testid="invite-code"]');
        const inviteCode = await codeElement.innerText();

        // 2. Create Context for Member
        const contextMember = await browser.newContext();
        const pageMember = await contextMember.newPage();
        memberEmail = `member_${timestamp}@example.com`;

        // Register Member
        await pageMember.goto('/register');
        await pageMember.fill('input[type="email"]', memberEmail);
        await pageMember.fill('input[type="password"]', 'Password123!');
        await pageMember.click('button[type="submit"]');

        // Join Family
        await pageMember.click('text=Join a Family');
        await pageMember.fill('input[name="inviteCode"]', inviteCode);
        await pageMember.click('button[type="submit"]');
        await expect(pageMember.locator(`text=${familyName}`)).toBeVisible();

        // 3. Admin: Go to Admin Page
        // Need a link in dashboard first? Or direct nav.
        // Let's assume there is a "Manage Family" link in dashboard for admins.
        // For now, testing direct navigation or adding the link later. 
        // Let's add the link expectation to the test.

        // Reload admin page to see new member count or link
        await pageAdmin.reload();
        await expect(pageAdmin.locator('button[title="Manage Family"]')).toBeVisible(); // Short cut button
        // OR the text link
        // My dashboard implementation has BOTH a button in the member list AND a text link in header.
        // Let's check text link first as that was the original complaint "not linked".

        // await expect(pageAdmin.locator('text=Manage Family')).toBeVisible(); 
        // Note: I added a title="Manage Family" button in the member circle list in step 438.
        // And I have the text link in header conditionally.

        await pageAdmin.click('text=Manage Family');
        await expect(pageAdmin).toHaveURL(/.*\/family\/admin/);

        // Verify Member List
        await expect(pageAdmin.locator(`text=${memberEmail}`)).toBeVisible(); // Member should be listed

        // 4. Remove Member
        // Allow handling dialog
        pageAdmin.on('dialog', dialog => dialog.accept());

        // Click remove on the member (not self)
        // Find the row with memberEmail, then find the delete button
        const memberRow = pageAdmin.locator(`tr:has-text("${memberEmail}")`);
        await memberRow.getByRole('button', { name: 'Remove' }).click();

        // Verify removed from list
        await expect(pageAdmin.locator(`text=${memberEmail}`)).not.toBeVisible();

        // 5. Verify Member is kicked out (optional, but good)
        await pageMember.reload();
        // Should show "Create or Join" again
        await expect(pageMember.locator('text=Create a Family')).toBeVisible();
    });

    test('should restrict non-admins from accessing admin page', async ({ page }) => {
        // Register User (Member)
        const timestamp = new Date().getTime();
        await page.goto('/register');
        await page.fill('input[type="email"]', `intruder_${timestamp}@example.com`);
        await page.fill('input[type="password"]', 'Password123!');
        await page.click('button[type="submit"]');
        await expect(page).toHaveURL(/.*\/onboarding\/family/);

        // Try to go to admin page without being in family/admin
        await page.goto('/family/admin');

        // Should redirect to dashboard or show error
        // Should redirect to onboarding family if not in a family
        await expect(page).toHaveURL(/.*\/onboarding\/family/);
    });
    test('should allow admin to update family preferences', async ({ page }) => {
        // Reuse context or login as admin again? 
        // For simplicity/independence, let's just log in as the admin created in previous tests 
        // BUT variables are shared in 'describe' scope but specific values might be lost if not carefully managed or if we don't assume order.
        // Better: Make a new family/admin for this test to be safe.

        const timestamp = new Date().getTime();
        const adminEmail = `pref_admin_${timestamp}@example.com`;

        // Register
        await page.goto('/register');
        await page.fill('input[type="email"]', adminEmail);
        await page.fill('input[type="password"]', 'Password123!');
        await page.click('button[type="submit"]');

        // Create Family
        await page.click('text=Create a Family');
        await page.fill('input[name="familyName"]', 'Preference Family');
        await page.click('button[type="submit"]');

        // Go to Admin
        await page.click('text=Manage Family');

        // Verify Preferences Section
        await expect(page.locator('text=Family Preferences')).toBeVisible();

        // Update Preferences
        // Assuming we have checkboxes/inputs:
        // - Kid Friendly (Checkbox)
        // - Budget Level (Select/Radio)
        await page.check('label:has-text("Kid Friendly") input');
        await page.selectOption('select[name="budget"]', 'moderate');

        await page.click('button:has-text("Save Preferences")');

        // Verify Toast/Success
        // We might just reload and check values
        await page.reload();
        await expect(page.locator('label:has-text("Kid Friendly") input')).toBeChecked();
        await expect(page.locator('select[name="budget"]')).toHaveValue('moderate');
    });
});
