export const ITEM_CATALOG_EXPORT_COLUMNS = [
  { id: 'itemName', zh: '商品名称', en: 'Item name' },
  { id: 'skuCode', zh: 'SKU编码', en: 'SKU code' },
  { id: 'itemCategory', zh: '商品分类', en: 'Category' },
  { id: 'itemBrand', zh: '商品品牌', en: 'Brand' },
  { id: 'itemCondition', zh: '成色', en: 'Condition' },
  { id: 'year', zh: '年份', en: 'Year' },
  { id: 'costPrice', zh: '成本价', en: 'Cost price', price: 'cost' },
  { id: 'defaultQty', zh: '数量', en: 'Quantity' },
  { id: 'sellingPrice', zh: '销售价', en: 'Selling price', price: 'selling' },
  { id: 'authAgency', zh: '鉴定机构', en: 'Authentication agency' },
  { id: 'model', zh: '包型', en: 'Model' },
  { id: 'material', zh: '材质', en: 'Material' },
  { id: 'exteriorMaterial', zh: '外观材质', en: 'Exterior material' },
  { id: 'countryOfOrigin', zh: '产地', en: 'Country of origin' },
  { id: 'defect', zh: '瑕疵', en: 'Defect' },
  { id: 'cared', zh: '是否已护理', en: 'Cared' },
  { id: 'accessories', zh: '配件', en: 'Accessories' },
  { id: 'size', zh: '尺寸', en: 'Size' },
  { id: 'bagWidth', zh: '长（英寸）', en: 'Length (inch)' },
  { id: 'bagDepth', zh: '宽（英寸）', en: 'Width (inch)' },
  { id: 'bagHeight', zh: '高（英寸）', en: 'Height (inch)' },
  { id: 'consignInfo', zh: '采购人', en: 'Purchaser' },
  { id: 'itemRemark', zh: '备注', en: 'Remark' }
]

export const INVENTORY_EXTRA_EXPORT_COLUMNS = [
  { id: 'supplierName', zh: '供应商', en: 'Supplier' },
  { id: 'warehouseName', zh: '仓库', en: 'Warehouse' },
  { id: 'rootWarehouseName', zh: '一级仓库', en: 'Root warehouse' },
  { id: 'roomName', zh: '房间', en: 'Room' },
  { id: 'quantity', zh: '库存数量', en: 'Inventory quantity' },
  { id: 'firstActualReceiptTime', zh: '首次入库时间', en: 'First inbound time' },
  { id: 'receiptTime', zh: '本库位首次入库时间', en: 'First inbound at this location' },
  { id: 'shipmentTime', zh: '本库位最后出库时间', en: 'Last outbound at this location' },
  { id: 'outboundPlatform', zh: '出库平台', en: 'Outbound platform' },
  { id: 'turnoverDays', zh: '周转天数', en: 'Turnover days' },
  { id: 'avgReceiptCost', zh: '平均成本价', en: 'Average cost', price: 'cost' },
  { id: 'avgShipmentPrice', zh: '平均销售价', en: 'Average selling price', price: 'selling' },
  { id: 'totalProfit', zh: '利润', en: 'Profit', price: 'both' }
]

export const UNSTOCKED_EXTRA_EXPORT_COLUMNS = [
  { id: 'neverInbound', zh: '状态', en: 'Status' },
  { id: 'createBy', zh: '创建人', en: 'Creator' },
  { id: 'createTime', zh: '创建时间', en: 'Created at' }
]

export const HISTORY_EXTRA_EXPORT_COLUMNS = [
  { id: 'orderNo', zh: '操作单号', en: 'Operation no.' },
  { id: 'orderType', zh: '订单类型', en: 'Order type' },
  { id: 'warehouseName', zh: '仓库', en: 'Warehouse' },
  { id: 'sourceLocation', zh: '来源位置', en: 'Source location' },
  { id: 'targetLocation', zh: '目标位置', en: 'Target location' },
  { id: 'beforeQuantity', zh: '操作前', en: 'Qty before' },
  { id: 'afterQuantity', zh: '操作后', en: 'Qty after' },
  { id: 'changeQuantity', zh: '数量', en: 'Quantity' },
  { id: 'amount', zh: '金额', en: 'Amount' },
  { id: 'createBy', zh: '操作人', en: 'Operator' },
  { id: 'operateTime', zh: '操作时间', en: 'Operation time' }
]

export function visibleItemExportColumns(columns, canViewCost, canViewSelling) {
  return (columns || []).filter(column => {
    if (column.price === 'cost') return canViewCost
    if (column.price === 'selling') return canViewSelling
    if (column.price === 'both') return canViewCost && canViewSelling
    return true
  })
}

export function isItemExportAborted(error) {
  return (
    error?.code === 'ERR_CANCELED' ||
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError' ||
    error?.message === 'canceled' ||
    error?.message === 'EXPORT_ABORTED'
  )
}
