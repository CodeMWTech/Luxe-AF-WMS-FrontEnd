export const WMS_EXPORT_HEADER_MAP = {
  '首次入库时间': 'First Inbound Time',
  '本库位首次入库时间': 'First Inbound at This Location',
  '本库位最后出库时间': 'Last Outbound at This Location',
  '\u5546\u54c1\u540d\u79f0': 'Item Name',
  '\u5546\u54c1\u56fe\u7247': 'Item Image',
  'SKU\u7f16\u53f7': 'SKU Code',
  'SKU\u7f16\u7801': 'SKU Code',
  '\u5206\u7c7b': 'Category',
  '\u5546\u54c1\u5206\u7c7b': 'Item Category',
  '\u54c1\u724c': 'Brand',
  '\u5546\u54c1\u54c1\u724c': 'Item Brand',
  '\u6210\u8272': 'Condition',
  '\u5e74\u4efd': 'Year',
  '\u6210\u672c\u4ef7': 'Cost Price',
  '\u9500\u552e\u4ef7': 'Selling Price',
  '商品管理成本价': 'Item Cost Price',
  '商品管理销售价': 'Item Selling Price',
  '最近售出时间': 'Latest Sale',
  '\u6750\u8d28': 'Material',
  '\u7455\u75b5': 'Defect',
  '\u7f3a\u9677': 'Defect',
  '\u914d\u4ef6': 'Accessories',
  // 完整短语必须保留，避免「未护理」被短词「护理」替换成「未Care」
  '\u5df2\u62a4\u7406': 'Cared',
  '\u672a\u62a4\u7406': 'Not Cared',
  '\u62a4\u7406': 'Care',
  '\u662f\u5426\u5df2\u62a4\u7406': 'Cared',
  '\u9274\u5b9a\u673a\u6784': 'Agency',
  '\u91c7\u8d2d\u4eba': 'Purchaser',
  '\u5bc4\u552e\u4fe1\u606f': 'Purchaser',
  '\u5bc4\u5356\u4fe1\u606f': 'Purchaser',
  '\u9ed8\u8ba4\u6570\u91cf': 'Default Qty',
  '\u5907\u6ce8': 'Remark',
  '\u521b\u5efa\u4eba': 'Creator',
  '\u521b\u5efa\u65f6\u95f4': 'Created At',
  '\u72b6\u6001': 'Status',
  '\u4ed3\u5e93': 'Warehouse',
  '\u6e90\u4ed3\u5e93': 'Source Warehouse',
  '\u76ee\u6807\u4ed3\u5e93': 'Target Warehouse',
  '\u5e93\u5b58\u6570\u91cf': 'Stock Qty',
  '\u5165\u5e93\u65f6\u95f4': 'Inbound Time',
  '\u51fa\u5e93\u65f6\u95f4': 'Outbound Time',
  '\u5468\u8f6c\u5929\u6570': 'Turnover Days',
  '\u5e73\u5747\u6210\u672c\u4ef7': 'Avg Cost Price',
  '\u5e73\u5747\u9500\u552e\u4ef7': 'Avg Selling Price',
  '\u5229\u6da6': 'Profit',
  '\u5355\u53f7': 'Order No.',
  '\u8ba2\u5355\u53f7': 'Order No.',
  '\u4e1a\u52a1\u5355\u53f7': 'Business Order No.',
  '\u5165\u5e93\u5355\u53f7': 'Inbound Order No.',
  '\u51fa\u5e93\u5355\u53f7': 'Outbound Order No.',
  '\u79fb\u5e93\u5355\u53f7': 'Transfer Order No.',
  '\u76d8\u5e93\u5355\u53f7': 'Stocktake Order No.',
  '\u64cd\u4f5c\u5355\u53f7': 'Operation No.',
  '\u6570\u91cf': 'Quantity',
  '\u91d1\u989d': 'Amount',
  '\u91d1\u989d($)': 'Amount($)',
  '\u91d1\u989d($USD)': 'Amount ($USD)',
  '\u603b\u6570\u91cf': 'Total Quantity',
  '\u603b\u91d1\u989d': 'Total Amount',
  '\u5165\u5e93\u72b6\u6001': 'Inbound Status',
  '\u51fa\u5e93\u72b6\u6001': 'Outbound Status',
  '\u79fb\u5e93\u72b6\u6001': 'Transfer Status',
  '\u76d8\u5e93\u72b6\u6001': 'Stocktake Status',
  '\u5165\u5e93\u7c7b\u578b': 'Inbound Type',
  '\u51fa\u5e93\u7c7b\u578b': 'Outbound Type',
  '\u64cd\u4f5c\u65f6\u95f4': 'Operation Time',
  '\u64cd\u4f5c\u4eba': 'Operator',
  '\u66f4\u65b0\u65f6\u95f4': 'Updated At',
  '\u66f4\u65b0\u4eba': 'Updated By',
  '\u5e73\u53f0': 'Platform',
  '\u8d27\u4e3b': 'Owner',
  '\u5546\u6237': 'Merchant',
  '\u6761\u7801': 'Barcode',
  '\u5305\u578b': 'Model',
  '\u5c3a\u5bf8': 'Size',
  '\u957f\uff08\u82f1\u5bf8\uff09': 'Bag Width (inch)',
  '\u5bbd\uff08\u82f1\u5bf8\uff09': 'Bag Depth (inch)',
  '\u9ad8\uff08\u82f1\u5bf8\uff09': 'Bag Height (inch)',
  '\u957f\uff08\u5398\u7c73\uff09': 'Bag Width (cm)',
  '\u5bbd\uff08\u5398\u7c73\uff09': 'Bag Depth (cm)',
  '\u9ad8\uff08\u5398\u7c73\uff09': 'Bag Height (cm)',
  '\u5916\u89c2\u6750\u8d28': 'Exterior Material',
  '\u4ea7\u5730': 'Country of Origin',
  '\u51fa\u5e93\u5e73\u53f0': 'Outbound Platform',
  '\u662f\u5426\u5df2\u62a4\u7406': 'Cared',
  '\u4e00\u7ea7\u4ed3\u5e93': 'Root Warehouse',
  '\u623f\u95f4': 'Room',
  // Sheet names / common modules
  '\u672a\u5165\u5e93\u5546\u54c1': 'Unstocked Items',
  '\u672a\u5165\u5e93': 'Not Inbound',
  '\u5546\u54c1\u4fe1\u606f': 'Item Info',
  '\u5e93\u5b58': 'Inventory',
  '\u5e93\u5b58\u7edf\u8ba1': 'Inventory Statistics',
  '\u5e93\u5b58\u8bb0\u5f55': 'Inventory History',
  '\u5458\u5de5\u6863\u6848': 'Employee Archive',
  '\u5546\u54c1\u54c1\u724c': 'Item Brand',
  '\u5f80\u6765\u5355\u4f4d': 'Merchant',
  '\u4f9b\u5e94\u5546': 'Supplier',
  '\u5df2\u91c7\u8d2d\u5546\u54c1': 'Purchased Items',
  '\u5df2\u7ed3\u7b97\u8bb0\u5f55': 'Settlement Records',
  '\u7528\u6237\u6570\u636e': 'User Data',
  '\u89d2\u8272\u6570\u636e': 'Role Data',
  '\u5c97\u4f4d\u6570\u636e': 'Post Data',
  '\u5b57\u5178\u7c7b\u578b': 'Dict Type',
  '\u5b57\u5178\u6570\u636e': 'Dict Data',
  '\u53c2\u6570\u6570\u636e': 'Config Data',
  '\u64cd\u4f5c\u65e5\u5fd7': 'Operation Log',
  '\u767b\u5f55\u65e5\u5fd7': 'Login Log',
  // HR employee roster
  '\u5458\u5de5\u7f16\u53f7': 'Employee No.',
  '\u59d3\u540d': 'Name',
  '\u82f1\u6587\u540d': 'English Name',
  '\u6027\u522b': 'Gender',
  '\u51fa\u751f\u65e5\u671f': 'Date of Birth',
  '\u8054\u7cfb\u7535\u8bdd': 'Phone',
  '\u90ae\u7bb1': 'Email',
  '\u5730\u5740': 'Address',
  '\u7d27\u6025\u8054\u7cfb\u4eba': 'Emergency Contact',
  '\u7d27\u6025\u8054\u7cfb\u4eba\u7535\u8bdd': 'Emergency Phone',
  '\u90e8\u95e8': 'Department',
  '\u5c97\u4f4d': 'Position',
  '\u5165\u804c\u65e5\u671f': 'Hire Date',
  '\u8bd5\u7528\u671f\u5f00\u59cb': 'Probation Start',
  '\u8bd5\u7528\u671f\u7ed3\u675f': 'Probation End',
  '\u8f6c\u6b63\u65e5\u671f': 'Confirmation Date',
  '\u5458\u5de5\u72b6\u6001': 'Employee Status',
  '\u76f4\u5c5e\u4e0a\u7ea7': 'Direct Manager',
  '\u5de5\u4f5c\u5730\u70b9': 'Work Location',
  '\u7a0e\u52a1\u8eab\u4efd': 'Tax Form Type',
  '\u85aa\u8d44\u7c7b\u578b': 'Salary Type',
  '\u57fa\u672c\u5de5\u8d44': 'Base Salary',
  '\u5de5\u8d44\u8d26\u6237\u4fe1\u606f': 'Bank Account Info',
  '\u5408\u540c\u5f00\u59cb': 'Contract Start',
  '\u5408\u540c\u7ed3\u675f': 'Contract End',
  '\u5408\u540c\u7c7b\u578b': 'Contract Type',
  // Inventory history
  '\u8ba2\u5355\u7c7b\u578b': 'Order Type',
  '\u64cd\u4f5c\u524d': 'Before',
  '\u64cd\u4f5c\u540e': 'After',
  // Vendor purchased / settlement
  '\u5546\u54c1\u6570\u91cf': 'Item Qty',
  '\u672a\u5165\u5e93\u6570\u91cf': 'Unstocked Qty',
  '\u5df2\u5165\u5e93\u6570\u91cf': 'Received Qty',
  '\u5546\u54c1\u4e0a\u67b6\u65f6\u95f4': 'Listed At',
  '\u9996\u6b21\u5165\u5e93\u65f6\u95f4': 'First Inbound Time',
  '\u5f53\u524d\u5e93\u5b58\u6570\u91cf': 'Current Stock Qty',
  '\u5df2\u552e\u6570\u91cf': 'Sold Qty',
  '\u6700\u540e\u552e\u5356\u65f6\u95f4': 'Last Sold At',
  '\u9000\u8d27\u6570\u91cf': 'Returned Qty',
  '\u7ed3\u7b97\u5355\u4ef7($USD)': 'Unit Cost ($USD)',
  '\u7d2f\u8ba1\u5df2\u7ed3\u7b97\u91d1\u989d($USD)': 'Settled Amount ($USD)',
  '\u603b\u7ed3\u7b97\u91d1\u989d($USD)': 'Total Settlement ($USD)',
  '\u5f85\u7ed3\u7b97/\u62b5\u6263\u91d1\u989d($USD)': 'Pending / Deduction ($USD)',
  '\u7d2f\u8ba1\u9000\u8d27\u62b5\u6263\u91d1\u989d($USD)': 'Return Deduction ($USD)',
  '\u7ed3\u7b97\u5355\u53f7': 'Settlement No.',
  '\u5e01\u79cd': 'Currency',
  'SKU\u6570\u91cf': 'SKU Count',
  '\u9500\u552e\u6210\u672c\u603b\u989d': 'Gross Sales Cost',
  '\u9000\u8d27\u62b5\u6263\u91d1\u989d': 'Return Deduction',
  '\u603b\u7ed3\u7b97\u91d1\u989d': 'Total Settlement',
  '\u7ed3\u7b97\u524d\u7d2f\u8ba1\u91d1\u989d': 'Amount Before Settlement',
  '\u672c\u6b21\u7ed3\u7b97\u91d1\u989d': 'This Settlement Amount',
  '\u9884\u89c8\u751f\u6210\u65f6\u95f4': 'Preview Generated At',
  '\u786e\u8ba4\u4eba': 'Confirmed By',
  '\u786e\u8ba4\u65f6\u95f4': 'Confirmed At',
  '\u8ba1\u7b97\u7248\u672c': 'Calc Version',
  '\u660e\u7ec6SKU': 'Detail SKU',
  '\u660e\u7ec6\u5546\u54c1\u540d\u79f0': 'Detail Item Name',
  '\u660e\u7ec6\u5546\u54c1\u6570\u91cf': 'Detail Item Qty',
  '\u660e\u7ec6\u5df2\u552e\u6570\u91cf': 'Detail Sold Qty',
  '\u660e\u7ec6\u9000\u8d27\u6570\u91cf': 'Detail Returned Qty',
  '\u660e\u7ec6\u51c0\u7ed3\u7b97\u6570\u91cf': 'Detail Net Qty',
  '\u660e\u7ec6\u7ed3\u7b97\u5355\u4ef7': 'Detail Unit Price',
  '\u660e\u7ec6\u9500\u552e\u6210\u672c': 'Detail Gross Cost',
  '\u660e\u7ec6\u9000\u8d27\u62b5\u6263\u91d1\u989d': 'Detail Return Deduction',
  '\u660e\u7ec6\u603b\u7ed3\u7b97\u91d1\u989d': 'Detail Total Settlement',
  '\u660e\u7ec6\u7ed3\u7b97\u524d\u7d2f\u8ba1\u91d1\u989d': 'Detail Amount Before Settlement',
  '\u660e\u7ec6\u672c\u6b21\u7ed3\u7b97\u91d1\u989d': 'Detail This Settlement',
  '\u660e\u7ec6\u7ed3\u7b97\u7c7b\u578b': 'Detail Settlement Type',
  '\u660e\u7ec6\u5907\u6ce8': 'Detail Remark',
  '\u5b9e\u9645\u5e93\u5b58': 'System Qty',
  '\u76d8\u70b9\u5230\u7684\u5e93\u5b58': 'Counted Qty',
  '\u5dee\u989d': 'Difference',
  '\u5e93\u4f4d\u660e\u7ec6': 'By Location',
  'SKU\u6c47\u603b': 'SKU Summary',
  '\u6765\u6e90\u4ed3\u5e93': 'Source Location',
  'SKU\u5408\u8ba1\u5dee\u989d': 'SKU Net Diff',
  '\u5206\u6790': 'Analysis',
  '\u7cfb\u7edf\u5e93\u5b58\u5408\u8ba1': 'System Qty Total',
  '\u5b9e\u76d8\u5408\u8ba1': 'Counted Qty Total',
  '\u5dee\u989d\u5408\u8ba1': 'Net Difference',
  '\u6d89\u53ca\u5e93\u4f4d': 'Locations'
}

