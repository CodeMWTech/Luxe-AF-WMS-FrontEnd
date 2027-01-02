<template>
  <el-dialog
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
    :title="dialogTitle"
    width="1060px"
    top="4vh"
    append-to-body
    destroy-on-close
    class="order-batch-export-dialog"
  >
    <!-- 列表页已勾选时的模式切换 -->
    <div v-if="selectedOrders.length > 0" class="scope-switch-bar">
      <el-radio-group v-model="exportScope" size="small" @change="handleScopeChange">
        <el-radio-button label="selected">
          {{ isEn ? `Selected from list (${selectedOrders.length})` : `列表已勾选（${selectedOrders.length} 单）` }}
        </el-radio-button>
        <el-radio-button label="filter">
          {{ isEn ? 'Filter all orders' : '按条件筛选全部单据' }}
        </el-radio-button>
      </el-radio-group>
    </div>

    <!-- 顶部极简筛选栏（仅筛选模式展示） -->
    <div v-if="exportScope === 'filter'" class="filter-panel">
      <!-- 第 1 行：时间 + 操作人 + 备注 -->
      <div class="filter-row">
        <div class="filter-cell filter-cell-wide">
          <span class="filter-label">{{ isEn ? 'Date Range' : '时间范围' }}</span>
          <el-date-picker
            v-model="form.timeRange"
            type="datetimerange"
            value-format="YYYY-MM-DD HH:mm:ss"
            :default-time="defaultRangeTime"
            :shortcuts="dateShortcuts"
            :start-placeholder="isEn ? 'Start' : '开始时间'"
            :end-placeholder="isEn ? 'End' : '结束时间'"
            range-separator="~"
            clearable
            style="width: 100%"
            @change="handleFilterChange(true)"
          />
        </div>

        <div class="filter-cell">
          <span class="filter-label">{{ isEn ? 'Operator' : '操作人' }}</span>
          <el-select
            v-model="form.operators"
            multiple
            filterable
            allow-create
            default-first-option
            collapse-tags
            collapse-tags-tooltip
            clearable
            :loading="operatorsLoading"
            :placeholder="isEn ? 'All operators' : '全部操作人（可输入搜索）'"
            style="width: 100%"
            @change="handleFilterChange(true)"
          >
            <el-option v-for="op in operatorOptions" :key="op" :label="op" :value="op" />
          </el-select>
        </div>

        <div class="filter-cell filter-cell-remark">
          <span class="filter-label">{{ isEn ? 'Remark' : '备注筛选' }}</span>
          <div class="remark-inline">
            <el-select v-model="form.remarkFilter" style="width: 112px; flex-shrink: 0" @change="handleFilterChange(true)">
              <el-option :label="isEn ? 'All' : '全部'" value="ALL" />
              <el-option :label="isEn ? 'Has remark' : '仅有备注'" value="HAS_REMARK" />
              <el-option :label="isEn ? 'No remark' : '仅无备注'" value="NO_REMARK" />
            </el-select>
            <el-input
              v-model="form.remarkKeyword"
              clearable
              :disabled="form.remarkFilter === 'NO_REMARK'"
              :placeholder="isEn ? 'Search remark, e.g. data clean' : '搜备注关键词，如 data clean'"
              @input="handleFilterChange(false)"
            />
          </div>
        </div>
      </div>

      <!-- 第 2 行：状态 + 类型 + 仓库 + 供应商/平台 + 更多筛选开关 -->
      <div class="filter-row">
        <div class="filter-cell">
          <span class="filter-label">{{ isInbound ? (isEn ? 'Status' : '入库状态') : (isEn ? 'Status' : '出库状态') }}</span>
          <el-select
            v-model="form.orderStatuses"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            :placeholder="isEn ? 'All' : '全部'"
            style="width: 100%"
            @change="handleFilterChange(true)"
          >
            <el-option
              v-for="item in statusOptions"
              :key="String(item.value)"
              :label="item.label"
              :value="Number(item.value)"
            />
          </el-select>
        </div>

        <div class="filter-cell">
          <span class="filter-label">{{ isInbound ? (isEn ? 'Type' : '入库类型') : (isEn ? 'Type' : '出库类型') }}</span>
          <el-select
            v-model="form.optTypes"
            multiple
            collapse-tags
            collapse-tags-tooltip
            clearable
            :placeholder="isEn ? 'All' : '全部'"
            style="width: 100%"
            @change="handleFilterChange(true)"
          >
            <el-option
              v-for="item in typeOptions"
              :key="String(item.value)"
              :label="item.label"
              :value="Number(item.value)"
            />
          </el-select>
        </div>

        <div class="filter-cell">
          <span class="filter-label">{{ isEn ? 'Warehouse' : '仓库' }}</span>
          <el-select
            v-model="form.warehouseIds"
            multiple
            filterable
            collapse-tags
            collapse-tags-tooltip
            clearable
            :placeholder="isEn ? 'All' : '全部'"
            style="width: 100%"
            @change="handleFilterChange(true)"
          >
            <el-option v-for="wh in warehouseOptions" :key="String(wh.id)" :label="wh.warehouseName" :value="wh.id" />
          </el-select>
        </div>

        <div class="filter-cell">
          <span class="filter-label">{{ isInbound ? (isEn ? 'Supplier' : '供应商') : (isEn ? 'Platform' : '平台') }}</span>
          <el-select
            v-model="form.merchantIds"
            multiple
            filterable
            collapse-tags
            collapse-tags-tooltip
            clearable
            :placeholder="isEn ? 'All' : '全部'"
            style="width: 100%"
            @change="handleFilterChange(true)"
          >
            <el-option v-for="m in merchantOptions" :key="String(m.id)" :label="m.merchantName" :value="m.id" />
          </el-select>
        </div>

        <div class="filter-actions-cell">
          <el-button link type="primary" @click="showAdvanced = !showAdvanced">
            {{ showAdvanced ? (isEn ? 'Less' : '收起') : (isEn ? 'More' : '更多筛选') }}
            <el-icon style="margin-left: 2px"><ArrowUp v-if="showAdvanced" /><ArrowDown v-else /></el-icon>
          </el-button>
          <el-button link @click="handleResetFilters">{{ isEn ? 'Reset' : '重置' }}</el-button>
        </div>
      </div>

      <!-- 折叠区：单号 / SKU / 时间字段 -->
      <div v-if="showAdvanced" class="filter-row filter-row-advanced">
        <div class="filter-cell">
          <span class="filter-label">{{ isEn ? 'Order No / Biz No' : '单号 / 业务单号' }}</span>
          <el-input
            v-model="form.orderNoKeyword"
            clearable
            :placeholder="isEn ? 'Search or paste multiple (comma)' : '模糊查单号，多个用逗号隔开'"
            @input="handleFilterChange(false)"
          />
        </div>
        <div class="filter-cell">
          <span class="filter-label">SKU</span>
          <el-input
            v-model="form.skuCode"
            clearable
            :placeholder="isEn ? 'Orders containing SKU' : '筛选包含该 SKU 的单据'"
            @input="handleFilterChange(false)"
          />
        </div>
        <div class="filter-cell">
          <span class="filter-label">{{ isEn ? 'Time Field' : '时间依据' }}</span>
          <el-select v-model="form.timeField" style="width: 100%" @change="handleFilterChange(true)">
            <el-option :label="isEn ? 'Created Time' : '按创建时间'" value="createTime" />
            <el-option :label="isEn ? 'Updated Time' : '按更新时间'" value="updateTime" />
          </el-select>
        </div>
      </div>
    </div>

    <!-- 中间：预览区顶栏（匹配数 + 排序切换） -->
    <div class="preview-toolbar">
      <div class="preview-summary">
        <span>
          {{ isEn ? 'Matched' : '共筛选出' }}
          <strong>{{ preview.orderCount }}</strong>
          {{ isEn ? 'orders' : '张单据' }}
        </span>
        <span class="sep">·</span>
        <span>
          <strong>{{ preview.detailCount }}</strong>
          {{ isEn ? 'item lines' : '条商品明细' }}
        </span>
        <span class="sep">·</span>
        <span>
          {{ isEn ? 'Total Qty' : '总数量' }}
          <strong>{{ formatQty(preview.totalQuantity) }}</strong>
        </span>
        <span class="sep">·</span>
        <span>
          {{ isEn ? 'Total Amount' : '总金额' }}
          <strong>${{ formatMoney(preview.totalAmount) }}</strong>
        </span>
        <span v-if="exportScope === 'filter' && pickedPreviewOrders.length > 0" class="picked-badge">
          {{ isEn ? `Picked ${pickedPreviewOrders.length} to export` : `已勾选其中 ${pickedPreviewOrders.length} 单导出` }}
          <el-button link type="primary" size="small" @click="clearPickedPreview">{{ isEn ? 'Clear' : '取消勾选' }}</el-button>
        </span>
      </div>

      <div class="preview-sort">
        <span class="sort-label">{{ isEn ? 'Sort:' : '排序：' }}</span>
        <el-select v-model="form.sortDirection" size="small" style="width: 148px" @change="handleFilterChange(true)">
          <el-option :label="isEn ? 'Time: New → Old' : '时间从新到旧'" value="desc" />
          <el-option :label="isEn ? 'Time: Old → New' : '时间从旧到新'" value="asc" />
        </el-select>
      </div>
    </div>

    <div v-if="preview.exceedsLimit" class="limit-alert">
      {{ isEn
        ? `Matched orders exceed the single-export limit (${preview.maxOrderLimit}). Please narrow your filters.`
        : `匹配单据数超过单次导出上限（${preview.maxOrderLimit} 单），请先缩小时间或条件范围。` }}
    </div>

    <!-- 真实单据预览表格：所见即所得 -->
    <el-table
      ref="previewTableRef"
      v-loading="previewLoading"
      :data="preview.previewOrders"
      border
      size="small"
      height="310px"
      row-key="id"
      :empty-text="isEn ? 'No matching orders' : '当前条件下没有匹配的单据'"
      @selection-change="handlePreviewSelectionChange"
    >
      <el-table-column
        v-if="exportScope === 'filter'"
        type="selection"
        width="42"
        align="center"
        :reserve-selection="true"
      />
      <el-table-column :label="isInbound ? (isEn ? 'Inbound Order No' : '入库单号') : (isEn ? 'Outbound Order No' : '出库单号')" min-width="175" show-overflow-tooltip>
        <template #default="{ row }">
          <div>
            <el-button link type="primary" class="order-no-link" @click="openOrderDetailDialog(row)">
              {{ row.orderNo }}
            </el-button>
          </div>
          <div v-if="row.bizOrderNo" class="order-no-sub">{{ row.bizOrderNo }}</div>
        </template>
      </el-table-column>
      <el-table-column :label="isEn ? 'Type / Status' : '类型 / 状态'" width="135" show-overflow-tooltip>
        <template #default="{ row }">
          <div>{{ row.optTypeLabel || '-' }}</div>
          <div class="sub-text">{{ row.statusLabel || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column :label="isEn ? 'Warehouse' : '仓库'" prop="warehouseName" min-width="130" show-overflow-tooltip />
      <el-table-column :label="isEn ? 'Qty / Amount' : '数量 / 金额'" width="120" align="right">
        <template #default="{ row }">
          <div>{{ formatQty(row.totalQuantity) }}</div>
          <div class="sub-text">${{ formatMoney(row.totalAmount) }}</div>
        </template>
      </el-table-column>
      <el-table-column :label="isEn ? 'Operator' : '操作人'" width="105" show-overflow-tooltip>
        <template #default="{ row }">
          <div>{{ row.createBy || '-' }}</div>
          <div v-if="row.updateBy && row.updateBy !== row.createBy" class="sub-text">{{ row.updateBy }}</div>
        </template>
      </el-table-column>
      <el-table-column :label="form.timeField === 'updateTime' ? (isEn ? 'Updated Time' : '更新时间') : (isEn ? 'Created Time' : '创建时间')" width="142">
        <template #default="{ row }">
          <span>{{ formatTime(form.timeField === 'updateTime' ? row.updateTime : row.createTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="isEn ? 'Remark' : '备注'" prop="remark" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          <span v-if="row.remark">{{ row.remark }}</span>
          <span v-else class="empty-remark">-</span>
        </template>
      </el-table-column>
    </el-table>

    <!-- 预览分页 -->
    <div class="preview-pagination">
      <span class="export-sheet-tip">
        {{ isEn
          ? 'Exports 2 sheets: Orders Summary + Full Item Details (SKU, price, brand, category, supplier, remarks)'
          : '导出含 2 个工作表：单据汇总 + 商品明细全量表（SKU、成本/售价、品牌、分类、供应商、全部备注）' }}
      </span>
      <el-pagination
        v-if="preview.orderCount > 0"
        v-model:current-page="pageNum"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="preview.orderCount"
        layout="sizes, prev, pager, next"
        small
        @current-change="fetchPreview"
        @size-change="handlePageSizeChange"
      />
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="emit('update:modelValue', false)">{{ isEn ? 'Cancel' : '取消' }}</el-button>
        <el-button
          type="primary"
          icon="Download"
          :loading="exporting"
          :disabled="exportDisabled"
          @click="handleExport"
        >
          {{ exportButtonText }}
        </el-button>
      </div>
    </template>
  </el-dialog>

  <!-- 点击单号弹出的 SKU 明细子窗口 -->
  <el-dialog
    v-model="detailDialogVisible"
    :title="detailDialogTitle"
    width="860px"
    top="8vh"
    append-to-body
    destroy-on-close
  >
    <div v-if="activeDetailOrder" class="detail-order-meta">
      <div class="meta-line">
        <span><strong>{{ isEn ? 'Type / Status:' : '类型 / 状态：' }}</strong>{{ activeDetailOrder.optTypeLabel || '-' }} / {{ activeDetailOrder.statusLabel || '-' }}</span>
        <span><strong>{{ isEn ? 'Warehouse:' : '仓库：' }}</strong>{{ activeDetailOrder.warehouseName || '-' }}</span>
        <span><strong>{{ isEn ? 'Operator:' : '操作人：' }}</strong>{{ activeDetailOrder.createBy || '-' }}</span>
        <span><strong>{{ isEn ? 'Created:' : '创建时间：' }}</strong>{{ formatTime(activeDetailOrder.createTime) }}</span>
      </div>
      <div v-if="activeDetailOrder.remark" class="meta-remark">
        <strong>{{ isEn ? 'Order Remark:' : '单据备注：' }}</strong>{{ activeDetailOrder.remark }}
      </div>
    </div>

    <div class="detail-search-bar">
      <span class="detail-count-text">
        {{ isEn
          ? `Showing ${filteredDetailRows.length} / ${activeDetailRows.length} SKU lines`
          : `共 ${activeDetailRows.length} 条 SKU 明细${detailSearchKeyword.trim() ? `（当前匹配 ${filteredDetailRows.length} 条）` : ''}` }}
      </span>
      <el-input
        v-model="detailSearchKeyword"
        size="small"
        clearable
        style="width: 240px"
        :placeholder="isEn ? 'Filter SKU / item name / remark' : '筛选 SKU / 商品名称 / 备注'"
      />
    </div>

    <el-table
      v-loading="detailLoading"
      :data="filteredDetailRows"
      border
      size="small"
      max-height="380px"
      :empty-text="isEn ? 'No SKU details' : '暂无商品明细'"
    >
      <el-table-column :label="isEn ? 'SKU' : 'SKU编号'" min-width="145" show-overflow-tooltip>
        <template #default="{ row }">{{ row?.itemSku?.skuCode || '-' }}</template>
      </el-table-column>
      <el-table-column :label="isEn ? 'Item Name' : '商品名称'" min-width="190" show-overflow-tooltip>
        <template #default="{ row }">{{ row?.item?.itemName || '-' }}</template>
      </el-table-column>
      <el-table-column :label="isEn ? 'Qty' : '数量'" width="76" align="right">
        <template #default="{ row }">{{ formatQty(row.quantity) }}</template>
      </el-table-column>
      <el-table-column :label="isEn ? 'Amount ($)' : '金额($USD)'" width="105" align="right">
        <template #default="{ row }">{{ row.amount !== null && row.amount !== undefined ? `$${formatMoney(row.amount)}` : '-' }}</template>
      </el-table-column>
      <el-table-column :label="isEn ? 'Cost / Price' : '成本 / 售价'" width="130" align="right">
        <template #default="{ row }">
          <span>
            {{ row?.itemSku?.costPrice !== null && row?.itemSku?.costPrice !== undefined ? `$${formatMoney(row.itemSku.costPrice)}` : '-' }}
            /
            {{ row?.itemSku?.sellingPrice !== null && row?.itemSku?.sellingPrice !== undefined ? `$${formatMoney(row.itemSku.sellingPrice)}` : '-' }}
          </span>
        </template>
      </el-table-column>
      <el-table-column :label="isEn ? 'Detail Remark' : '明细备注'" prop="remark" min-width="140" show-overflow-tooltip>
        <template #default="{ row }">
          <span v-if="row.remark">{{ row.remark }}</span>
          <span v-else class="empty-remark">-</span>
        </template>
      </el-table-column>
    </el-table>

    <template #footer>
      <el-button @click="detailDialogVisible = false">{{ isEn ? 'Close' : '关闭' }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, getCurrentInstance, reactive, ref, watch } from 'vue'
import { ArrowDown, ArrowUp } from '@element-plus/icons-vue'
import useSettingsStore from '@/store/modules/settings'
import { useWmsStore } from '@/store/modules/wms'
import {
  batchExportReceiptOrders,
  getReceiptBatchExportOperators,
  previewReceiptBatchExport
} from '@/api/wms/receiptOrder'
import {
  batchExportShipmentOrders,
  getShipmentBatchExportOperators,
  previewShipmentBatchExport
} from '@/api/wms/shipmentOrder'
import { listByReceiptOrderId } from '@/api/wms/receiptOrderDetail'
import { listByShipmentOrderId } from '@/api/wms/shipmentOrderDetail'
import { blobValidate } from '@/utils/ruoyi'
import { downloadXlsx, getExportLanguageHeaders } from '@/utils/xlsxTranslate'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  mode: {
    type: String,
    default: 'receipt',
    validator: (v) => ['receipt', 'shipment'].includes(v)
  },
  selectedOrders: {
    type: Array,
    default: () => []
  },
  initialQuery: {
    type: Object,
    default: () => ({})
  },
  statusOptions: {
    type: Array,
    default: () => []
  },
  typeOptions: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update:modelValue'])

const { proxy } = getCurrentInstance()
const settingsStore = useSettingsStore()
const wmsStore = useWmsStore()

const isEn = computed(() => (settingsStore.language || 'zh-cn') === 'en')
const isInbound = computed(() => props.mode === 'receipt')

const dialogTitle = computed(() => {
  if (isInbound.value) {
    return isEn.value ? 'Batch Export Inbound Orders' : '入库单批量导出'
  }
  return isEn.value ? 'Batch Export Outbound Orders' : '出库单批量导出'
})

const warehouseOptions = computed(() => wmsStore.warehouseList || [])
const merchantOptions = computed(() => wmsStore.merchantList || [])

const exportScope = ref('filter')
const showAdvanced = ref(false)
const operatorsLoading = ref(false)
const operatorOptions = ref([])
const previewLoading = ref(false)
const exporting = ref(false)
const previewTableRef = ref(null)
const pickedPreviewOrders = ref([])
const pageNum = ref(1)
const pageSize = ref(10)

const detailDialogVisible = ref(false)
const detailLoading = ref(false)
const activeDetailOrder = ref(null)
const activeDetailRows = ref([])
const detailSearchKeyword = ref('')
const detailCache = new Map()

const detailDialogTitle = computed(() => {
  const orderNo = activeDetailOrder.value?.orderNo || ''
  if (isEn.value) {
    return orderNo ? `Order SKU Details - ${orderNo}` : 'Order SKU Details'
  }
  return orderNo ? `单据 SKU 明细 - ${orderNo}` : '单据 SKU 明细'
})

const filteredDetailRows = computed(() => {
  const kw = String(detailSearchKeyword.value || '').trim().toLowerCase()
  if (!kw) return activeDetailRows.value
  return activeDetailRows.value.filter((row) => {
    const sku = String(row?.itemSku?.skuCode || '').toLowerCase()
    const name = String(row?.item?.itemName || '').toLowerCase()
    const remark = String(row?.remark || '').toLowerCase()
    return sku.includes(kw) || name.includes(kw) || remark.includes(kw)
  })
})

async function openOrderDetailDialog(order) {
  if (!order?.id) return
  activeDetailOrder.value = order
  detailSearchKeyword.value = ''
  detailDialogVisible.value = true

  const cacheKey = `${props.mode}:${order.id}`
  if (detailCache.has(cacheKey)) {
    activeDetailRows.value = detailCache.get(cacheKey)
    return
  }

  activeDetailRows.value = []
  detailLoading.value = true
  try {
    const res = isInbound.value
      ? await listByReceiptOrderId(order.id)
      : await listByShipmentOrderId(order.id)
    const list = Array.isArray(res?.data) ? res.data : []
    detailCache.set(cacheKey, list)
    if (activeDetailOrder.value?.id === order.id) {
      activeDetailRows.value = list
    }
  } catch (_) {
    if (activeDetailOrder.value?.id === order.id) {
      activeDetailRows.value = []
    }
  } finally {
    if (activeDetailOrder.value?.id === order.id) {
      detailLoading.value = false
    }
  }
}

const defaultRangeTime = [new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)]

const dateShortcuts = computed(() => [
  {
    text: isEn.value ? 'Today' : '今天',
    value: () => {
      const now = new Date()
      return [
        new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0),
        new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)
      ]
    }
  },
  {
    text: isEn.value ? 'Last 7 Days' : '近 7 天',
    value: () => {
      const end = new Date()
      end.setHours(23, 59, 59, 0)
      const start = new Date(end.getTime() - 6 * 24 * 3600 * 1000)
      start.setHours(0, 0, 0, 0)
      return [start, end]
    }
  },
  {
    text: isEn.value ? 'Last 30 Days' : '近 30 天',
    value: () => {
      const end = new Date()
      end.setHours(23, 59, 59, 0)
      const start = new Date(end.getTime() - 29 * 24 * 3600 * 1000)
      start.setHours(0, 0, 0, 0)
      return [start, end]
    }
  },
  {
    text: isEn.value ? 'This Month' : '本月',
    value: () => {
      const now = new Date()
      return [
        new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0),
        new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)
      ]
    }
  }
])

