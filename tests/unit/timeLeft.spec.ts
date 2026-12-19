/*!
 * SPDX-FileCopyrightText: 2026 Nico Störzbach
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest'
import { formatTimeLeft } from '../../src/timeLeft.ts'

describe('formatTimeLeft', () => {
	it('says the time is being estimated while there is no estimate', () => {
		expect(formatTimeLeft(Infinity)).toBe('Estimating time left …')
		expect(formatTimeLeft(Number.NaN)).toBe('Estimating time left …')
		expect(formatTimeLeft(-1)).toBe('Estimating time left …')
	})

	it('shows "a few seconds" below ten seconds', () => {
		expect(formatTimeLeft(0)).toBe('A few seconds left')
		expect(formatTimeLeft(9)).toBe('A few seconds left')
	})

	it('counts seconds below a minute', () => {
		expect(formatTimeLeft(10)).toBe('10 seconds left')
		expect(formatTimeLeft(26)).toBe('26 seconds left')
		expect(formatTimeLeft(59)).toBe('59 seconds left')
	})

	it('counts whole minutes below an hour, rounded', () => {
		expect(formatTimeLeft(60)).toBe('1 minute left')
		expect(formatTimeLeft(89)).toBe('1 minute left')
		expect(formatTimeLeft(90)).toBe('2 minutes left')
		expect(formatTimeLeft(59 * 60)).toBe('59 minutes left')
	})

	it('shows hours and minutes from one hour on', () => {
		expect(formatTimeLeft(59 * 60 + 40)).toBe('1 h 0 min left')
		expect(formatTimeLeft(3600)).toBe('1 h 0 min left')
		expect(formatTimeLeft(2 * 3600 + 15 * 60)).toBe('2 h 15 min left')
	})
})
