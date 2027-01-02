<template>
  <div class="app-container shipment-order-page" :class="{ 'is-en': isEn }">
    <el-alert v-if="queryParams.salesSource" type="info" show-icon class="mb8"
      :title="isEn ? 'Supplier sales: completed sales shipments, filtered by platform origin.' : '供应商已售明细：仅展示已完成销售出库，并按平台内外来源筛选。'"
      @close="queryParams.salesSource = undefined; handleQuery()" />
    <el-card>
      <el-form :model="queryParams" ref="queryRef" :label-width="formLabelWidth" class="filter-form" @submit.prevent>
        <el-form-item class="filter-item filter-item-full" :label="tr('出库状态')" prop="orderStatus">
          <el-radio-group v-model="queryParams.orderStatus" @change="handleQuery" class="filter-radio-group">
            <el-radio-button
              :key="-2"
              :label="-2"
            >
              {{ tr('全部') }}
            </el-radio-button>
            <el-radio-button
              v-for="item in translatedShipmentStatusOptions"
              :key="item.value"
              :label="item.value"
            >
              {{ item.label }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item class="filter-item filter-item-full" :label="tr('出库类型')" prop="optType">
          <el-radio-group v-model="queryParams.optType" @change="handleQuery" class="filter-radio-group">
            <el-radio-button
              :key="-1"
              :label="-1"
            >
              {{ tr('全部') }}
            </el-radio-button>
            <el-radio-button
              v-for="item in translatedShipmentTypeFilterOptions"
              :key="item.value"
              :label="item.value"
            >
              {{ item.label }}
              <OptTypeGuideIcon kind="shipment" :type-value="item.value" />
            </el-radio-button>
            <el-radio-button
              v-if="!hasBackendSampleShipmentType"
              :label="SAMPLE_SHIPMENT_TYPE_OPTION.value"
            >
              {{ tr(SAMPLE_SHIPMENT_TYPE_OPTION.label) }}
              <OptTypeGuideIcon kind="shipment" :type-value="SAMPLE_SHIPMENT_TYPE_OPTION.value" />
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item class="filter-item" :label="tr('出库单号')" prop="orderNo">
          <el-input
            v-model="queryParams.orderNo"
            :placeholder="tr('请输入出库单号')"
            clearable
            @keyup.enter.prevent="handleQuery"
          />
        </el-form-item>
        <el-form-item class="filter-item" label="SKU" prop="skuCode">
          <el-input
            v-model="queryParams.skuCode"
            :placeholder="isEn ? 'Please enter SKU' : '请输入SKU编号'"
            clearable
            @keyup.enter.prevent="handleQuery"
          >
          </el-input>
        </el-form-item>
        <el-form-item class="filter-item filter-item-actions">
          <el-button type="primary" icon="Search" class="action-btn" @click="handleQuery">{{ tr('搜索') }}</el-button>
          <el-button icon="Refresh" class="action-btn" @click="resetQuery">{{ tr('重置') }}</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <div v-if="activeSkuCode" class="sku-find-floating" :style="skuFindDragStyle" @pointerdown="startSkuFindDrag">
          <span class="sku-find-count">{{ skuFindCountText }}</span>
          <el-button-group>
            <el-button size="small" icon="ArrowUp" :disabled="matchedSkuRowCount <= 1" @click="scrollToPrevMatchedSku" />
            <el-button size="small" icon="ArrowDown" :disabled="matchedSkuRowCount <= 1" @click="scrollToNextMatchedSku" />
          </el-button-group>
    </div>

    <el-card class="mt20">

      <el-row :gutter="10" class="mb8" type="flex" justify="space-between" align="middle">
        <el-col :span="12">
          <div style="display: flex; align-items: center; gap: 12px;">
            <span style="font-size: large">{{ tr('出库单') }}</span>
            <span v-if="selectedOrders.length > 0" style="font-size: 13px; color: #606266;">
              {{ isEn ? `Selected ${selectedOrders.length}` : `已勾选 ${selectedOrders.length} 单` }}
              <el-button link type="primary" size="small" @click="clearSelectedOrders">{{ isEn ? 'Clear' : '清空' }}</el-button>
            </span>
          </div>
        </el-col>
        <el-col :span="12" style="text-align: right;">
          <el-button
            type="success"
            plain
            icon="Download"
            @click="batchExportOpen = true"
            v-hasPermi="['wms:shipment:all']"
          >{{ selectedOrders.length > 0 ? (isEn ? `Batch Export (${selectedOrders.length})` : `批量导出 (${selectedOrders.length})`) : (isEn ? 'Batch Export' : '批量导出') }}</el-button>
          <el-button
            type="primary"
            plain
            icon="Plus"
            @click="handleAdd"
            v-hasPermi="['wms:shipment:edit']"
          >{{ tr('新增') }}</el-button>
        </el-col>
      </el-row>
      <el-table ref="shipmentTableRef" v-loading="loading" :data="shipmentOrderList" border class="mt20"
                @expand-change="handleExpandExchange"
                @selection-change="handleSelectionChange"
                :row-key="getRowKey"
                :expand-row-keys="expandedRowKeys"
                :empty-text="tr('暂无出库单')"
                cell-class-name="vertical-top-cell"
      >
        <el-table-column type="selection" width="48" align="center" :reserve-selection="true" />
        <el-table-column type="expand">
          <template #default="props">
            <div style="padding: 0 50px 20px 50px">
              <h3>{{ tr('商品明细') }}</h3>
              <el-table :data="props.row.details" v-loading="detailLoading[props.$index]" :empty-text="tr('暂无商品明细')" :row-class-name="getDetailRowClassName">
                <el-table-column :label="tr('商品名称')">
                  <template #default="{ row }">
                    <div>{{ row?.item?.itemName }}</div>
                  </template>
                </el-table-column>
                <el-table-column :label="tr('SKU编号')">
                  <template #default="{ row }">
                    <div :class="{ 'sku-highlight-text': isMatchedSku(row) }">{{ row?.itemSku?.skuCode }}</div>
                  </template>
                </el-table-column>
                <el-table-column :label="tr('数量')" prop="quantity" align="right">
                  <template #default="{ row }">
                    <el-statistic :value="Number(row.quantity)" :precision="0"/>
                  </template>
                </el-table-column>
                <el-table-column :label="tr('金额($USD)')" align="right">
                  <template #default="{ row }">
                    <el-statistic v-if="row.amount || row.amount === 0" :precision="2" :value="Number(row.amount)"/>
                    <div v-else>-</div>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </template>
        </el-table-column>
        <el-table-column :label="tr('单号/业务单号')" align="left" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <div>{{ tr('单号：') }}{{ row.orderNo }}</div>
            <div v-if="row.bizOrderNo">{{ tr('业务单号：') }}{{ row.bizOrderNo }}</div>
          </template>
        </el-table-column>
        <el-table-column :label="tr('仓库')" align="left" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">
            <div>{{ useWmsStore().warehouseMap.get(row.warehouseId)?.warehouseName }}</div>
          </template>
        </el-table-column>
        <el-table-column :label="tr('总数量/总金额($USD)')" align="left" min-width="170">
          <template #default="{ row }">
            <div class="flex-space-between">
              <span>{{ tr('数量：') }}</span>
              <el-statistic :value="Number(row.totalQuantity)" :precision="0"/>
            </div>
            <div class="flex-space-between" v-if="row.totalAmount || row.totalAmount === 0">
              <span>{{ tr('金额：') }}</span>
              <el-statistic :value="Number(row.totalAmount)" :precision="2"/>
            </div>
          </template>
        </el-table-column>
        <el-table-column :label="tr('出库状态')" align="center" prop="orderStatus" min-width="90">
          <template #default="{ row }">
            <dict-tag :options="translatedShipmentStatusOptions" :value="row.orderStatus" />
          </template>
        </el-table-column>
        <el-table-column :label="tr('出库类型')" align="center" prop="optType" min-width="90">
          <template #default="{ row }">
            <dict-tag :options="translatedShipmentTypeOptions" :value="row.optType" />
          </template>
        </el-table-column>
        <el-table-column :label="tr('平台')" align="left" prop="merchantId" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            <div>{{ useWmsStore().merchantMap.get(row.merchantId)?.merchantName }}</div>
          </template>
        </el-table-column>
        <el-table-column :label="tr('操作时间')" align="left" width="170">
          <template #default="{ row }">
            <div>{{ tr('创建：') }}{{ parseTime(row.createTime, '{mm}-{dd} {hh}:{ii}') }}</div>
            <div>{{ tr('更新：') }}{{ parseTime(row.updateTime, '{mm}-{dd} {hh}:{ii}') }}</div>
          </template>
        </el-table-column>
        <el-table-column :label="tr('操作人')" align="left">
          <template #default="{ row }">
            <div>{{ row.createBy }}</div>
            <div v-if="row.updateBy">{{ row.updateBy }}</div>
          </template>
        </el-table-column>
        <el-table-column :label="tr('备注')" prop="remark" />
        <el-table-column :label="tr('操作')" align="right" class-name="small-padding fixed-width" width="140">
          <template #default="scope">
            <div>
              <el-popover
                placement="left"
                :title="tr('提示')"
                :width="300"
                trigger="hover"
                :disabled="scope.row.orderStatus === 0"
                :content="getEditDisabledTip(scope.row)"
              >
                <template #reference>
                  <el-button link type="primary" @click="handleUpdate(scope.row)" v-hasPermi="['wms:shipment:edit']" :disabled="[-1, 1].includes(scope.row.orderStatus)">{{ tr('修改') }}</el-button>
                </template>
              </el-popover>
              <el-button link type="primary" @click="handleGoDetail(scope.row)" v-hasPermi="['wms:shipment:all']">{{ expandedRowKeys.includes(scope.row.id) ? tr('收起') : tr('查看') }}</el-button>
            </div>
            <div class="mt10">
              <el-popover
                placement="left"
                :title="tr('提示')"
                :width="300"
                trigger="hover"
                :disabled="[-1, 0].includes(scope.row.orderStatus)"
                :content="getDeleteDisabledTip(scope.row)"
              >
                <template #reference>
                  <el-button link type="danger" @click="handleDelete(scope.row)" v-hasPermi="['wms:shipment:edit']" :disabled="scope.row.orderStatus === 1">{{ tr('删除') }}</el-button>
                </template>
              </el-popover>
              <el-button link type="primary" @click="handlePrint(scope.row)" v-hasPermi="['wms:shipment:all']">{{ tr('打印') }}</el-button>
            </div>
            <div class="mt10">
              <el-button link type="primary" @click="handleExport(scope.row)" v-hasPermi="['wms:shipment:all']">{{ tr('导出') }}</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <el-row>
        <pagination
          v-show="total>0"
          :total="total"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          @pagination="getList"
        />
      </el-row>
    </el-card>
    <OptTypeGuideDialog />
    <OrderBatchExportDialog
      v-model="batchExportOpen"
      mode="shipment"
      :selected-orders="selectedOrders"
      :initial-query="queryParams"
      :status-options="translatedShipmentStatusOptions"
      :type-options="translatedShipmentTypeOptions"
    />
  </div>
</template>

<script setup name="ShipmentOrder">
import {listShipmentOrder, delShipmentOrder, exportShipmentOrder, getShipmentOrder} from "@/api/wms/shipmentOrder";
import {listByShipmentOrderId} from "@/api/wms/shipmentOrderDetail";
import {computed, getCurrentInstance, nextTick, onActivated, onMounted, reactive, ref, toRefs} from "vue";
import {useRoute} from "vue-router";
import {useWmsStore} from "../../../../store/modules/wms";
import shipmentPanel from "@/components/PrintTemplate/shipment-panel";
import useSettingsStore from '@/store/modules/settings'
import { translateByMap } from '@/locales/runtime-map'
import OptTypeGuideIcon from '@/views/wms/order/components/OptTypeGuideIcon.vue'
import OptTypeGuideDialog from '@/views/wms/order/components/OptTypeGuideDialog.vue'
import OrderBatchExportDialog from '@/views/wms/order/components/OrderBatchExportDialog.vue'
import { createProgressLoading } from '@/utils/progressLoading'
import { blobValidate } from '@/utils/ruoyi'
import { downloadXlsx, getExportLanguageHeaders, prepareLanguageXlsx } from '@/utils/xlsxTranslate'
import { useFixedDrag } from '@/utils/useFixedDrag'

const { proxy } = getCurrentInstance();
const route = useRoute();
const { wms_shipment_status, wms_shipment_type} = proxy.useDict("wms_shipment_status", "wms_shipment_type");
const settingsStore = useSettingsStore()
const shipmentTableRef = ref(null);
const shipmentOrderList = ref([]);
const selectedOrders = ref([]);
const batchExportOpen = ref(false);

function handleSelectionChange(selection) {
  selectedOrders.value = selection || [];
}

function clearSelectedOrders() {
  selectedOrders.value = [];
  shipmentTableRef.value?.clearSelection?.();
}
const open = ref(false);
const buttonLoading = ref(false);
const loading = ref(true);
const ids = ref([]);
const total = ref(0);
const title = ref("");
// 当前展开集合
const expandedRowKeys = ref([])
// 商品明细table的loading状态集合
const detailLoading = ref([])
const matchedSkuRowCount = ref(0)
const matchedSkuRowIndex = ref(0)
const activeSkuCode = ref('')
const skuFindLoading = ref(false)
const { dragStyle: skuFindDragStyle, startDrag: startSkuFindDrag } = useFixedDrag()
const data = reactive({
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    orderNo: undefined,
    skuCode: undefined,
    optType: -1,
    salesSource: undefined,
    merchantId: undefined,
    totalAmount: undefined,
    orderStatus: -2,
  },
});