const form = reactive({
  timeField: 'createTime',
  timeRange: [],
  sortDirection: 'desc',
  orderStatuses: [],
  optTypes: [],
  warehouseIds: [],
  merchantIds: [],
  operators: [],
  orderNoKeyword: '',
  skuCode: '',
  remarkFilter: 'ALL',
  remarkKeyword: ''
})

const preview = reactive({
  orderCount: 0,
  detailCount: 0,
  totalQuantity: 0,
  totalAmount: 0,
  exceedsLimit: false,
  maxOrderLimit: 10000,
  previewOrders: []
})

const exportCount = computed(() => {
  if (exportScope.value === 'selected') {
    return props.selectedOrders.length
  }
  if (pickedPreviewOrders.value.length > 0) {
    return pickedPreviewOrders.value.length
  }
  return preview.orderCount
})

const exportDisabled = computed(() => {
  if (previewLoading.value) return true
  if (exportCount.value <= 0) return true
  if (exportScope.value === 'filter' && pickedPreviewOrders.value.length === 0 && preview.exceedsLimit) return true
  return false
})

const exportButtonText = computed(() => {
  const count = exportCount.value
  if (exportScope.value === 'filter' && pickedPreviewOrders.value.length > 0) {
    return isEn.value ? `Export Picked (${count})` : `导出勾选的 ${count} 张单据`
  }
  return isEn.value ? `Export Excel (${count})` : `导出全部 ${count} 张单据`
})

