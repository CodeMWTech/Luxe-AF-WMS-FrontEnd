<template>
  <el-dialog
    :model-value="modelValue"
    :title="tr('选择导出字段')"
    width="760px"
    append-to-body
    destroy-on-close
    class="item-export-options-dialog"
    :close-on-click-modal="false"
    :close-on-press-escape="true"
    :show-close="true"
    :before-close="handleBeforeClose"
    @close="emit('update:modelValue', false)"
  >
    <el-alert
      :title="tr('默认勾选商品建档时填写的全部字段。含图片会附加原图链接，导出更慢。')"
      type="info"
      :closable="false"
      show-icon
      class="mb12"
    />
    <el-form label-width="88px" class="export-file-form" @submit.prevent>
      <el-form-item :label="tr('文件名')">
        <el-input
          v-model="fileName"
          :disabled="loading"
          :placeholder="defaultStem"
          maxlength="80"
          clearable
        >
          <template #append>.xlsx</template>
        </el-input>
        <div class="export-file-hint">{{ tr('可不填，将使用默认文件名') }}：{{ defaultStem }}.xlsx</div>
      </el-form-item>
    </el-form>
    <el-checkbox-group v-model="selectedIds" :disabled="loading">
      <div class="export-field-block">
        <div class="export-field-head">
          <h4>{{ tr('建档信息') }}</h4>
          <el-checkbox
            :model-value="allCatalogChecked"
            :indeterminate="catalogIndeterminate"
            :disabled="loading"
            @change="toggleGroup(catalogColumns, $event)"
            @click.stop
          >
            {{ tr('全选') }}
          </el-checkbox>
        </div>
        <div class="export-field-checks">
          <el-checkbox v-for="column in catalogColumns" :key="column.id" :label="column.id">
            {{ isEn ? column.en : column.zh }}
          </el-checkbox>
        </div>
      </div>
      <div v-if="extraColumns.length" class="export-field-block">
        <div class="export-field-head">
          <h4>{{ tr('本页字段') }}</h4>
          <el-checkbox
            :model-value="allExtraChecked"
            :indeterminate="extraIndeterminate"
            :disabled="loading"
            @change="toggleGroup(extraColumns, $event)"
            @click.stop
          >
            {{ tr('全选') }}
          </el-checkbox>
        </div>
        <div class="export-field-checks">
          <el-checkbox v-for="column in extraColumns" :key="'extra-' + column.id" :label="column.id">
            {{ isEn ? column.en : column.zh }}
          </el-checkbox>
        </div>
      </div>
    </el-checkbox-group>
    <div v-if="loading" class="export-progress">
      <el-icon class="is-loading export-progress-icon"><Loading /></el-icon>
      <div class="export-progress-text">{{ progressText }}</div>
      <div class="export-progress-elapsed">{{ elapsedText }}</div>
    </div>
    <template #footer>
      <el-button @click="cancelExport">{{ loading ? tr('取消导出') : tr('取消') }}</el-button>
      <el-button :loading="loading" :disabled="loading" @click="confirm(false)">{{ tr('快速导出（不含图片）') }}</el-button>
      <el-button type="primary" :loading="loading" :disabled="loading" @click="confirm(true)">{{ tr('导出含图片') }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Loading } from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  catalogColumns: { type: Array, default: () => [] },
  extraColumns: { type: Array, default: () => [] },
  defaultFileName: { type: String, default: 'export.xlsx' },
  loading: { type: Boolean, default: false },
  isEn: { type: Boolean, default: false },
  tr: { type: Function, required: true }
})

const emit = defineEmits(['update:modelValue', 'confirm', 'abort'])

const selectedIds = ref([])
const fileName = ref('')
const pendingIncludeImages = ref(false)
const elapsedSeconds = ref(0)
let elapsedTimer = null

const allIds = computed(() => [
  ...props.catalogColumns.map(column => column.id),
  ...props.extraColumns.map(column => column.id)
])

