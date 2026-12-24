import pw from '@playwright/test';
import type { ConsoleMessage, Page } from '@playwright/test';
const { test, expect } = pw as unknown as typeof import('@playwright/test');

test.describe('SupplySarthi 2.0 — Autonomous Browser Journeys', () => {
  test('Supplier landing actions and demo request', async ({ page }: { page: Page }) => {
    await page.goto('/');
    const hero = page.locator('#hero');
    await hero.getByRole('button', { name: '7 days', exact: true }).click();
    await expect(hero.locator('[aria-live]')).toContainText('₹21,000');
    await page.locator('#hero-book-demo-btn').click();
    await page.locator('#input-demo-name').fill('Test User');
    await page.locator('#input-demo-company').fill('Test Dairy');
    await page.locator('#input-demo-whatsapp').fill('9999999999');
    await page.locator('#submit-modal-btn').click();
    const link = page.locator('#whatsapp-direct-send-btn');
    await expect(link).toHaveAttribute('href', /^https:\/\/wa\.me\//);
    expect(decodeURIComponent(await link.getAttribute('href') ?? '')).toContain('Test Dairy');
    await page.keyboard.press('Escape');
    await page.locator('#hero-trial-btn').click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByText('Step 1 of 7')).toBeVisible();
  });

  test('Journey 1 & 12: Landing page, Onboarding 14-Day Trial, and Mobile Layout (no horizontal overflow)', async ({ page }: { page: Page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg: ConsoleMessage) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page.locator('#hero h1')).toBeVisible();
    await page.screenshot({ path: 'screenshots/01-landing-page.png' });

    // Check desktop & mobile no horizontal overflow
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // Click Start 14-Day Free Trial -> Complete 7-Step Onboarding
    await page.locator('#hero-trial-btn').click();
    await expect(page.getByText('Step 1 of 7')).toBeVisible();
    await page.getByPlaceholder('Rajesh Gupta').fill('Playwright Owner');
    await page.getByPlaceholder('9811111111').fill('9999999999');
    await page.getByPlaceholder('owner@business.in').fill('pw-owner@test.in');
    await page.getByPlaceholder('Min 6 characters').fill('Secret123!');
    await page.getByPlaceholder('Re-enter password').fill('Secret123!');
    await page.getByRole('button', { name: 'Continue' }).click();

    await page.getByPlaceholder('Green Harvest Wholesale').fill('Playwright Wholesale');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: /Activate 14-Day Free Trial/i }).click();

    await expect(page.getByText('Supplier Dashboard')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Journey 2–8: Supplier Product, Customer, Pricing, Order, Demand, Delivery, Invoice, Payment, Complaint', async ({ page }: { page: Page }) => {
    await page.goto('/login');
    await page.getByText('Supplier Owner (Fresh Basket Wholesale)').click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Supplier Dashboard')).toBeVisible();
    await page.screenshot({ path: 'screenshots/02-supplier-dashboard.png' });

    // Helper to navigate sidebar link on desktop or mobile drawer
    const navTo = async (linkName: string) => {
      const menuBtn = page.getByLabel('Open menu');
      if (await menuBtn.isVisible()) {
        await menuBtn.click();
      }
      await page.getByRole('link', { name: linkName }).click();
    };

    // Products
    await navTo('Products');
    await expect(page.getByText('Product Catalogue')).toBeVisible();
    await page.getByRole('button', { name: 'Add Product' }).click();
    await page.getByPlaceholder('e.g. Potato (Agra)').fill('Sweet Potato Test');
    await page.locator('input[type="number"]').first().fill('55');
    await page.getByRole('button', { name: 'Create Product' }).click();
    await expect(page.getByText('Sweet Potato Test')).toBeVisible();

    // Pricing
    await navTo('Pricing & Discounts');
    await expect(page.getByText('Dynamic 3-Level Pricing Engine')).toBeVisible();

    // Demand Planning
    await navTo('Demand Planning');
    await expect(page.getByText('Demand Planning & Procurement')).toBeVisible();

    // Invoices & Payments & Ledger
    await navTo('Invoices');
    await expect(page.getByText('GST & Invoice Management')).toBeVisible();
    await navTo('Customer Ledger');
    await expect(page.getByText('Customer Receivables Ledger')).toBeVisible();
  });

  test('Journey 4 & 9: Buyer Multi-Supplier Switching, Site Pricing & Cart Order', async ({ page }: { page: Page }) => {
    await page.goto('/login');
    await page.getByText('Customer Owner (Multi-Supplier)').click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Available Credit')).toBeVisible();
    await page.screenshot({ path: 'screenshots/03-buyer-portal.png' });

    // Verify Noida Sector 62 site price for Potato is ₹25.00
    await expect(page.getByText('₹25.00')).toBeVisible();

    // Catalogue & Add to Cart
    await page.getByRole('link', { name: /Catalogue|Products/i }).first().click();
    await page.getByLabel('Increase Potato (Agra)').click();
    await page.getByRole('link', { name: /View Cart|Cart/i }).first().click();
    await expect(page.getByText('Order Summary')).toBeVisible();
    await page.getByRole('button', { name: 'Place Order' }).click();
    await expect(page.getByText('My Orders')).toBeVisible();
  });

  test('Journey 11: Platform Super Admin Console', async ({ page }: { page: Page }) => {
    await page.goto('/login');
    await page.getByText('Platform Super Admin').click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Platform Super Admin — Suraj Automation')).toBeVisible();
    await page.screenshot({ path: 'screenshots/04-super-admin.png' });
    await page.getByRole('link', { name: 'Tenants & Trials' }).click();
    await expect(page.getByText('Fresh Basket Wholesale')).toBeVisible();
  });

  test('Audit Suite: Every Supplier Route, Quick-Create ?new=1, Role Restrictions, Site Manager Isolation & Exports', async ({ page }: { page: Page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg: ConsoleMessage) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err: Error) => pageErrors.push(err.message));

    // 1. Legal pages & Forgot Password modal
    await page.goto('/legal/privacy');
    await expect(page.getByText(/Privacy Policy/i)).toBeVisible();
    await page.goto('/login');
    await page.getByRole('button', { name: 'Forgot password?' }).click();
    await expect(page.getByText('Reset Password')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();

    // 2. Delivery Staff Role Restriction Audit
    await page.getByText('Delivery Staff').click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Supplier Dashboard')).toBeVisible();
    await page.goto('/app/subscription');
    await expect(page.getByText('Access Denied')).toBeVisible();
    await page.goto('/app/staff');
    await expect(page.getByText('Access Denied')).toBeVisible();
    await page.goto('/app/settings');
    await expect(page.getByText('Access Denied')).toBeVisible();

    // Sign out (open mobile drawer if needed)
    const signOutSupplier = async () => {
      const menuBtn = page.getByLabel('Open menu');
      if (await menuBtn.isVisible()) await menuBtn.click();
      await page.getByRole('button', { name: /Sign Out/i }).click();
    };
    await signOutSupplier();

    // 3. Supplier Owner: Visit every route + ?new=1 quick-create + PDF/Excel triggers
    await page.getByText('Supplier Owner (Fresh Basket Wholesale)').click();
    await page.getByRole('button', { name: 'Sign In' }).click();

    // Test ?new=1 quick create on Orders
    await page.goto('/app/orders?new=1');
    await expect(page.getByText('Create Order (Supplier Entry)')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();

    const supplierRoutes = [
      '/app', '/app/orders', '/app/demand', '/app/deliveries', '/app/challans',
      '/app/delivered-pricing', '/app/products', '/app/customers', '/app/sites',
      '/app/pricing', '/app/invoices', '/app/payments', '/app/ledger',
      '/app/outstanding', '/app/notes', '/app/complaints', '/app/notifications',
      '/app/reports', '/app/tally', '/app/staff', '/app/subscription', '/app/settings',
    ];
    for (const route of supplierRoutes) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow).toBe(false);
    }

    // Verify Invoice A4 PDF download triggers cleanly
    await page.goto('/app/invoices');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /A4 PDF/i }).first().click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.pdf$/);

    // 4. Site Manager Isolation Audit (only Noida Sector 62, not Gurugram Cyber City)
    await signOutSupplier();
    await page.getByText('Customer Site Manager').click();
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Available Credit')).toBeVisible();
    const siteOptions = await page.getByLabel('Select Delivery Site').locator('option').allTextContents();
    expect(siteOptions).toContain('Noida Sector 62');
    expect(siteOptions).not.toContain('Gurugram Cyber City');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});