let previewTimer = null
let previewSeq = 0

function resetForm(applyInitial = true) {
  form.timeField = 'createTime'
  form.timeRange = []
  form.sortDirection = 'desc'
  form.orderStatuses = []
  form.optTypes = []
  form.warehouseIds = []
  form.merchantIds = []
  form.operators = []
  form.orderNoKeyword = ''
  form.skuCode = ''
  form.remarkFilter = 'ALL'
  form.remarkKeyword = ''
  showAdvanced.value = false
  pageNum.value = 1

  if (applyInitial && props.initialQuery) {
    const q = props.initialQuery
    if (q.orderStatus !== undefined && q.orderStatus !== null && Number(q.orderStatus) !== -2) {
      form.orderStatuses = [Number(q.orderStatus)]
    }
    if (q.optType !== undefined && q.optType !== null && Number(q.optType) !== -1) {
      form.optTypes = [Number(q.optType)]
    }
    if (q.orderNo) {
      form.orderNoKeyword = String(q.orderNo).trim()
      showAdvanced.value = true
    }
    if (q.skuCode) {
      form.skuCode = String(q.skuCode).trim()
      showAdvanced.value = true
    }
  }
}

function buildPayload({ forExport = false } = {}) {
  const lang = isEn.value ? 'en' : 'zh'

  if (exportScope.value === 'selected' && props.selectedOrders.length > 0) {
    return {
      orderIds: props.selectedOrders.map((item) => item.id).filter(Boolean),
      timeField: form.timeField,
      sortDirection: form.sortDirection,
      lang,
      pageNum: forExport ? undefined : pageNum.value,
      pageSize: forExport ? undefined : pageSize.value
    }
  }

  if (forExport && pickedPreviewOrders.value.length > 0) {
    return {
      orderIds: pickedPreviewOrders.value.map((item) => item.id).filter(Boolean),
      timeField: form.timeField,
      sortDirection: form.sortDirection,
      lang
    }
  }

  const rawOrderNo = String(form.orderNoKeyword || '').trim()
  const splitOrderNos = rawOrderNo
    ? rawOrderNo.split(/[,，;；\s]+/).map((s) => s.trim()).filter(Boolean)
    : []

  const knownOperatorSet = new Set(operatorOptions.value)
  const selectedOperators = form.operators.filter((op) => knownOperatorSet.has(op))
  const customOperators = form.operators.filter((op) => !knownOperatorSet.has(op))

  return {
    timeField: form.timeField,
    beginTime: Array.isArray(form.timeRange) && form.timeRange[0] ? form.timeRange[0] : undefined,
    endTime: Array.isArray(form.timeRange) && form.timeRange[1] ? form.timeRange[1] : undefined,
    sortDirection: form.sortDirection,
    orderStatuses: form.orderStatuses.length ? [...form.orderStatuses] : undefined,
    optTypes: form.optTypes.length ? [...form.optTypes] : undefined,
    warehouseIds: form.warehouseIds.length ? [...form.warehouseIds] : undefined,
    merchantIds: form.merchantIds.length ? [...form.merchantIds] : undefined,
    operators: selectedOperators.length ? selectedOperators : undefined,
    operatorKeyword: customOperators.length ? customOperators[0] : undefined,
    orderNos: splitOrderNos.length > 1 ? splitOrderNos : undefined,
    orderNoKeyword: splitOrderNos.length === 1 ? splitOrderNos[0] : undefined,
    skuCode: String(form.skuCode || '').trim() || undefined,
    remarkFilter: form.remarkFilter,
    remarkKeyword: form.remarkFilter === 'NO_REMARK' ? undefined : (String(form.remarkKeyword || '').trim() || undefined),
    salesSource: !isInbound.value && props.initialQuery?.salesSource ? props.initialQuery.salesSource : undefined,
    lang,
    pageNum: forExport ? undefined : pageNum.value,
    pageSize: forExport ? undefined : pageSize.value
  }
}