const { queryParams } = toRefs(data);
const appliedRouteFilterKey = ref('')

function applyRouteSkuFilter() {
  const skuCode = String(route.query.skuCode || '').trim()
  const orderNo = String(route.query.orderNo || '').trim()
  const orderStatus = String(route.query.orderStatus || '').trim()
  const optType = String(route.query.optType || '').trim()
  const salesSource = ['PLATFORM', 'OFF_PLATFORM'].includes(route.query.salesSource) ? route.query.salesSource : undefined
  if (!skuCode && !orderNo) {
    const hadSalesScope = !!queryParams.value.salesSource
    queryParams.value.salesSource = undefined
    appliedRouteFilterKey.value = ''
    return hadSalesScope
  }
  const filterKey = `${skuCode}|${orderNo}|${orderStatus}|${optType}|${salesSource || ''}`
  const expectedStatus = salesSource ? 1 : (orderStatus ? Number(orderStatus) : -2)
  const expectedType = salesSource ? 2 : (optType ? Number(optType) : -1)
  if (filterKey === appliedRouteFilterKey.value
    && queryParams.value.skuCode === (skuCode || undefined)
    && queryParams.value.orderNo === (orderNo || undefined)
    && queryParams.value.salesSource === salesSource
    && queryParams.value.orderStatus === expectedStatus
    && queryParams.value.optType === expectedType) return false
  Object.assign(queryParams.value, {
    pageNum: 1,
    skuCode: skuCode || undefined,
    orderNo: orderNo || undefined,
    orderStatus: expectedStatus,
    optType: expectedType,
    salesSource,
    merchantId: undefined,
    totalAmount: undefined
  })
  appliedRouteFilterKey.value = filterKey
  return true
}


