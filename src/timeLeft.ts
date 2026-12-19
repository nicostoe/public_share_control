/*!
 * SPDX-FileCopyrightText: 2026 Nico Störzbach
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { n, t } from '@nextcloud/l10n'

/**
 * The remaining upload time as text, rounded like Nextcloud's own upload
 * progress: seconds below a minute, whole minutes below an hour, then hours
 * and minutes.
 *
 * @param seconds estimated seconds left; `Infinity` while not yet estimated
 */
export function formatTimeLeft(seconds: number): string {
	if (!Number.isFinite(seconds) || seconds < 0) {
		return t('public_share_control', 'Estimating time left …')
	}
	if (seconds < 10) {
		return t('public_share_control', 'A few seconds left')
	}
	if (seconds < 60) {
		return n('public_share_control', '%n second left', '%n seconds left', Math.round(seconds))
	}
	const minutes = Math.round(seconds / 60)
	if (minutes < 60) {
		return n('public_share_control', '%n minute left', '%n minutes left', minutes)
	}
	return t('public_share_control', '{hours} h {minutes} min left', {
		hours: String(Math.floor(minutes / 60)),
		minutes: String(minutes % 60),
	})
}