async function loadOperators() {
  operatorsLoading.value = true
  try {
    const res = isInbound.value
      ? await getReceiptBatchExportOperators()
      : await getShipmentBatchExportOperators()
    operatorOptions.value = Array.isArray(res?.data) ? res.data : []
  } catch (_) {
    operatorOptions.value = []
  } finally {
    operatorsLoading.value = false
  }
}

async function fetchPreview() {
  const seq = ++previewSeq
  previewLoading.value = true
  try {
    const payload = buildPayload({ forExport: false })
    const res = isInbound.value
      ? await previewReceiptBatchExport(payload)
      : await previewShipmentBatchExport(payload)
    if (seq !== previewSeq) return
    const data = res?.data || {}
    preview.orderCount = Number(data.orderCount || 0)
    preview.detailCount = Number(data.detailCount || 0)
    preview.totalQuantity = Number(data.totalQuantity || 0)
    preview.totalAmount = Number(data.totalAmount || 0)
    preview.exceedsLimit = Boolean(data.exceedsLimit)
    preview.maxOrderLimit = Number(data.maxOrderLimit || 10000)
    preview.previewOrders = Array.isArray(data.previewOrders) ? data.previewOrders : []
  } catch (_) {
    if (seq !== previewSeq) return
    preview.orderCount = 0
    preview.detailCount = 0
    preview.totalQuantity = 0
    preview.totalAmount = 0
    preview.exceedsLimit = false
    preview.previewOrders = []
  } finally {
    if (seq === previewSeq) {
      previewLoading.value = false
    }
  }
}