const tr = (text) => translateByMap(text, settingsStore.language || 'zh-cn')
const isEn = computed(() => (settingsStore.language || 'zh-cn') === 'en')
const formLabelWidth = computed(() => '80px')
const SAMPLE_SHIPMENT_TYPE_OPTION = { label: 'Sample样品', value: '4', elTagType: 'warning', elTagClass: '' }
function withSampleShipmentType(options = []) {
  const list = [...options]
  if (!list.some(item => String(item.value) === SAMPLE_SHIPMENT_TYPE_OPTION.value)) {
    list.push({ ...SAMPLE_SHIPMENT_TYPE_OPTION })
  }
  return list
}
const translatedShipmentStatusOptions = computed(() => (wms_shipment_status.value || []).map(it => ({ ...it, label: tr(it.label) })))
const backendShipmentTypeOptions = computed(() => wms_shipment_type.value || [])
const hasBackendSampleShipmentType = computed(() => backendShipmentTypeOptions.value.some(item => String(item.value) === SAMPLE_SHIPMENT_TYPE_OPTION.value))
const translatedShipmentTypeFilterOptions = computed(() => backendShipmentTypeOptions.value.map(it => ({ ...it, label: tr(it.label) })))
const translatedShipmentTypeOptions = computed(() => withSampleShipmentType(backendShipmentTypeOptions.value).map(it => ({ ...it, label: tr(it.label) })))
const skuFindCountText = computed(() => {
  if (skuFindLoading.value) return isEn.value ? 'Searching...' : '查找中...'
  return matchedSkuRowCount.value ? `${matchedSkuRowIndex.value + 1}/${matchedSkuRowCount.value}` : (isEn.value ? 'No match' : '无匹配')
})
const wmsStore = useWmsStore()

