import request from '@/utils/request'

// 查询入库单列表
export function listReceiptOrder(query) {
  return request({
    url: '/wms/receiptOrder/list',
    method: 'get',
    params: query
  })
}

// 查询入库单详细
export function getReceiptOrder(id) {
  return request({
    url: '/wms/receiptOrder/' + id,
    method: 'get'
  })
}

// 新增入库单
export function addReceiptOrder(data) {
  return request({
    url: '/wms/receiptOrder',
    method: 'post',
    data: data
  })
}

// 修改入库单
export function updateReceiptOrder(data) {
  return request({
    url: '/wms/receiptOrder',
    method: 'put',
    data: data
  })
}

// 删除入库单
export function delReceiptOrder(id) {
  return request({
    url: '/wms/receiptOrder/' + id,
    method: 'delete'
  })
}

export function exportReceiptOrder(id, config = {}) {
  return request({
    url: '/wms/receiptOrder/export/' + id,
    method: 'post',
    responseType: 'blob',
    ...config
  })
}

export function getReceiptBatchExportOperators() {
  return request({
    url: '/wms/receiptOrder/batch-export/operators',
    method: 'get'
  })
}

export function previewReceiptBatchExport(data = {}) {
  return request({
    url: '/wms/receiptOrder/batch-export/preview',
    method: 'post',
    data
  })
}

export function batchExportReceiptOrders(data = {}, config = {}) {
  return request({
    url: '/wms/receiptOrder/batch-export',
    method: 'post',
    data,
    responseType: 'blob',
    ...config
  })
}

// 执行入库
export function warehousing(data) {
  return request({
    url: '/wms/receiptOrder/warehousing',
    method: 'post',
    data: data
  })
}

// 生成入库单号
export function generateReceiptOrderNo() {
  return request({
    url: '/wms/receiptOrder/generate/no',
    method: 'get'
  })
}