function handleFilterChange(immediate = false) {
  pageNum.value = 1
  if (previewTimer) {
    clearTimeout(previewTimer)
    previewTimer = null
  }
  if (immediate) {
    fetchPreview()
  } else {
    previewTimer = setTimeout(fetchPreview, 300)
  }
}

function handleScopeChange() {
  clearPickedPreview()
  pageNum.value = 1
  fetchPreview()
}

function handlePageSizeChange() {
  pageNum.value = 1
  fetchPreview()
}

function handlePreviewSelectionChange(rows) {
  pickedPreviewOrders.value = rows || []
}

function clearPickedPreview() {
  pickedPreviewOrders.value = []
  previewTableRef.value?.clearSelection?.()
}

function handleResetFilters() {
  clearPickedPreview()
  resetForm(false)
  fetchPreview()
}

function formatQty(val) {
  const num = Number(val || 0)
  return Number.isInteger(num) ? String(num) : num.toFixed(2)
}

function formatMoney(val) {
  return Number(val || 0).toFixed(2)
}

function formatTime(val) {
  if (!val) return '-'
  return String(val).replace('T', ' ').slice(0, 16)
}

async function handleExport() {
  if (exporting.value || exportDisabled.value) return
  exporting.value = true
  try {
    const payload = buildPayload({ forExport: true })
    const config = { headers: getExportLanguageHeaders(settingsStore.language || 'zh-cn') }
    const blob = isInbound.value
      ? await batchExportReceiptOrders(payload, config)
      : await batchExportShipmentOrders(payload, config)

    const isBlob = blobValidate(blob)
    if (!isBlob) {
      const text = await blob.text()
      let msg = isEn.value ? 'Batch export failed' : '批量导出失败'
      try {
        msg = JSON.parse(text)?.msg || msg
      } catch (_) {}
      proxy?.$modal?.msgError?.(msg)
      return
    }

    const now = new Date()
    const pad = (n) => String(n).padStart(2, '0')
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
    const filename = isInbound.value
      ? (isEn.value ? `Inbound-Orders-Batch-Export-${stamp}.xlsx` : `入库单批量导出-${stamp}.xlsx`)
      : (isEn.value ? `Outbound-Orders-Batch-Export-${stamp}.xlsx` : `出库单批量导出-${stamp}.xlsx`)
    downloadXlsx(blob, filename)
    proxy?.$modal?.msgSuccess?.(isEn.value ? 'Export completed' : '批量导出成功')
    emit('update:modelValue', false)
  } catch (e) {
    proxy?.$modal?.msgError?.(e?.message || (isEn.value ? 'Batch export failed' : '批量导出失败'))
  } finally {
    exporting.value = false
  }
}

watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) {
      if (previewTimer) {
        clearTimeout(previewTimer)
        previewTimer = null
      }
      detailDialogVisible.value = false
      detailCache.clear()
      return
    }
    pickedPreviewOrders.value = []
    exportScope.value = props.selectedOrders.length > 0 ? 'selected' : 'filter'
    resetForm(true)
    loadOperators()
    fetchPreview()
  }
)
</script>

<style scoped lang="scss">
.scope-switch-bar {
  margin-bottom: 12px;
}

.filter-panel {
  padding: 12px 14px;
  background: #f8f9fb;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  margin-bottom: 12px;
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: flex-end;
}

.filter-row + .filter-row {
  margin-top: 10px;
}

.filter-row-advanced {
  padding-top: 10px;
  border-top: 1px dashed #e4e7ed;
}

.filter-cell {
  flex: 1 1 170px;
  min-width: 150px;
}

.filter-cell-wide {
  flex: 1.6 1 280px;
  min-width: 260px;
}

.filter-cell-remark {
  flex: 1.7 1 290px;
  min-width: 270px;
}

.filter-actions-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  flex-shrink: 0;
}

.filter-label {
  display: block;
  margin-bottom: 4px;
  font-size: 12px;
  color: #606266;
}

.remark-inline {
  display: flex;
  gap: 6px;
}