export function getExportLanguagePayload(isEnglish) {
  const language = isEnglish ? 'en' : 'zh-cn'
  return {
    language,
    lang: language,
    locale: language,
    contentLanguage: isEnglish ? 'en_US' : 'zh_CN'
  }
}

export function getExportLanguageHeaders(isEnglish) {
  return {
    'Content-Language': isEnglish ? 'en_US' : 'zh_CN',
    'Accept-Language': isEnglish ? 'en-US,en;q=0.9' : 'zh-CN,zh;q=0.9'
  }
}

export function downloadXlsx(data, filename) {
  const blob = data instanceof Blob
    ? data
    : new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.URL.revokeObjectURL(url)
}

const crcTable = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    }
    table[i] = c >>> 0
  }
  return table
})()

function crc32(data) {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i++) {
    crc = crcTable[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function readUInt16(data, offset) {
  return data[offset] | (data[offset + 1] << 8)
}

function readUInt32(data, offset) {
  return (data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16) | (data[offset + 3] << 24)) >>> 0
}

function writeUInt16(target, offset, value) {
  target[offset] = value & 0xff
  target[offset + 1] = (value >>> 8) & 0xff
}

function writeUInt32(target, offset, value) {
  target[offset] = value & 0xff
  target[offset + 1] = (value >>> 8) & 0xff
  target[offset + 2] = (value >>> 16) & 0xff
  target[offset + 3] = (value >>> 24) & 0xff
}

function findEndOfCentralDirectory(data) {
  const minOffset = Math.max(0, data.length - 0xffff - 22)
  for (let offset = data.length - 22; offset >= minOffset; offset--) {
    if (readUInt32(data, offset) === 0x06054b50) return offset
  }
  return -1
}

async function inflateRaw(data) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Failed to export file')
  }
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function getZipEntryContent(zipData, entry) {
  const compressed = zipData.slice(entry.dataOffset, entry.dataOffset + entry.compressedSize)
  if (entry.method === 0) return compressed
  if (entry.method === 8) return inflateRaw(compressed)
  throw new Error('Failed to export file')
}

