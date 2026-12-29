<template>
  <el-tooltip :content="tr('查看类型说明')" placement="top">
    <el-icon class="opt-type-guide-icon" role="button" tabindex="0" :aria-label="tr('查看类型说明')"
      @click.stop.prevent="open" @keydown.enter.stop.prevent="open" @keydown.space.stop.prevent="open"><InfoFilled /></el-icon>
  </el-tooltip>
</template>

<script setup>
import { InfoFilled } from '@element-plus/icons-vue'
import useSettingsStore from '@/store/modules/settings'
import { translateByMap } from '@/locales/runtime-map'
import { openOptTypeGuide } from './optTypeGuideState'

const props = defineProps({
  kind: { type: String, required: true },
  typeValue: { type: [String, Number], default: '' },
})

const settingsStore = useSettingsStore()
const tr = (text) => translateByMap(text, settingsStore.language || 'zh-cn')

function open() {
  openOptTypeGuide(props.kind, props.typeValue)
}
</script>

<style scoped>
.opt-type-guide-icon {
  margin-left: 4px;
  font-size: 12px;
  color: #c0c4cc;
  cursor: pointer;
  vertical-align: middle;
}

.opt-type-guide-icon:hover {
  color: #1677ff;
}
</style>
