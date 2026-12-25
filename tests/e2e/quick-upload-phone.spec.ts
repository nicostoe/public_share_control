/*!
 * SPDX-FileCopyrightText: 2026 Nico Störzbach
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { Page } from '@playwright/test'
import type { TestShare } from './helpers.ts'

import { expect, test } from '@playwright/test'
import { dav, resetAppConfig, setAppConfig, setPrimaryColor, testShare } from './helpers.ts'

const PHONE = { width: 390, height: 844 }
const FOLDER = 'PSC-E2E-Phone'

test.use({ viewport: PHONE, isMobile: true, hasTouch: true })

let share: TestShare

/**
 * The row holding the button on phones.
 *
 * @param page the public share page
 */
function uploadRow(page: Page) {
	return page.locator('[data-cy-psc-upload-row]')
}

/**
 * The "Upload files" button, wherever it is.
 *
 * @param page the public share page
 */
function uploadButton(page: Page) {
	return page.getByRole('button', { name: 'Upload files' })
}

/**
 * A file's or folder's row in the file list.
 *
 * @param page the public share page
 * @param name the file or folder name
 */
function row(page: Page, name: string) {
	return page.locator(`[data-cy-files-list-row-name="${name}"]`)
}

/**
 * Pick a text file through the button.
 *
 * @param page the public share page
 * @param name the file's name
 * @param content the file's content
 */
async function upload(page: Page, name: string, content: string): Promise<void> {
	const chooser = page.waitForEvent('filechooser')
	await uploadButton(page).click()
	await (await chooser).setFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(content) })
}

test.beforeEach(async ({ page, baseURL }) => {
	share = await testShare(baseURL!, FOLDER)
	// Empty the folder rather than recreate it with a new share: Nextcloud
	// limits how many shares a user may create within a few minutes.
	for (const name of ['existing.txt', 'existing (1).txt', 'new.txt', 'Sub']) {
		await dav(baseURL!, `${FOLDER}/${name}`, { method: 'DELETE' })
	}
	await dav(baseURL!, `${FOLDER}/existing.txt`, { method: 'PUT', body: 'ORIGINAL' })
	await dav(baseURL!, `${FOLDER}/Sub`, { method: 'MKCOL' })
	await page.goto(`/index.php/s/${share.token}`)
	await row(page, 'existing.txt').waitFor()
})

test('the button has a full-width row between toolbar and file list', async ({ page }) => {
	await expect(uploadButton(page)).toHaveCount(1)
	await expect(uploadRow(page).getByRole('button', { name: 'Upload files' })).toBeVisible()

	const button = (await uploadButton(page).boundingBox())!
	const breadcrumb = (await page.getByRole('button', { name: 'Public share' }).first().boundingBox())!
	const firstFile = (await row(page, 'Sub').boundingBox())!
	expect(button.width).toBeGreaterThan(PHONE.width * 0.9)
	expect(button.x + button.width).toBeLessThanOrEqual(PHONE.width)
	expect(button.y).toBeGreaterThanOrEqual(breadcrumb.y + breadcrumb.height)
	expect(button.y + button.height).toBeLessThanOrEqual(firstFile.y)
})

test('there is exactly one button after the width changes', async ({ page }) => {
	await page.setViewportSize({ width: PHONE.height, height: PHONE.width })
	await expect(uploadButton(page)).toHaveCount(1)
	await row(page, 'Sub').getByRole('button').first().click()
	await expect(page).toHaveURL(/dir=\/?.*Sub/)
	await expect(uploadButton(page)).toHaveCount(1)

	// Loaded wide, the button belongs to the toolbar and stays there.
	await page.goto(`/index.php/s/${share.token}`)
	await expect(uploadButton(page)).toHaveCount(1)
	await expect(uploadRow(page)).toHaveCount(0)
	await page.setViewportSize(PHONE)
	await expect(uploadButton(page)).toHaveCount(1)
	await expect(uploadRow(page)).toHaveCount(0)
})

test('uploads into an empty folder, confirms it and lists the file', async ({ page, baseURL }) => {
	await dav(baseURL!, `${FOLDER}/existing.txt`, { method: 'DELETE' })
	await dav(baseURL!, `${FOLDER}/Sub`, { method: 'DELETE' })
	await page.reload()
	await upload(page, 'new.txt', 'VISITOR')

	await expect(page.getByText('Files uploaded', { exact: true })).toBeVisible()
	await expect(row(page, 'new.txt')).toHaveCount(1)
	await expect(uploadButton(page)).toBeEnabled()
	expect(await (await dav(baseURL!, `${FOLDER}/new.txt`)).text()).toBe('VISITOR')
})

test('uploads into the subfolder the visitor has opened', async ({ page, baseURL }) => {
	await dav(baseURL!, `${FOLDER}/Sub/existing.txt`, { method: 'PUT', body: 'SUB' })
	await row(page, 'Sub').getByRole('button').first().click()
	await expect(row(page, 'Sub')).toHaveCount(0)
	await row(page, 'existing.txt').waitFor()

	await upload(page, 'new.txt', 'VISITOR')
	await expect(row(page, 'new.txt')).toHaveCount(1)
	expect((await dav(baseURL!, `${FOLDER}/Sub/new.txt`)).status).toBe(200)
	expect((await dav(baseURL!, `${FOLDER}/new.txt`)).status).toBe(404)
})

