import { reactive } from 'vue'

export const optTypeGuideState = reactive({
  page: 'types',
  visible: false,
  kind: 'receipt',
  focusValue: '',
})

export function openOptTypeGuide(kind, typeValue, page = 'types') {
  optTypeGuideState.page = page
  optTypeGuideState.kind = kind === 'shipment' ? 'shipment' : 'receipt'
  optTypeGuideState.focusValue = typeValue == null || typeValue === '' ? '' : String(typeValue)
  optTypeGuideState.visible = true
}
