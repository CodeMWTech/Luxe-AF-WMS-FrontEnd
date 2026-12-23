import { reactive } from 'vue'

export const optTypeGuideState = reactive({
  visible: false,
  kind: 'receipt',
  focusValue: '',
})

export function openOptTypeGuide(kind, typeValue) {
  optTypeGuideState.kind = kind === 'shipment' ? 'shipment' : 'receipt'
  optTypeGuideState.focusValue = typeValue == null || typeValue === '' ? '' : String(typeValue)
  optTypeGuideState.visible = true
}
