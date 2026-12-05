import { test, expect } from '@playwright/test'

const EVENT_NAME = `e2e.test.${Date.now()}`
const EVENT_TYPE = 'e2e.type'

test.describe('Events', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/events')
    })

    test('renders events page heading and create button', async ({ page }) => {
        await expect(page.getByRole('heading', { name: /manage events/i })).toBeVisible()
        await expect(page.getByRole('banner').getByRole('button', { name: /create event/i })).toBeVisible()
    })

    test('opens create event modal', async ({ page }) => {
        await page.getByRole('banner').getByRole('button', { name: /create event/i }).click()
        const dialog = page.getByRole('dialog')
        await expect(dialog).toBeVisible()
        await expect(dialog.getByRole('heading', { name: /create new event/i })).toBeVisible()
        await expect(page.locator('#name')).toBeVisible()
        await expect(page.locator('#event_type')).toBeVisible()
        await expect(page.locator('#description')).toBeVisible()
        await expect(page.locator('#payload')).toBeVisible()
        await expect(page.locator('#schema')).toBeVisible()
    })

    test('closes modal on cancel', async ({ page }) => {
        await page.getByRole('banner').getByRole('button', { name: /create event/i }).click()
        await expect(page.getByRole('dialog')).toBeVisible()
        await page.getByRole('button', { name: /cancel/i }).click()
        await expect(page.getByRole('dialog')).not.toBeVisible()
    })

    test('creates a new event', async ({ page }) => {
        await page.getByRole('banner').getByRole('button', { name: /create event/i }).click()

        await page.fill('#name', EVENT_NAME)
        await page.fill('#event_type', EVENT_TYPE)
        await page.fill('#description', 'Created by E2E test suite')
        await page.fill('#payload', JSON.stringify({ user_id: 1, email: 'test@example.com' }))
        await page.getByRole('button', { name: /^create$/i }).click()

        await expect(page.getByText(EVENT_NAME)).toBeVisible({ timeout: 10_000 })
    })

    test('rejects invalid JSON payload in the create modal instead of silently discarding it', async ({ page }) => {
        await page.getByRole('banner').getByRole('button', { name: /create event/i }).click()

        const createButton = page.getByRole('button', { name: /^create$/i })
        await expect(createButton).toBeEnabled()

        // Break the JSON - the Create button must disable and an error must appear,
        // instead of silently keeping the last valid value and reporting success.
        await page.fill('#payload', '{ "user_id": 1, ')
        await expect(page.getByText(/invalid json/i)).toBeVisible()
        await expect(createButton).toBeDisabled()

        // Fixing the JSON clears the error and re-enables saving.
        await page.fill('#payload', JSON.stringify({ user_id: 1 }))
        await expect(page.getByText(/invalid json/i)).not.toBeVisible()
        await expect(createButton).toBeEnabled()

        await page.getByRole('button', { name: /cancel/i }).click()
    })

    test('searches events by name', async ({ page }) => {
        await page.fill('input[placeholder*="Search"]', EVENT_NAME)
        await page.keyboard.press('Enter')
        await expect(page.getByText(EVENT_NAME)).toBeVisible({ timeout: 8_000 })

        await page.fill('input[placeholder*="Search"]', 'xxxxxxxxxnotexistxxx')
        await page.keyboard.press('Enter')
        await expect(page.getByText(/no events found/i)).toBeVisible({ timeout: 5_000 })
    })

    test('filters events by type', async ({ page }) => {
        const typeSelect = page.locator('select').first()
        const options = await typeSelect.locator('option').allTextContents()

        if (options.some(o => o === EVENT_TYPE)) {
            await typeSelect.selectOption(EVENT_TYPE)
            await expect(page.getByText(EVENT_NAME)).toBeVisible({ timeout: 8_000 })
        }
    })

    test('opens edit page for an event', async ({ page }) => {
        const eventCard = page.locator('.bg-white').filter({ hasText: EVENT_NAME }).first()
        // The kebab menu trigger is the first <button> in the card; "Edit
        // Event" renders as a link, but the other menu items render as
        // <button>s further down in DOM order, so .last() hits a hidden
        // menu item instead of opening the menu.
        await eventCard.locator('button').first().click()

        await page.getByRole('link', { name: /edit event/i }).click()
        await expect(page).toHaveURL(/events\/\d+\/edit/)
    })

    test('edit page shows event fields', async ({ page }) => {
        await page.goto('/events')
        const eventCard = page.locator('.bg-white').filter({ hasText: EVENT_NAME }).first()
        // The kebab menu trigger is the first <button> in the card; "Edit
        // Event" renders as a link, but the other menu items render as
        // <button>s further down in DOM order, so .last() hits a hidden
        // menu item instead of opening the menu.
        await eventCard.locator('button').first().click()
        await page.getByRole('link', { name: /edit event/i }).click()

        await expect(page.locator('#name')).toHaveValue(EVENT_NAME)
        await expect(page.locator('#event_type')).toHaveValue(EVENT_TYPE)
    })

    test('updates an event from the edit page', async ({ page }) => {
        await page.goto('/events')
        const eventCard = page.locator('.bg-white').filter({ hasText: EVENT_NAME }).first()
        // The kebab menu trigger is the first <button> in the card; "Edit
        // Event" renders as a link, but the other menu items render as
        // <button>s further down in DOM order, so .last() hits a hidden
        // menu item instead of opening the menu.
        await eventCard.locator('button').first().click()
        await page.getByRole('link', { name: /edit event/i }).click()

        await page.fill('#description', 'Updated by E2E test')
        // Not /save|update/i: the page also has a separate "Save Endpoint
        // Subscriptions" button, which that regex also matches.
        await page.getByRole('button', { name: /update event/i }).click()

        await expect(page).toHaveURL(/events/, { timeout: 10_000 })
    })

    test('rejects invalid JSON payload edits instead of silently discarding them', async ({ page }) => {
        await page.goto('/events')
        const eventCard = page.locator('.bg-white').filter({ hasText: EVENT_NAME }).first()
        // The kebab menu trigger is the first <button> in the card; "Edit
        // Event" renders as a link, but the other menu items render as
        // <button>s further down in DOM order, so .last() hits a hidden
        // menu item instead of opening the menu.
        await eventCard.locator('button').first().click()
        await page.getByRole('link', { name: /edit event/i }).click()

        // Not /save|update/i: the page also has a separate "Save Endpoint
        // Subscriptions" button, which that regex also matches.
        const updateButton = page.getByRole('button', { name: /update event/i })
        await expect(updateButton).toBeEnabled()

        // Break the JSON - the Update button must disable and an error must appear,
        // instead of silently keeping the last valid value and reporting success.
        await page.fill('#payload', '{ "user_id": 1, ')
        await expect(page.getByText(/invalid json/i)).toBeVisible()
        await expect(updateButton).toBeDisabled()

        await expect(page).toHaveURL(/events\/\d+\/edit/)

        // Fixing the JSON clears the error and re-enables saving.
        await page.fill('#payload', JSON.stringify({ user_id: 1 }))
        await expect(page.getByText(/invalid json/i)).not.toBeVisible()
        await expect(updateButton).toBeEnabled()
    })

    test('opens manage endpoints modal', async ({ page }) => {
        const eventCard = page.locator('.bg-white').filter({ hasText: EVENT_NAME }).first()
        // The kebab menu trigger is the first <button> in the card; "Edit
        // Event" renders as a link, but the other menu items render as
        // <button>s further down in DOM order, so .last() hits a hidden
        // menu item instead of opening the menu.
        await eventCard.locator('button').first().click()
        // The menu items are plain buttons with no ARIA menuitem role.
        await page.getByRole('button', { name: /manage endpoints/i }).click()

        const dialog = page.getByRole('dialog')
        await expect(dialog).toBeVisible()
        await expect(dialog.getByRole('heading', { name: /manage endpoints/i })).toBeVisible()
        await page.getByRole('button', { name: /cancel/i }).click()
    })

    test('opens trigger event modal with prefilled payload', async ({ page }) => {
        const eventCard = page.locator('.bg-white').filter({ hasText: EVENT_NAME }).first()
        // The kebab menu trigger is the first <button> in the card; "Edit
        // Event" renders as a link, but the other menu items render as
        // <button>s further down in DOM order, so .last() hits a hidden
        // menu item instead of opening the menu.
        await eventCard.locator('button').first().click()
        // The menu items are plain buttons with no ARIA menuitem role.
        await page.getByRole('button', { name: /trigger event/i }).click()

        const dialog = page.getByRole('dialog')
        await expect(dialog).toBeVisible()
        await expect(dialog.getByRole('heading', { name: /trigger event/i })).toBeVisible()
        await expect(page.locator('#trigger-payload')).not.toBeEmpty()
        await page.getByRole('button', { name: /cancel/i }).click()
    })

    test('duplicates an event', async ({ page }) => {
        const eventCard = page.locator('.bg-white').filter({ hasText: EVENT_NAME }).first()
        // The kebab menu trigger is the first <button> in the card; "Edit
        // Event" renders as a link, but the other menu items render as
        // <button>s further down in DOM order, so .last() hits a hidden
        // menu item instead of opening the menu.
        await eventCard.locator('button').first().click()
        // The menu items are plain buttons with no ARIA menuitem role.
        await page.getByRole('button', { name: /duplicate/i }).click()

        const dialog = page.getByRole('dialog')
        await expect(dialog).toBeVisible()
        await expect(page.locator('#name')).toHaveValue(EVENT_NAME + ' (Copy)')
        await page.getByRole('button', { name: /cancel/i }).click()
    })

    test('navigates to deliveries filtered by event', async ({ page }) => {
        const eventCard = page.locator('.bg-white').filter({ hasText: EVENT_NAME }).first()
        // The kebab menu trigger is the first <button> in the card; "Edit
        // Event" renders as a link, but the other menu items render as
        // <button>s further down in DOM order, so .last() hits a hidden
        // menu item instead of opening the menu.
        await eventCard.locator('button').first().click()
        // The menu items are plain buttons with no ARIA menuitem role.
        await page.getByRole('button', { name: /view deliveries/i }).click()

        await expect(page).toHaveURL(/deliveries/)
    })

    test('deletes an event after confirmation', async ({ page }) => {
        const eventCard = page.locator('.bg-white').filter({ hasText: EVENT_NAME }).first()
        // The kebab menu trigger is the first <button> in the card; "Edit
        // Event" renders as a link, but the other menu items render as
        // <button>s further down in DOM order, so .last() hits a hidden
        // menu item instead of opening the menu.
        await eventCard.locator('button').first().click()

        page.once('dialog', d => d.accept())
        // The menu items are plain buttons with no ARIA menuitem role.
        await page.getByRole('button', { name: /delete/i }).click()

        await page.waitForLoadState('networkidle')
        await expect(page.getByText(EVENT_NAME)).not.toBeVisible({ timeout: 8_000 })
    })
})