function getShipmentOrderStateLabel(row) {
  if (isEn.value) {
    return row.orderStatus === 1 ? 'shipped out' : 'voided'
  }
  return row.orderStatus === 1 ? '出库' : '作废'
}

function getEditDisabledTip(row) {
  if (isEn.value) {
    return `Outbound order [${row.orderNo}] has been ${getShipmentOrderStateLabel(row)} and cannot be edited.`
  }
  return `出库单【${row.orderNo}】已${getShipmentOrderStateLabel(row)}，无法修改！`
}

function getDeleteDisabledTip(row) {
  if (isEn.value) {
    return `Outbound order [${row.orderNo}] has been shipped out and cannot be deleted.`
  }
  return `出库单【${row.orderNo}】已出库，无法删除！`
}

/** 查询入库单列表 */
function getList() {
  loading.value = true;
  const query = {...queryParams.value}
  query.orderNo = query.orderNo?.trim() || undefined
  query.skuCode = query.skuCode?.trim() || undefined
  activeSkuCode.value = query.skuCode || ''
  skuFindLoading.value = !!query.skuCode
  matchedSkuRowCount.value = 0
  matchedSkuRowIndex.value = 0
  if (query.orderStatus === -2) {
    query.orderStatus = null
  }
  if (query.optType === -1) {
    query.optType = null
  }
  listShipmentOrder(query).then(response => {
    shipmentOrderList.value = response.rows;
    total.value = response.total;
    detailLoading.value = shipmentOrderList.value.map(() => false)
    if (query.skuCode) {
      expandedRowKeys.value = shipmentOrderList.value.map(row => row.id)
      Promise.all(shipmentOrderList.value.map(loadShipmentOrderDetail)).then(() => scrollToMatchedSku(true))
    } else {
      expandedRowKeys.value = []
      skuFindLoading.value = false
    }
    loading.value = false;
  });
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.value.pageNum = 1;
  getList();
}