.preview-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.preview-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #606266;

  strong {
    color: #303133;
    font-size: 14px;
  }

  .sep {
    color: #dcdfe6;
  }
}

.picked-badge {
  margin-left: 6px;
  padding: 2px 8px;
  background: #ecf5ff;
  border: 1px solid #d9ecff;
  border-radius: 3px;
  color: #409eff;
  font-size: 12px;
}

.preview-sort {
  display: flex;
  align-items: center;
  gap: 6px;
}

.sort-label {
  font-size: 12px;
  color: #606266;
}

.limit-alert {
  margin-bottom: 8px;
  padding: 6px 10px;
  background: #fef0f0;
  border: 1px solid #fde2e2;
  border-radius: 4px;
  color: #f56c6c;
  font-size: 12px;
}

.order-no-link {
  padding: 0;
  height: auto;
  font-weight: 500;
}

.order-no-sub,
.sub-text {
  font-size: 12px;
  color: #909399;
}

.detail-order-meta {
  padding: 10px 12px;
  margin-bottom: 10px;
  background: #f8f9fb;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  font-size: 12px;
  color: #606266;
}

.meta-line {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;

  strong {
    color: #303133;
    font-weight: 600;
  }
}

.meta-remark {
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px dashed #e4e7ed;
  word-break: break-word;

  strong {
    color: #303133;
    font-weight: 600;
  }
}

.detail-search-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.detail-count-text {
  font-size: 12px;
  color: #606266;
}

.empty-remark {
  color: #c0c4cc;
}

.preview-pagination {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}

.export-sheet-tip {
  font-size: 12px;
  color: #909399;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
