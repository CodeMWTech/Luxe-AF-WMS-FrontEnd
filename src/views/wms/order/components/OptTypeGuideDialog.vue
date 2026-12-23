<template>
  <el-dialog
    v-model="optTypeGuideState.visible"
    :title="tr(optTypeGuideState.kind === 'shipment' ? '出库类型说明' : '入库类型说明')"
    width="720px"
    append-to-body
    align-center
    class="opt-type-guide-dialog"
    @opened="scrollToFocus"
  >
    <article
      v-for="row in rows"
      :key="row.value"
      :data-opt-type="row.value"
      class="opt-type-guide-card"
      :class="[`is-${row.settleTone}`, { 'is-focus': optTypeGuideState.focusValue === row.value }]"
    >
      <header>
        <h4>{{ tr(row.title) }}</h4>
        <div class="opt-type-guide-badges">
          <span class="opt-type-guide-badge" :class="`is-${row.stockTone}`">{{ tr(row.stockLabel) }}</span>
          <span class="opt-type-guide-badge" :class="`is-${row.settleTone}`">{{ tr(row.settleLabel) }}</span>
        </div>
      </header>
      <p class="opt-type-guide-lead">{{ tr(row.definition) }}</p>
      <p class="opt-type-guide-scene">{{ tr(row.scene) }}</p>
      <p class="opt-type-guide-settle">{{ tr(row.settlement) }}</p>
    </article>
  </el-dialog>
</template>

<script setup>
import { computed, nextTick } from 'vue'
import useSettingsStore from '@/store/modules/settings'
import { translateByMap } from '@/locales/runtime-map'
import { guideRowsFor } from './optTypeGuide'
import { optTypeGuideState } from './optTypeGuideState'

const settingsStore = useSettingsStore()
const tr = (text) => translateByMap(text, settingsStore.language || 'zh-cn')
const rows = computed(() => guideRowsFor(optTypeGuideState.kind))

function scrollToFocus() {
  if (!optTypeGuideState.focusValue) return
  nextTick(() => {
    document.querySelector(`.opt-type-guide-dialog [data-opt-type="${optTypeGuideState.focusValue}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  })
}
</script>

<style scoped>
.opt-type-guide-card {
  padding: 14px 16px;
  border: 1px solid #eef1f6;
  border-radius: 12px;
  background: #fff;
}

.opt-type-guide-card + .opt-type-guide-card {
  margin-top: 10px;
}

.opt-type-guide-card.is-focus {
  box-shadow: 0 8px 20px rgba(16, 24, 40, 0.08);
}

.opt-type-guide-card.is-credit {
  border-color: #f5c6a0;
  background: #fff8f1;
}

.opt-type-guide-card.is-warn {
  border-color: #f2c9c9;
  background: #fff7f7;
}

.opt-type-guide-card.is-pay {
  border-color: #c9e0ff;
  background: #f6faff;
}

.opt-type-guide-card header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.opt-type-guide-card h4 {
  margin: 0;
  color: #101828;
  font-size: 18px;
  font-weight: 800;
  line-height: 1.2;
}

.opt-type-guide-badges {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.opt-type-guide-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.opt-type-guide-badge.is-plus {
  color: #067647;
  background: #dcfae6;
}

.opt-type-guide-badge.is-minus {
  color: #b42318;
  background: #fee4e2;
}

.opt-type-guide-badge.is-mute {
  color: #475467;
  background: #eef2f6;
}

.opt-type-guide-badge.is-pay {
  color: #175cd3;
  background: #d1e0ff;
}

.opt-type-guide-badge.is-credit {
  color: #b54708;
  background: #fdead7;
}

.opt-type-guide-badge.is-warn {
  color: #b42318;
  background: #fee4e2;
}

.opt-type-guide-lead {
  margin: 0;
  color: #1d2939;
  font-size: 14px;
  line-height: 1.55;
}

.opt-type-guide-scene {
  margin: 4px 0 0;
  color: #667085;
  font-size: 13px;
  line-height: 1.55;
}

.opt-type-guide-settle {
  margin: 10px 0 0;
  padding: 8px 10px;
  border-radius: 8px;
  color: #101828;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.55;
  background: rgba(255, 255, 255, 0.72);
}

.opt-type-guide-card.is-credit .opt-type-guide-settle,
.opt-type-guide-card.is-warn .opt-type-guide-settle,
.opt-type-guide-card.is-pay .opt-type-guide-settle {
  background: rgba(255, 255, 255, 0.55);
}
</style>