/** 重置按钮操作 */
function resetQuery() {
  proxy.resetForm("queryRef");
  queryParams.value.salesSource = undefined;
  handleQuery();
}

/** 新增按钮操作 */
function handleAdd() {
  proxy.$router.push({ path: "/shipmentOrderEdit" });
}

/** 删除按钮操作：先读取服务端最新状态，避免旧标签页继续展示可删除状态 */
async function handleDelete(row) {
  const _ids = row.id || ids.value;
  try {
    const latest = await getShipmentOrder(_ids);
    if (Number(latest?.data?.orderStatus) === 1) {
      await proxy.$modal.alertWarning(
        '出库单【' + row.orderNo + '】已在其他页面完成出库，当前页面数据已过期，无法删除。列表将自动刷新。'
      );
      return;
    }

    await proxy.$modal.confirm('确认删除出库单【' + row.orderNo + '】吗？');
    loading.value = true;
    await delShipmentOrder(_ids);
    proxy.$modal.msgSuccess("删除成功");
  } catch (error) {
    // 409 由全局响应拦截器显示后端的并发状态提示；取消确认无需额外提示。
    if (error !== 409 && error !== 'cancel' && error !== 'close') {
      console.error(error);
    }
  } finally {
    loading.value = false;
    await getList();
  }
}