for (const [choice, expected] of [
	['Cancel', { 'existing.txt': 'ORIGINAL' }],
	['Keep both', { 'existing.txt': 'ORIGINAL', 'existing (1).txt': 'VISITOR' }],
	['Replace', { 'existing.txt': 'VISITOR' }],
] as const) {
	test(`asks before overwriting an existing file: "${choice}"`, async ({ page, baseURL }) => {
		await upload(page, 'existing.txt', 'VISITOR')
		const dialog = page.getByRole('dialog')
		await dialog.getByRole('button', { name: choice, exact: true }).click()
		await expect(dialog).toHaveCount(0)
		await expect(uploadButton(page)).toBeEnabled()

		for (const [name, content] of Object.entries(expected)) {
			await expect(row(page, name)).toHaveCount(1)
			expect(await (await dav(baseURL!, `${FOLDER}/${name}`)).text()).toBe(content)
		}
		await expect(page.getByText('Files uploaded', { exact: true })).toHaveCount(choice === 'Cancel' ? 0 : 1)
	})
}

test('a failed upload shows an error and can be retried', async ({ page, baseURL }) => {
	await page.route('**/public.php/dav/**', (route) => route.request().method() === 'PUT'
		? route.fulfill({ status: 403 })
		: route.continue())
	await upload(page, 'new.txt', 'VISITOR')
	await expect(page.getByText('Failed to upload files', { exact: true })).toBeVisible()
	await expect(page.getByText('Files uploaded', { exact: true })).toHaveCount(0)
	await expect(uploadButton(page)).toBeEnabled()

	await page.unroute('**/public.php/dav/**')
	await upload(page, 'new.txt', 'VISITOR')
	await expect(row(page, 'new.txt')).toHaveCount(1)
	expect((await dav(baseURL!, `${FOLDER}/new.txt`)).status).toBe(200)
})

test('is not offered on links without upload permission', async ({ page, baseURL }) => {
	const readOnly = await testShare(baseURL!, 'PSC-E2E-ReadOnly', 1)
	await dav(baseURL!, 'PSC-E2E-ReadOnly/file.txt', { method: 'PUT', body: 'x' })
	await page.goto(`/index.php/s/${readOnly.token}`)
	await row(page, 'file.txt').waitFor()
	await expect(uploadButton(page)).toHaveCount(0)
})

test('is not offered when the admin turned it off', async ({ page, baseURL }) => {
	try {
		await setAppConfig(baseURL!, 'quick-upload-enabled', '0')
		await page.reload()
		await row(page, 'existing.txt').waitFor()
		await expect(uploadButton(page)).toHaveCount(0)
	} finally {
		await resetAppConfig(baseURL!)
	}
})

/**
 * The button's colors and those the instance's theme defines for it, as
 * [red, green, blue], and the contrast between its text and background.
 *
 * @param page the public share page
 */
async function buttonColors(page: Page) {
	return uploadButton(page).evaluate((button) => {
		const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
		const rgb = (color: string) => {
			context.fillStyle = color
			context.fillRect(0, 0, 1, 1)
			return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)]
		}
		const luminance = (color: number[]) => color
			.map((value) => value / 255)
			.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
			.reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0)
		const style = getComputedStyle(button)
		const background = rgb(style.backgroundColor)
		const text = rgb(style.color)
		const [dark, light] = [luminance(background), luminance(text)].sort((a, b) => a - b)
		return {
			background,
			text,
			themeBackground: rgb(style.getPropertyValue('--color-primary-element-light')),
			themeText: rgb(style.getPropertyValue('--color-primary-element-light-text')),
			contrast: (light + 0.05) / (dark + 0.05),
		}
	})
}

test('the button follows the configured primary color, in light and dark mode', async ({ browser, baseURL }) => {
	const backgrounds: string[] = []
	try {
		for (const color of [null, '#c2185b', '#2e7d32']) {
			await setPrimaryColor(baseURL!, color)
			for (const colorScheme of ['light', 'dark'] as const) {
				await test.step(`${color ?? 'default color'}, ${colorScheme}`, async () => {
					// A context of its own, as the theme's styles are cached.
					const context = await browser.newContext({ baseURL, colorScheme, viewport: PHONE, locale: 'en-US' })
					const page = await context.newPage()
					await page.goto(`/index.php/s/${share.token}`)
					await uploadButton(page).waitFor()
					const colors = await buttonColors(page)
					expect(colors.background).toEqual(colors.themeBackground)
					expect(colors.text).toEqual(colors.themeText)
					expect(colors.contrast).toBeGreaterThanOrEqual(4.5)
					backgrounds.push(colors.background.join())
					await context.close()
				})
			}
		}
	} finally {
		await setPrimaryColor(baseURL!, null)
	}
	expect(new Set(backgrounds).size).toBe(6)
})