function replaceHeaderText(xmlText, headerMap) {
  let next = xmlText
  Object.entries(headerMap)
    .sort((a, b) => b[0].length - a[0].length)
    .forEach(([source, target]) => {
      next = next.split(source).join(target)
    })
  return next
}

function parseZipEntries(zipData) {
  const decoder = new TextDecoder()
  const endOffset = findEndOfCentralDirectory(zipData)
  if (endOffset < 0) throw new Error('Failed to export file')

  const entryCount = readUInt16(zipData, endOffset + 10)
  let centralOffset = readUInt32(zipData, endOffset + 16)
  const entries = []

  for (let i = 0; i < entryCount; i++) {
    if (readUInt32(zipData, centralOffset) !== 0x02014b50) throw new Error('Failed to export file')

    const flags = readUInt16(zipData, centralOffset + 8)
    const method = readUInt16(zipData, centralOffset + 10)
    const crc = readUInt32(zipData, centralOffset + 16)
    const compressedSize = readUInt32(zipData, centralOffset + 20)
    const uncompressedSize = readUInt32(zipData, centralOffset + 24)
    const nameLength = readUInt16(zipData, centralOffset + 28)
    const extraLength = readUInt16(zipData, centralOffset + 30)
    const commentLength = readUInt16(zipData, centralOffset + 32)
    const localHeaderOffset = readUInt32(zipData, centralOffset + 42)
    const nameBytes = zipData.slice(centralOffset + 46, centralOffset + 46 + nameLength)
    const name = decoder.decode(nameBytes)

    if (readUInt32(zipData, localHeaderOffset) !== 0x04034b50) throw new Error('Failed to export file')
    const localNameLength = readUInt16(zipData, localHeaderOffset + 26)
    const localExtraLength = readUInt16(zipData, localHeaderOffset + 28)
    const dataOffset = localHeaderOffset + 30 + localNameLength + localExtraLength

    entries.push({
      name,
      nameBytes,
      flags,
      method,
      crc,
      compressedSize,
      uncompressedSize,
      dataOffset
    })

    centralOffset += 46 + nameLength + extraLength + commentLength
  }

  return entries
}