function handleUpdate(row) {
  proxy.$router.push({ path: "/shipmentOrderEdit",  query: { id: row.id } });
}

async function handleExport(row) {
  const progressLoading = createProgressLoading(isEn.value ? 'Exporting file' : '正在导出文件')
  try {
    const blobData = await exportShipmentOrder(row.id, { headers: getExportLanguageHeaders(isEn.value) })
    const isBlob = blobValidate(blobData)
    if (!isBlob) {
      const resText = await blobData.text()
      const rspObj = JSON.parse(resText)
      throw new Error(rspObj?.msg || tr('导出失败'))
    }
    const excelData = await prepareLanguageXlsx(blobData, isEn.value)
    await progressLoading.finish()
    downloadXlsx(excelData, `${isEn.value ? 'Outbound Details' : '出库单明细'}-${row.orderNo || row.id}.xlsx`)
  } catch (e) {
    progressLoading.close()
    proxy.$modal.msgError(e?.message || tr('导出失败'))
  }
}

function handleGoDetail(row) {
  const index = expandedRowKeys.value.indexOf(row.id)
  if (index !== -1) {
    // 收起
    expandedRowKeys.value.splice(index, 1)
  } else {
    // 展开
    expandedRowKeys.value.push(row.id)
    loadShipmentOrderDetail(row).then(() => scrollToMatchedSku(true))
  }
}

/** 导出按钮操作 */
async function handlePrint(row) {
  const printLoading = createProgressLoading(isEn.value ? 'Preparing print' : '正在准备打印')
  try {
  const res = await getShipmentOrder(row.id)
  const shipmentOrder = res.data
  let table = []
  if (shipmentOrder.details?.length) {
    table = shipmentOrder.details.map(detail => {
      return {
        itemName: detail.item.itemName,
        skuCode: detail.itemSku.skuCode,
        quantity: Number(detail.quantity).toFixed(0),
        amount: detail.amount
      }
    })
  }
  const printData = {
    orderNo: shipmentOrder.orderNo,
    optType: tr(proxy.selectDictLabel(wms_shipment_type.value, shipmentOrder.optType)),
    orderStatus: tr(proxy.selectDictLabel(wms_shipment_status.value, shipmentOrder.orderStatus)),
    merchantName: useWmsStore().merchantMap.get(shipmentOrder.merchantId)?.merchantName,
    bizOrderNo: shipmentOrder.bizOrderNo,
    warehouseName: useWmsStore().warehouseMap.get(shipmentOrder.warehouseId)?.warehouseName,
    totalQuantity: Number(shipmentOrder.totalQuantity).toFixed(0),
    totalAmount: ((shipmentOrder.totalAmount || shipmentOrder.totalAmount === 0) ? (shipmentOrder.totalAmount + ' $USD') : ''),
    createBy: shipmentOrder.createBy,
    createTime: proxy.parseTime(shipmentOrder.createTime, '{mm}-{dd} {hh}:{ii}'),
    updateBy: shipmentOrder.updateBy,
    updateTime: proxy.parseTime(shipmentOrder.updateTime, '{mm}-{dd} {hh}:{ii}'),
    remark: shipmentOrder.remark,
    table
  }
  let printTemplate = new proxy.$hiprint.PrintTemplate({template: shipmentPanel})
  await printLoading.finish()
  printTemplate.print(printData, {}, {
    styleHandler: () => {
      return `
        <link href="https://cyl-press.oss-cn-shenzhen.aliyuncs.com/print-lock.css" media="print" rel="stylesheet">
        <style>
          @media print {
            @page {
              size: A4;
              margin: 10mm 8mm 12mm 8mm;
            }
          }

          table {
            width: 100% !important;
            table-layout: fixed !important;
            border-collapse: collapse !important;
          }

          table tr {
            height: auto !important;
          }

          table td,
          table th {
            box-sizing: border-box !important;
            padding: 2px 4px !important;
            line-height: 1.25 !important;
            font-size: 9.5px !important;
            text-align: center !important;
            white-space: normal !important;
            word-break: normal !important;
            overflow-wrap: break-word !important;
            overflow: visible !important;
            text-overflow: clip !important;
            vertical-align: middle !important;
          }

          table td:nth-child(1),
          table th:nth-child(1) {
            width: 42% !important;
            white-space: normal !important;
            word-break: normal !important;
            overflow-wrap: break-word !important;
          }
          table td:nth-child(2),
          table th:nth-child(2) {
            width: 18% !important;
            white-space: nowrap !important;
          }
          table td:nth-child(3),
          table th:nth-child(3) {
            width: 11% !important;
            white-space: nowrap !important;
          }
          table td:nth-child(4),
          table th:nth-child(4) {
            width: 29% !important;
            white-space: nowrap !important;
          }

          .hiprint-paper-number,
          .hiprint-paperNumber,
          [class*="paper-number"],
          [class*="paperNumber"] {
            white-space: nowrap !important;
            word-break: keep-all !important;
            overflow-wrap: normal !important;
            line-height: 1 !important;
          }
        </style>
      `;
    }
  })
  } catch (error) {
    printLoading.close()
    throw error
  }
}


