<!--
  - SPDX-FileCopyrightText: 2026 Nico Störzbach
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
	<div :class="$style.row" data-cy-psc-upload-row>
		<NcButton
			variant="secondary"
			wide
			:disabled="uploading"
			@click="onClick">
			<template #icon>
				<NcLoadingIcon v-if="uploading" />
				<NcIconSvgWrapper v-else :path="mdiTrayArrowUp" />
			</template>
			{{ t('public_share_control', 'Upload files') }}
		</NcButton>
	</div>
</template>

<script lang="ts">
import type { PropType } from 'vue'

import { mdiTrayArrowUp } from '@mdi/js'
import { t } from '@nextcloud/l10n'
import { defineComponent } from 'vue'
import NcButton from '@nextcloud/vue/components/NcButton'
import NcIconSvgWrapper from '@nextcloud/vue/components/NcIconSvgWrapper'
import NcLoadingIcon from '@nextcloud/vue/components/NcLoadingIcon'

export default defineComponent({
	name: 'UploadRow',

	components: { NcButton, NcIconSvgWrapper, NcLoadingIcon },

	props: {
		/** Lets the visitor pick files and uploads them; settles once that's done. */
		upload: {
			type: Function as PropType<() => Promise<unknown>>,
			required: true,
		},
	},

	setup() {
		return { t, mdiTrayArrowUp }
	},

	data() {
		return {
			uploading: false,
		}
	},

	methods: {
		async onClick() {
			this.uploading = true
			try {
				await this.upload()
			} finally {
				this.uploading = false
			}
		},
	},
})
</script>

<style module lang="scss">
.row {
	padding-block: var(--default-grid-baseline);
	padding-inline: calc(var(--default-grid-baseline) * 3);
}
</style>