const defaultStem = computed(() => stem(props.defaultFileName))

const progressText = computed(() =>
  pendingIncludeImages.value
    ? props.tr('正在导出含图片的 Excel，请稍候，不要关闭窗口')
    : props.tr('正在导出 Excel，请稍候，不要关闭窗口')
)

const elapsedText = computed(() => {
  const minutes = Math.floor(elapsedSeconds.value / 60)
  const seconds = elapsedSeconds.value % 60
  const clock = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  return `${props.tr('已用时')} ${clock}`
})

watch(
  () => props.modelValue,
  visible => {
    if (visible) {
      selectedIds.value = [...allIds.value]
      fileName.value = defaultStem.value
      pendingIncludeImages.value = false
      elapsedSeconds.value = 0
    }
  }
)

watch(
  () => props.loading,
  loading => {
    stopElapsed()
    if (loading) {
      elapsedSeconds.value = 0
      elapsedTimer = window.setInterval(() => {
        elapsedSeconds.value += 1
      }, 1000)
    }
  }
)

onBeforeUnmount(stopElapsed)

const allCatalogChecked = computed(() =>
  props.catalogColumns.length > 0 && props.catalogColumns.every(column => selectedIds.value.includes(column.id))
)
const catalogIndeterminate = computed(() => {
  const count = props.catalogColumns.filter(column => selectedIds.value.includes(column.id)).length
  return count > 0 && count < props.catalogColumns.length
})
const allExtraChecked = computed(() =>
  props.extraColumns.length > 0 && props.extraColumns.every(column => selectedIds.value.includes(column.id))
)
const extraIndeterminate = computed(() => {
  const count = props.extraColumns.filter(column => selectedIds.value.includes(column.id)).length
  return count > 0 && count < props.extraColumns.length
})

function stem(name) {
  return String(name || 'export').replace(/\.xlsx$/i, '')
}

function resolveFileName() {
  const raw = (fileName.value || defaultStem.value).trim()
  const cleaned = raw.replace(/[\\/:*?"<>|]/g, '_').replace(/\.xlsx$/i, '')
  return `${cleaned || defaultStem.value}.xlsx`
}

function toggleGroup(columns, checked) {
  const ids = columns.map(column => column.id)
  if (checked) {
    selectedIds.value = [...new Set([...selectedIds.value, ...ids])]
    return
  }
  selectedIds.value = selectedIds.value.filter(id => !ids.includes(id))
}

function confirm(includeImages) {
  if (props.loading) return
  pendingIncludeImages.value = includeImages
  const allowed = new Set(allIds.value)
  const exportColumns = selectedIds.value.filter(id => allowed.has(id))
  emit('confirm', {
    exportColumns: (exportColumns.length ? exportColumns : allIds.value).join(','),
    includeImages,
    fileName: resolveFileName()
  })
}

function abortExport(reason) {
  stopElapsed()
  emit('abort', reason)
}

function cancelExport() {
  if (props.loading) {
    abortExport('user')
  }
  emit('update:modelValue', false)
}

function handleBeforeClose(done) {
  if (props.loading) {
    abortExport('user')
  }
  done()
}

function stopElapsed() {
  if (elapsedTimer) {
    window.clearInterval(elapsedTimer)
    elapsedTimer = null
  }
}
</script>

<style scoped>
.export-file-form {
  margin-bottom: 4px;
}
.export-file-hint {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}
.export-field-block {
  margin-bottom: 16px;
}
.export-field-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.export-field-head h4 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}
.export-field-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
}
.export-progress {
  margin-top: 8px;
  padding: 12px;
  border-radius: 8px;
  background: #f4f7ff;
  color: #2f54eb;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
}
.export-progress-icon {
  font-size: 22px;
}
.export-progress-text {
  font-size: 14px;
  font-weight: 600;
}
.export-progress-elapsed {
  font-size: 12px;
  color: #606266;
}
.mb12 {
  margin-bottom: 12px;
}
</style>