function concatUint8Arrays(parts, totalLength) {
  const result = new Uint8Array(totalLength)
  let offset = 0
  parts.forEach(part => {
    result.set(part, offset)
    offset += part.length
  })
  return result
}

function buildZip(entries) {
  const localParts = []
  const centralParts = []
  let offset = 0

  entries.forEach(entry => {
    const localHeader = new Uint8Array(30 + entry.nameBytes.length)
    writeUInt32(localHeader, 0, 0x04034b50)
    writeUInt16(localHeader, 4, 20)
    writeUInt16(localHeader, 6, entry.flags & ~0x08)
    writeUInt16(localHeader, 8, entry.method)
    writeUInt32(localHeader, 14, entry.crc)
    writeUInt32(localHeader, 18, entry.compressedSize)
    writeUInt32(localHeader, 22, entry.uncompressedSize)
    writeUInt16(localHeader, 26, entry.nameBytes.length)
    localHeader.set(entry.nameBytes, 30)
    localParts.push(localHeader, entry.compressedData)

    const centralHeader = new Uint8Array(46 + entry.nameBytes.length)
    writeUInt32(centralHeader, 0, 0x02014b50)
    writeUInt16(centralHeader, 4, 20)
    writeUInt16(centralHeader, 6, 20)
    writeUInt16(centralHeader, 8, entry.flags & ~0x08)
    writeUInt16(centralHeader, 10, entry.method)
    writeUInt32(centralHeader, 16, entry.crc)
    writeUInt32(centralHeader, 20, entry.compressedSize)
    writeUInt32(centralHeader, 24, entry.uncompressedSize)
    writeUInt16(centralHeader, 28, entry.nameBytes.length)
    writeUInt32(centralHeader, 42, offset)
    centralHeader.set(entry.nameBytes, 46)
    centralParts.push(centralHeader)

    offset += localHeader.length + entry.compressedData.length
  })

  const centralOffset = offset
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0)
  const endHeader = new Uint8Array(22)
  writeUInt32(endHeader, 0, 0x06054b50)
  writeUInt16(endHeader, 8, entries.length)
  writeUInt16(endHeader, 10, entries.length)
  writeUInt32(endHeader, 12, centralSize)
  writeUInt32(endHeader, 16, centralOffset)

  const totalLength = offset + centralSize + endHeader.length
  return concatUint8Arrays([...localParts, ...centralParts, endHeader], totalLength)
}