function handleExpandExchange(value, expandedRows) {
  if (!ifExpand(expandedRows)) {
    return
  }
  expandedRowKeys.value = expandedRows.map(it => it.id)
  loadShipmentOrderDetail(value)
}

function loadShipmentOrderDetail(row) {
  const index = shipmentOrderList.value.findIndex(it => it.id === row.id)
  if (index === -1) return Promise.resolve()
  detailLoading.value[index] = true
  return listByShipmentOrderId(row.id).then(res => {
    if (res.data?.length) {
      const details = res.data.map(it => {
        return {
          ...it,
          warehouseName: useWmsStore().warehouseMap.get(it.warehouseId)?.warehouseName
        }
      })
      shipmentOrderList.value[index].details = details
    }
  }).finally(() => {
    detailLoading.value[index] = false
  })
}

function ifExpand(expandedRows) {
  if (expandedRows.length < expandedRowKeys.value.length) {
    expandedRowKeys.value = expandedRows.map(it => it.id)

    return false;
  }

  return true
}

function getActiveSkuCode() {
  return activeSkuCode.value
}

function getDetailSkuCode(row) {
  return row?.itemSku?.skuCode || row?.skuCode || ''
}

function isMatchedSku(row) {
  const activeSkuCode = getActiveSkuCode()
  return !!activeSkuCode && getDetailSkuCode(row) === activeSkuCode
}

function getDetailRowClassName({ row }) {
  return isMatchedSku(row) ? 'sku-highlight-row' : ''
}

function getMatchedSkuRows() {
  const page = document.querySelector('.shipment-order-page')
  return Array.from(page?.querySelectorAll('.sku-highlight-row') || [])
}

