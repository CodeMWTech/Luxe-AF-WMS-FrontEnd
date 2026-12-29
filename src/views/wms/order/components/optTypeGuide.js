// 与 wms_receipt_type / wms_shipment_type 的值对应，不参与提交。
export const RECEIPT_TYPE_GUIDE = [
  { value: '1', title: '生产入库', settlement: '不直接影响供应商结算。' },
  { value: '2', title: '采购入库', impact: 'purchaseImpact' },
  { value: '3', title: '退货入库', settlement: '减少净销售数量。已结算过的可能在下次结算出现抵款。' },
  { value: '4', title: '归还入库', impact: 'restockImpact' },
]

export const SHIPMENT_TYPE_GUIDE = [
  { value: '1', title: '退货出库', impact: 'returnImpact' },
  { value: '2', title: '销售出库', settlement: '计入已售数量，参与供应商结算。' },
  { value: '3', title: '调整价格出库', settlement: '不直接影响供应商结算。' },
  { value: '4', title: 'Sample样品', settlement: '不影响供应商结算。' },
]

export function guideRowsFor(kind) {
  return kind === 'shipment' ? SHIPMENT_TYPE_GUIDE : RECEIPT_TYPE_GUIDE
}

export function stocktakeCases(kind) {
  const gain = { title: 'caseFound', action: '归还入库', detail: 'found' }
  const loss = { title: 'caseLost', action: '调整价格出库', detail: 'lost' }
  const move = { title: 'caseMove', detail: 'move' }
  return kind === 'shipment' ? [loss, gain, move] : [gain, loss, move]
}
