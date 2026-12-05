<!--
  - SPDX-FileCopyrightText: 2026 Nico Störzbach
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
	<div v-if="uploading" :class="$style.row" data-cy-psc-upload-progress>
		<NcProgressBar
			:class="$style.bar"
			:value="progress"
			:error="failed"
			size="small"
			:aria-label="t('public_share_control', 'Upload progress')"
			:aria-describedby="timeId" />
		<span :id="timeId" :class="$style.time">{{ timeLeft }}</span>
	</div>
</template>

<script lang="ts">
import { getUploader, UploadStatus } from '@nextcloud/files/upload'
import { t } from '@nextcloud/l10n'
import { defineComponent, useId } from 'vue'
import NcProgressBar from '@nextcloud/vue/components/NcProgressBar'
import { formatTimeLeft } from '../timeLeft.ts'

const UPLOADER_EVENTS = ['uploadStarted', 'uploadProgress', 'uploadFinished', 'finished', 'reset'] as const

export default defineComponent({
	name: 'UploadProgress',

	components: { NcProgressBar },

	setup() {
		return { t, timeId: useId() }
	},

	data() {
		return {
			uploading: false,
			failed: false,
			progress: 0,
			timeLeft: '',
		}
	},

	mounted() {
		for (const event of UPLOADER_EVENTS) {
			getUploader(true).addEventListener(event, this.refresh)
		}
		this.refresh()
	},

	beforeUnmount() {
		for (const event of UPLOADER_EVENTS) {
			getUploader(true).removeEventListener(event, this.refresh)
		}
	},

	methods: {
		/**
		 * Read the uploader's current state. The row shows while any upload in
		 * its queue is still pending or running; the uploader clears the queue
		 * once all uploads are done.
		 */
		refresh() {
			const uploader = getUploader(true)
			const done: readonly number[] = [UploadStatus.FINISHED, UploadStatus.CANCELLED, UploadStatus.FAILED]
			this.uploading = uploader.queue.some((upload) => !done.includes(upload.status))
			this.failed = uploader.queue.some((upload) => upload.status === UploadStatus.FAILED)
			const { progress, eta } = uploader.statistics
			this.progress = progress
			this.timeLeft = formatTimeLeft(eta)
		},
	},
})
</script>

<style module lang="scss">
.row {
	display: flex;
	align-items: center;
	gap: calc(var(--default-grid-baseline) * 3);
	padding-block: var(--default-grid-baseline);
	padding-inline: calc(var(--default-grid-baseline) * 3);
}

.bar {
	flex: 1 1 auto;
	min-width: 0;
}

.time {
	flex: 0 0 auto;
	color: var(--color-text-maxcontrast);
	font-size: var(--font-size-small);
	white-space: nowrap;
}
</style>