function scrollToMatchedSku(resetIndex = false) {
  if (!getActiveSkuCode()) return
  nextTick(() => {
    window.setTimeout(() => {
      const rows = getMatchedSkuRows()
      matchedSkuRowCount.value = rows.length
      skuFindLoading.value = false
      if (!rows.length) return
      if (resetIndex || matchedSkuRowIndex.value >= rows.length) {
        matchedSkuRowIndex.value = 0
      }
      rows[matchedSkuRowIndex.value]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 50)
  })
}

function scrollToPrevMatchedSku() {
  if (!getActiveSkuCode()) return
  nextTick(() => {
    window.setTimeout(() => {
      const rows = getMatchedSkuRows()
      matchedSkuRowCount.value = rows.length
      if (!rows.length) return
      matchedSkuRowIndex.value = (matchedSkuRowIndex.value - 1 + rows.length) % rows.length
      rows[matchedSkuRowIndex.value]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 50)
  })
}

function scrollToNextMatchedSku() {
  if (!getActiveSkuCode()) return
  nextTick(() => {
    window.setTimeout(() => {
      const rows = getMatchedSkuRows()
      matchedSkuRowCount.value = rows.length
      if (!rows.length) return
      matchedSkuRowIndex.value = (matchedSkuRowIndex.value + 1) % rows.length
      rows[matchedSkuRowIndex.value]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 50)
  })
}

function getRowKey(row) {
  return row.id
}

function initLookupOptions() {
  if (!wmsStore.warehouseList.length) {
    wmsStore.getWarehouseList()
  }
  if (!wmsStore.merchantList.length) {
    wmsStore.getMerchantList()
  }
}

onMounted(() => {
  initLookupOptions()
  applyRouteSkuFilter()
  getList()
})

onActivated(() => {
  if (applyRouteSkuFilter()) getList()
})
</script>
<style lang="scss">
.shipment-order-page .filter-form {
  display: flex;
  flex-wrap: wrap;
  column-gap: 16px;
}

.shipment-order-page .filter-form > .el-form-item {
  align-items: center;
  margin-bottom: 14px;
}

.shipment-order-page .filter-form .el-form-item__label {
  width: 80px !important;
  justify-content: flex-start;
  text-align: left;
}

.shipment-order-page .filter-item {
  width: calc(25% - 12px);
  margin-right: 0;
}

.shipment-order-page .filter-item-full {
  width: 100%;
}

.shipment-order-page .filter-item-actions {
  width: 100%;
}

.shipment-order-page .filter-radio-group {
  display: flex;
  flex-wrap: wrap;
  row-gap: 8px;
}

.shipment-order-page .action-btn {
  min-width: 96px;
}

.shipment-order-page.is-en .action-btn {
  min-width: 110px;
}

.shipment-order-page.is-en .el-form-item__label {
  white-space: nowrap;
}

.shipment-order-page.is-en .filter-item-actions .el-form-item__content {
  margin-left: 170px !important;
}

@media (max-width: 1600px) {
  .shipment-order-page .filter-item {
    width: calc(33.33% - 11px);
  }
}

@media (max-width: 1200px) {
  .shipment-order-page .filter-item {
    width: calc(50% - 8px);
  }
}

@media (max-width: 768px) {
  .shipment-order-page .filter-item,
  .shipment-order-page .filter-item-actions {
    width: 100%;
  }
}

.shipment-order-page .el-statistic__content {
  font-size: 14px;
  white-space: nowrap;
}

.shipment-order-page .flex-space-between {
  gap: 8px;
  flex-wrap: nowrap;
}

.shipment-order-page .el-table .vertical-top-cell {
  vertical-align: top
}
.shipment-order-page .el-table .sku-highlight-row > td {
  background: #fff4b8 !important;
}

.shipment-order-page .sku-find-floating {
  position: fixed;
  top: 84px;
  right: 32px;
  z-index: 2000;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12);
  cursor: move;
  touch-action: none;
  user-select: none;
}

.shipment-order-page .sku-find-floating .el-button {
  width: 34px;
}

@media (max-width: 768px) {
  .shipment-order-page .sku-find-floating {
    top: auto;
    right: 16px;
    bottom: 18px;
  }
}
.shipment-order-page .sku-find-count {
  width: 56px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #606266;
  font-size: 13px;
}
.shipment-order-page .sku-highlight-text {
  color: #8a5a00;
  font-weight: 600;
}

</style>