export async function translateXlsxHeaders(blobData, headerMap = WMS_EXPORT_HEADER_MAP) {
  const zipData = new Uint8Array(await blobData.arrayBuffer())
  const encoder = new TextEncoder()
  const decoder = new TextDecoder()
  const entries = parseZipEntries(zipData)

  const translatedEntries = await Promise.all(entries.map(async entry => {
    const shouldTranslate = /^xl\/(sharedStrings|workbook|worksheets\/.*)\.xml$/i.test(entry.name)
    if (!shouldTranslate) {
      return {
        ...entry,
        compressedData: zipData.slice(entry.dataOffset, entry.dataOffset + entry.compressedSize)
      }
    }

    const content = await getZipEntryContent(zipData, entry)
    const xmlText = decoder.decode(content)
    const translatedText = replaceHeaderText(xmlText, headerMap)
    if (translatedText === xmlText) {
      return {
        ...entry,
        compressedData: zipData.slice(entry.dataOffset, entry.dataOffset + entry.compressedSize)
      }
    }

    const translatedData = encoder.encode(translatedText)
    return {
      ...entry,
      method: 0,
      crc: crc32(translatedData),
      compressedSize: translatedData.length,
      uncompressedSize: translatedData.length,
      compressedData: translatedData
    }
  }))

  return buildZip(translatedEntries)
}

export async function prepareLanguageXlsx(blobData, isEnglish, headerMap = WMS_EXPORT_HEADER_MAP) {
  return isEnglish ? translateXlsxHeaders(blobData, headerMap) : blobData
}
