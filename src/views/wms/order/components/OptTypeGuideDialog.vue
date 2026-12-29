<template>
  <div v-if="selected" class="order-type-note">
    <span>{{ t('wmsGuide.' + kind + 'Tips.' + selected.value) }}</span>
    <el-button link type="primary" @click="openCount">{{ t('wmsGuide.countTitle') }}</el-button>
  </div>
  <el-dialog
    v-model="visible"
    :title="tr(isShipment ? '出库类型说明' : '入库类型说明')"
    width="min(760px, calc(100vw - 32px))"
    append-to-body
    align-center
    class="opt-type-guide-dialog"
  >
    <div class="type-reference" data-runtime-i18n-ignore="true">
      <el-tabs v-model="optTypeGuideState.page">
        <el-tab-pane :label="t('wmsGuide.compare')" name="types">
          <table>
            <thead><tr>
              <th>{{ t('wmsGuide.type') }}</th>
              <th>{{ t('wmsGuide.usage') }}</th>
              <th>{{ t('wmsGuide.accounting') }}</th>
            </tr></thead>
            <tbody>
              <tr v-for="row in rows" :key="row.value" :class="{ current: row.value === optTypeGuideState.focusValue }">
                <th scope="row">{{ tr(row.title) }}</th>
                <td>{{ t('wmsGuide.' + optTypeGuideState.kind + 'Scenes.' + row.value) }}</td>
                <td>
                  <strong>{{ t('wmsGuide.' + (!isShipment ? 'inc' : row.value === '4' ? 'same' : 'dec')) }}</strong>
                  {{ row.impact ? t('wmsGuide.' + row.impact) : tr(row.settlement) }}
                </td>
              </tr>
            </tbody>
          </table>
        </el-tab-pane>
        <el-tab-pane :label="t('wmsGuide.countTitle')" name="count">
          <p>{{ t('wmsGuide.countBase') }}</p>
          <table class="stocktake">
            <thead><tr>
              <th>{{ t('wmsGuide.scene') }}</th>
              <th>{{ t('wmsGuide.choice') }}</th>
              <th>{{ t('wmsGuide.tips') }}</th>
            </tr></thead>
            <tbody>
              <tr v-for="item in stocktakeCases(optTypeGuideState.kind)" :key="item.title">
                <th scope="row">{{ t('wmsGuide.' + item.title) }}</th>
                <td>{{ item.action ? tr(item.action) : t('wmsGuide.moveType') }}</td>
                <td>{{ t('wmsGuide.' + item.detail) }}</td>
              </tr>
            </tbody>
          </table>
          <p class="memo">{{ t('wmsGuide.note') }}</p>
        </el-tab-pane>
      </el-tabs>
    </div>
  </el-dialog>
</template>

<script setup>
import { computed, ref, onActivated, onDeactivated } from 'vue'
import { useI18n } from 'vue-i18n'
import useSettingsStore from '@/store/modules/settings'
import { translateByMap } from '@/locales/runtime-map'
import { guideRowsFor, stocktakeCases } from './optTypeGuide'
import { optTypeGuideState, openOptTypeGuide } from './optTypeGuideState'

const props = defineProps({
  kind: String,
  typeValue: [String, Number]
})
const { t } = useI18n()
const settingsStore = useSettingsStore()
const tr = (text) => translateByMap(text, settingsStore.language || 'zh-cn')
const selected = computed(() => props.kind && guideRowsFor(props.kind).find(row => row.value === String(props.typeValue)))
const isShipment = computed(() => optTypeGuideState.kind === 'shipment')
const rows = computed(() => guideRowsFor(optTypeGuideState.kind))

// 列表与编辑页会同时缓存在标签页中，只在当前页面打开说明。
const active = ref(true)
onActivated(() => { active.value = true })
onDeactivated(() => { active.value = false })
const visible = computed({
  get: () => active.value && optTypeGuideState.visible,
  set: value => { if (active.value) optTypeGuideState.visible = value }
})
function openCount() {
  openOptTypeGuide(props.kind, props.typeValue, 'count')
}
</script>

<style scoped>
.order-type-note {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 2px 14px;
  margin: -5px 0 15px;
  padding: 8px 12px;
  background: var(--el-fill-color-light);
  border-radius: var(--el-border-radius-base);
  color: var(--el-text-color-regular);
  font-size: 13px;
  line-height: 1.65;
}
.order-type-note .el-button { font-size: inherit; }
.type-reference {
  margin-top: -18px;
  word-break: normal;
  overflow-wrap: break-word;
}
.type-reference :deep(.el-tab-pane) { max-height: 62vh; overflow: auto; }
table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 14px;
  line-height: 1.6;
  color: var(--el-text-color-regular);
}
th, td {
  text-align: left;
  padding: 13px 14px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  word-break: normal;
  overflow-wrap: break-word;
  vertical-align: top;
}
th { width: 20%; color: var(--el-text-color-primary); font-weight: 600; }
thead th {
  padding-block: 9px;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-regular);
  position: sticky;
  top: 0;
}
thead th:nth-child(2) { width: 41%; }
thead th:last-child { width: auto; }
strong { display: block; color: var(--el-text-color-primary); font-weight: 500; }
.current { background: var(--el-color-primary-light-9); }
.current th { box-shadow: inset 3px 0 var(--el-color-primary); color: var(--el-color-primary-dark-2); }
.stocktake th:first-child { width: 26%; }
.stocktake th:nth-child(2) { width: 23%; }
.stocktake td:nth-child(2) { color: var(--el-color-primary-dark-2); font-weight: 600; }
p { margin: 0 0 14px; line-height: 1.6; }
.memo { margin: 14px 0 0; font-size: 13px; }
@media (max-width: 560px) {
  table, tbody, tr, td, th { display: block; width: auto !important; }
  thead { display: none; }
  tr { padding: 10px; border-bottom: 1px solid var(--el-border-color-lighter); }
  th, td { border: 0; padding: 3px; }
  .current th { box-shadow: none; }
}
</style>
