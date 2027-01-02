<template>
  <div class="app-container check-order-page" :class="{ 'is-en': isEn }">
    <el-card>
      <el-form :model="queryParams" ref="queryRef" :label-width="formLabelWidth" class="filter-form" @submit.prevent>
        <el-form-item class="filter-item filter-item-full" :label="isEn ? 'Stocktake Status' : '盘库状态'" prop="orderStatus" :label-width="isEn ? '170px' : undefined">
          <el-radio-group v-model="queryParams.orderStatus" @change="handleQuery" class="filter-radio-group">
            <el-radio-button
              :key="-2"
              :label="-2"
            >
              {{ isEn ? 'All' : '全部' }}
            </el-radio-button>
            <el-radio-button
              v-for="item in translatedCheckStatusOptions"
              :key="item.value"
              :label="item.value"
            >
              {{ item.label }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item class="filter-item" :label="isEn ? 'Stocktake No.' : '盘库单号'" prop="orderNo" :label-width="isEn ? '170px' : undefined">
          <el-input
            v-model="queryParams.orderNo"
            :placeholder="isEn ? 'Please enter stocktake order number' : '请输入盘库单号'"
            clearable
            @keyup.enter.prevent="handleQuery"
          />
        </el-form-item>
        <el-form-item class="filter-item" label="SKU" prop="skuCode" :label-width="isEn ? '170px' : undefined">
          <el-input
            v-model="queryParams.skuCode"
            :placeholder="isEn ? 'Please enter SKU' : '请输入SKU编号'"
            clearable
            @keyup.enter.prevent="handleQuery"
          />
        </el-form-item>
        <el-form-item class="filter-item filter-item-actions">
          <el-button type="primary" icon="Search" class="action-btn" @click="handleQuery">{{ isEn ? 'Search' : '搜索' }}</el-button>
          <el-button icon="Refresh" class="action-btn" @click="resetQuery">{{ isEn ? 'Reset' : '重置' }}</el-button>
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

      <el-row :gutter="10" class="mb8 check-toolbar" type="flex" justify="space-between">
        <el-col :span="6"><span style="font-size: large">{{ isEn ? 'Stocktake Orders' : '盘库单' }}</span></el-col>
        <el-col :span="18" class="check-toolbar-actions">
          <el-button
            v-if="!smartCheckMode"
            type="primary"
            plain
            icon="Plus"
            @click="handleAdd"
            v-hasPermi="['wms:check:edit']"
          >{{ isEn ? 'Submit Stocktake' : '提交盘库单' }}</el-button>
          <el-button
            v-if="!smartCheckMode"
            type="primary"
            icon="Aim"
            @click="handleEnterSmartCheck"
            v-hasPermi="['wms:check:all']"
          >{{ isEn ? 'Smart Inventory Check' : '库存智能核查' }}</el-button>
          <template v-if="smartCheckMode">
            <span class="smart-selected-count">{{ isEn ? 'Selected' : '已选' }} {{ selectedSmartRows.length }} {{ isEn ? '' : '个' }}</span>
            <el-button
              type="primary"
              icon="Search"
              :loading="smartCheckLoading"
              :disabled="!selectedSmartRows.length"
              @click="handleStartSmartCheck"
              v-hasPermi="['wms:check:all']"
            >{{ isEn ? 'Start Check' : '开始核查' }}</el-button>
            <el-button icon="Close" @click="handleCancelSmartCheck">{{ isEn ? 'Cancel' : '取消' }}</el-button>
          </template>
        </el-col>
      </el-row>

      <el-table v-loading="loading" :data="checkOrderList" border class="mt20"
                ref="checkOrderTableRef"
                :row-key="getRowKey"
                :row-class-name="getRowClassName"
                :expand-row-keys="expandedRowKeys"
                :empty-text="isEn ? 'No stocktake orders' : '暂无盘库单'"
                cell-class-name="vertical-top-cell"
                @expand-change="handleExpandExchange"
                @selection-change="handleSmartSelectionChange"
      >
        <el-table-column
          v-if="smartCheckMode"
          type="selection"
          width="52"
          :reserve-selection="true"
          :selectable="isSmartCheckSelectable"
        />
        <el-table-column type="expand">
          <template #default="props">
            <div style="padding: 0 50px 20px 50px">
              <h3>{{ isEn ? 'Item Details' : '商品明细' }}</h3>
              <el-table :data="props.row.details" v-loading="detailLoading[props.$index]" :empty-text="isEn ? 'No item details' : '暂无商品明细'" :row-class-name="getDetailRowClassName">
                <el-table-column :label="isEn ? 'Item Name' : '商品名称'">
                  <template #default="{ row }">
                    <div>{{ getDetailItemName(row) }}</div>
                  </template>
                </el-table-column>
                <el-table-column :label="isEn ? 'SKU Code' : 'SKU编号'">
                  <template #default="{ row }">
                    <div :class="{ 'sku-highlight-text': isMatchedSku(row) }">{{ getDetailSkuCode(row) || '-' }}</div>
                  </template>
                </el-table-column>
                <el-table-column :label="isEn ? 'Counted Qty' : '盘点到的库存/实盘'" align="right">
                  <template #default="{ row }">
                    <el-statistic :value="Number(getCountedQuantity(row))" :precision="0"/>
                  </template>
                </el-table-column>
                <el-table-column :label="isEn ? 'System Qty' : '实际库存/系统库存'" align="right">
                  <template #default="{ row }">
                    <el-statistic :value="Number(getActualQuantity(row))" :precision="0"/>
                  </template>
                </el-table-column>
                <el-table-column :label="isEn ? 'Difference' : '差额'" align="right">
                  <template #default="{ row }">
                    <div>{{ getDifferenceDisplay(row) }}</div>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </template>
        </el-table-column>
        <el-table-column :label="isEn ? 'Order No.' : '单号'" align="left" prop="orderNo" min-width="180" show-overflow-tooltip />
        <el-table-column :label="isEn ? 'Warehouse' : '仓库'" align="left" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <div>{{ useWmsStore().warehouseMap.get(row.warehouseId)?.warehouseName }}</div>
          </template>
        </el-table-column>
        <el-table-column :label="isEn ? 'Stocktake Status' : '盘库状态'" align="center" prop="orderStatus" min-width="90">
          <template #default="{ row }">
            <dict-tag :options="translatedCheckStatusOptions" :value="row.orderStatus" />
          </template>
        </el-table-column>
        <el-table-column :label="isEn ? 'Difference Total' : '差额合计'" align="right" min-width="120">
          <template #default="{ row }">
            <el-statistic :value="Number(row.totalQuantity)" :precision="0"/>
          </template>
        </el-table-column>
        <el-table-column :label="isEn ? 'Operation Time' : '操作时间'" align="left" width="170">
          <template #default="{ row }">
            <div>{{ isEn ? 'Created: ' : '创建：' }}{{ parseTime(row.createTime, '{mm}-{dd} {hh}:{ii}') }}</div>
            <div>{{ isEn ? 'Updated: ' : '更新：' }}{{ parseTime(row.updateTime, '{mm}-{dd} {hh}:{ii}') }}</div>
          </template>
        </el-table-column>
        <el-table-column :label="isEn ? 'Operator' : '操作人'" align="left">
          <template #default="{ row }">
            <div>{{ row.createBy }}</div>
            <div v-if="row.updateBy">{{ row.updateBy }}</div>
          </template>
        </el-table-column>

        <el-table-column :label="isEn ? 'Remark' : '备注'" prop="remark">
          <template #default="{ row }">{{ formatStocktakeRemark(row.remark) }}</template>
        </el-table-column>
        <el-table-column :label="isEn ? 'Actions' : '操作'" align="right" class-name="small-padding fixed-width" width="140">
          <template #default="scope">
            <div>
              <el-popover
                placement="left"
                :title="isEn ? 'Tip' : '提示'"
                :width="300"
                trigger="hover"
                :disabled="scope.row.orderStatus === 0"
                :content="getEditDisabledTip(scope.row)"
              >
                <template #reference>
                  <el-button link type="primary" @click="handleUpdate(scope.row)" v-hasPermi="['wms:check:edit']" :disabled="[-1, 1].includes(scope.row.orderStatus)">{{ isEn ? 'Edit' : '修改' }}</el-button>
                </template>
              </el-popover>
              <el-button link type="primary" @click="handleViewRow(scope.row)" v-hasPermi="['wms:check:all']">
                {{ isSmartCheckOrder(scope.row)
                  ? (isEn ? 'Report' : '查看报告')
                  : (expandedRowKeys.includes(scope.row.id) ? (isEn ? 'Collapse' : '收起') : (isEn ? 'View' : '查看')) }}
              </el-button>
            </div>
            <div class="mt10">
              <el-popover
                placement="left"
                :title="isEn ? 'Tip' : '提示'"
                :width="300"
                trigger="hover"
                :disabled="[-1, 0].includes(scope.row.orderStatus)"
                :content="getDeleteDisabledTip(scope.row)"
              >
                <template #reference>
                  <el-button link type="danger" @click="handleDelete(scope.row)" v-hasPermi="['wms:check:edit']" :disabled="scope.row.orderStatus === 1">{{ isEn ? 'Delete' : '删除' }}</el-button>
                </template>
              </el-popover>
              <el-button link type="primary" @click="handlePrint(scope.row)" v-hasPermi="['wms:check:all']">{{ isEn ? 'Print' : '打印' }}</el-button>
            </div>
            <div class="mt10">
              <el-button link type="primary" @click="handleExport(scope.row)" v-hasPermi="['wms:check:all']">{{ isEn ? 'Export' : '导出' }}</el-button>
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
    <check-order-detail
      ref="checkOrderDetailRef"
      :model-value="watchDetailObj.show"
      :order-no="watchDetailObj.orderNo"
      @handle-cancel-click="watchDetailObj.show = false"
    />
    <el-dialog
      v-model="smartSnapshotDateVisible"
      :title="isEn ? 'Select Inventory Baseline Date' : '选择库存对比日期'"
      width="420px"
      destroy-on-close
      :close-on-click-modal="false"
    >
      <el-form label-position="top" @submit.prevent>
        <el-form-item :label="isEn ? 'Compare counted quantities with end-of-day inventory on' : '将实盘数量与以下日期的日终库存进行对比'" required>
          <el-date-picker
            v-model="smartSnapshotDate"
            type="date"
            value-format="YYYY-MM-DD"
            :format="isEn ? 'MM/DD/YYYY' : 'YYYY-MM-DD'"
            :placeholder="isEn ? 'Select date' : '请选择日期'"
            :disabled-date="disableFutureSnapshotDate"
            style="width: 100%"
          />
        </el-form-item>
        <el-alert
          :title="isEn ? 'The selected date is fixed in the preview and generated AUDIT order.' : '所选日期会固定在预览和生成的核查单中。'"
          type="info"
          :closable="false"
          show-icon
        />
      </el-form>
      <template #footer>
        <el-button @click="smartSnapshotDateVisible = false">{{ isEn ? 'Cancel' : '取消' }}</el-button>
        <el-button type="primary" :loading="smartCheckLoading" @click="confirmSmartSnapshotDate">
          {{ isEn ? 'Start Check' : '开始核查' }}
        </el-button>
      </template>
    </el-dialog>
    <el-dialog
      v-model="smartReportVisible"
      custom-class="smart-check-dialog"
      :title="isEn ? 'Smart Inventory Check Report' : '库存智能核查报告'"
      width="88%"
      top="4vh"
      destroy-on-close
      :close-on-click-modal="false"
    >
      <div v-loading="smartCheckLoading || smartConfirmLoading" class="smart-check-report">
        <div class="report-head">
          <div class="report-subtitle">{{ smartReportSubtitle }}</div>
        </div>
        <div class="smart-summary-panel">
          <div class="smart-summary-strip">
            <div class="smart-summary-cell">
              <div class="smart-summary-title">{{ isEn ? 'Shortage (Missing / Uncounted)' : '缺少（盘亏/未盘到）' }}</div>
              <div class="smart-summary-num is-shortage">{{ smartCheckReport?.shortageCount || 0 }}</div>
              <div class="smart-summary-meta">
                <span>{{ isEn ? 'Actual shortage' : '实际缺少' }}：<strong>{{ smartBreakdown.actualShortageCount }}</strong></span>
                <span>{{ isEn ? 'From mismatch' : '库位差异' }}：{{ smartBreakdown.mismatchShortageCount }}</span>
              </div>
            </div>
            <div class="smart-summary-cell">
              <div class="smart-summary-title">{{ isEn ? 'Surplus (Extra Counted)' : '多了（盘盈/多盘出）' }}</div>
              <div class="smart-summary-num is-surplus">{{ smartCheckReport?.surplusCount || 0 }}</div>
              <div class="smart-summary-meta">
                <span>{{ isEn ? 'Actual surplus' : '实际多了' }}：<strong>{{ smartBreakdown.actualSurplusCount }}</strong></span>
                <span>{{ isEn ? 'From mismatch' : '库位差异' }}：{{ smartBreakdown.mismatchSurplusCount }}</span>
              </div>
            </div>
            <div
              class="smart-summary-cell is-clickable"
              :class="{ active: smartAnalysisView === 'mismatch' }"
              @click="switchSmartAnalysisView('mismatch')"
            >
              <div class="smart-summary-title">{{ isEn ? 'Location Mismatch (Total Matched)' : '库位差异（合计一致）' }}</div>
              <div class="smart-summary-num is-mismatch">{{ smartBreakdown.mismatchSkuCount }}</div>
              <div class="smart-summary-meta">
                <span class="smart-summary-action">{{ isEn ? 'View system vs. counted locations →' : '查看系统与实盘位置对照 →' }}</span>
              </div>
            </div>
            <div class="smart-summary-cell">
              <div class="smart-summary-title">{{ isEn ? 'Matched' : '数量一致' }}</div>
              <div class="smart-summary-num is-matched">{{ smartCheckReport?.matchedCount || 0 }}</div>
              <div class="smart-summary-meta">
                <span>{{ isEn ? 'Qty & location matched' : '数量与位置均一致，无需处理' }}</span>
              </div>
            </div>
          </div>
          <div class="smart-summary-note">
            {{ isEn
              ? 'Note: Both Shortage and Surplus include Location Mismatch SKUs (missing at system location but found at another location; total qty matches, transfer only).'
              : '注：「缺少」与「多了」均包含库位差异 SKU（同 SKU 在系统位置未盘到、在其他位置盘出，合计数量一致，仅需调货）。' }}
          </div>
        </div>

        <div class="view-toolbar">
          <div class="view-toolbar-left">
            <el-radio-group v-model="smartAnalysisView" size="default" @change="handleSmartAnalysisViewChange">
              <el-radio-button label="sku">{{ isEn ? 'SKU Summary' : 'SKU汇总' }}</el-radio-button>
              <el-radio-button label="location">{{ isEn ? 'By Location' : '库位明细' }}</el-radio-button>
              <el-radio-button label="mismatch">{{ isEn ? 'Location Mismatch' : '库位差异' }}</el-radio-button>
            </el-radio-group>
            <span class="view-hint">{{ smartViewHint }}</span>
          </div>
          <div class="view-toolbar-right">
            <el-select
              v-if="smartAnalysisView === 'sku'"
              v-model="smartStatusFilter"
              multiple
              collapse-tags
              collapse-tags-tooltip
              clearable
              size="default"
              :placeholder="isEn ? 'All statuses' : '全部状态'"
              class="status-filter"
              @change="handleSmartStatusFilterChange"
            >
              <el-option :label="isEn ? 'Location mismatch' : '库位差异'" value="LOCATION_MISMATCH" />
              <el-option :label="isEn ? 'Actual shortage' : '实际缺少'" value="NET_SHORTAGE" />
              <el-option :label="isEn ? 'Actual surplus' : '实际多了'" value="NET_SURPLUS" />
              <el-option :label="isEn ? 'Matched' : '数量一致'" value="MATCHED" />
            </el-select>
            <el-button
              type="primary"
              plain
              icon="Download"
              :loading="smartExportLoading === smartAnalysisView"
              :disabled="!!smartExportLoading"
              @click="handleExportSmartReport(smartAnalysisView)"
            >{{ smartCurrentExportLabel }}</el-button>
            <el-button
              icon="Download"
              :loading="smartExportLoading === 'all'"
              :disabled="!!smartExportLoading"
              @click="handleExportSmartReport('all')"
            >{{ isEn ? 'Export Full Report (3 Sheets)' : '导出完整报告（3表）' }}</el-button>
          </div>
        </div>
        <el-table
          :data="smartReportRows"
          class="smart-report-table"
          height="520"
          border
          row-key="rowKey"
          :row-class-name="getSmartReportRowClass"
        >
          <el-table-column v-if="smartAnalysisView === 'mismatch'" type="expand">
            <template #default="{ row }">
              <div class="mismatch-location-wrap">
                <div class="mismatch-location-title">{{ isEn ? 'Location pairing' : '同一 SKU 的库位对应' }}</div>
                <el-table :data="row.locationRows || []" border size="small">
                  <el-table-column :label="isEn ? 'Source Location' : '来源仓库'" min-width="220" show-overflow-tooltip>
                    <template #default="scope">{{ getDetailWarehouseName(scope.row) || '-' }}</template>
                  </el-table-column>
                  <el-table-column :label="isEn ? 'System Qty' : '系统库存'" align="right" width="110">
                    <template #default="scope">{{ formatQuantity(scope.row.systemQuantity ?? getActualQuantity(scope.row)) }}</template>
                  </el-table-column>
                  <el-table-column :label="isEn ? 'Counted Qty' : '实盘数'" align="right" width="110">
                    <template #default="scope">{{ formatQuantity(scope.row.countedQuantity ?? getCountedQuantity(scope.row)) }}</template>
                  </el-table-column>
                  <el-table-column :label="isEn ? 'Difference' : '差值'" align="right" width="90">
                    <template #default="scope">{{ scope.row.differenceDisplay || formatDifference(scope.row.difference) }}</template>
                  </el-table-column>
                  <el-table-column :label="isEn ? 'Status' : '状态'" width="90">
                    <template #default="scope">{{ getSmartReportStatusText(scope.row) }}</template>
                  </el-table-column>
                </el-table>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="SKU" prop="skuCode" min-width="140" show-overflow-tooltip>
            <template #default="{ row }">{{ row.skuCode || row.skuId || '-' }}</template>
          </el-table-column>
          <el-table-column :label="isEn ? 'Item Name' : '商品名'" prop="itemName" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">{{ row.itemName || '-' }}</template>
          </el-table-column>
          <el-table-column
            v-if="smartAnalysisView !== 'mismatch'"
            :label="smartAnalysisView === 'sku' ? (isEn ? 'Locations' : '涉及库位') : (isEn ? 'Source Location' : '来源仓库')"
            min-width="180"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ getReportLocationText(row) }}</template>
          </el-table-column>
          <el-table-column
            v-if="smartAnalysisView === 'mismatch'"
            :label="isEn ? 'System Location' : '系统当前位置'"
            min-width="240"
          >
            <template #default="{ row }">
              <div class="correspondence-text">{{ formatMismatchSideText(row, true) }}</div>
            </template>
          </el-table-column>
          <el-table-column
            v-if="smartAnalysisView === 'mismatch'"
            :label="isEn ? 'Counted Location' : '实际盘到位置'"
            min-width="240"
          >
            <template #default="{ row }">
              <div class="correspondence-text">{{ formatMismatchSideText(row, false) }}</div>
            </template>
          </el-table-column>
          <el-table-column :label="isEn ? 'System Qty' : '系统库存'" align="right" min-width="110">
            <template #default="{ row }">{{ formatQuantity(row.systemQuantity) }}</template>
          </el-table-column>
          <el-table-column :label="isEn ? 'Counted Qty' : '实盘数'" align="right" min-width="110">
            <template #default="{ row }">{{ formatQuantity(row.countedQuantity) }}</template>
          </el-table-column>
          <el-table-column :label="isEn ? 'Difference' : '差值'" align="right" min-width="100">
            <template #default="{ row }">
              <span class="diff-badge" :class="getDiffBadgeClass(row)">{{ row.differenceDisplay || formatDifference(row.difference) }}</span>
            </template>
          </el-table-column>
          <el-table-column v-if="smartAnalysisView !== 'mismatch'" :label="isEn ? 'Status' : '状态'" min-width="120">
            <template #default="{ row }">
              <span class="status-pill" :class="getStatusPillClass(row)">{{ getSmartReportStatusText(row) }}</span>
            </template>
          </el-table-column>
          <el-table-column v-if="smartAnalysisView !== 'mismatch'" :label="isEn ? 'Analysis' : '分析'" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ getSmartAnalysisText(row) }}</template>
          </el-table-column>
        </el-table>
        <el-row>
          <pagination
            v-show="smartReportTotal>0"
            :total="smartReportTotal"
            v-model:limit="smartReportQuery.pageSize"
            v-model:page="smartReportQuery.pageNum"
            @pagination="loadSmartReportDetails"
            class="mr10"
          />
        </el-row>
      </div>
      <template #footer>
        <div class="smart-dialog-footer">
          <el-button
            v-if="canConfirmSmartReport"
            type="primary"
            :loading="smartConfirmLoading"
            @click="handleConfirmSmartCheck"
          >{{ isEn ? 'Confirm Stocktake' : '确认盘库' }}</el-button>
          <span></span>
          <el-button @click="smartReportVisible = false">{{ isEn ? 'Close' : '关闭' }}</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="CheckOrder">
import {listCheckOrder, delCheckOrder, exportCheckOrder, getCheckOrder, smartCheckPreview, smartCheckPreviewDetails, smartCheckConfirm, exportSmartCheckOrderReport, exportSmartCheckPreviewReport} from "@/api/wms/checkOrder";
import {listByCheckOrderId} from "@/api/wms/checkOrderDetail";
import {computed, getCurrentInstance, nextTick, onMounted, reactive, ref, toRefs} from "vue";
import {useWmsStore} from "../../../../store/modules/wms";
import {ElMessageBox} from "element-plus";
import checkPanel from "@/components/PrintTemplate/check-panel";
import CheckOrderDetail from "@/views/wms/order/check/CheckOrderDetail.vue";
import useSettingsStore from '@/store/modules/settings'
import { translateByMap } from '@/locales/runtime-map'
import { createProgressLoading } from '@/utils/progressLoading'
import { blobValidate } from '@/utils/ruoyi'
import { downloadXlsx, getExportLanguageHeaders, prepareLanguageXlsx } from '@/utils/xlsxTranslate'
import { useFixedDrag } from '@/utils/useFixedDrag'
const { proxy } = getCurrentInstance();
const {wms_check_status} = proxy.useDict("wms_check_status");
const settingsStore = useSettingsStore()
const checkOrderList = ref([]);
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
const skuSearchToken = ref(0)
const { dragStyle: skuFindDragStyle, startDrag: startSkuFindDrag } = useFixedDrag()
const data = reactive({
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    orderNo: undefined,
    skuCode: undefined,
    orderStatus: -2,
  },
});
const watchDetailObj = ref({
  show: false,
  orderNo: null
})
const checkOrderDetailRef = ref(null)
const checkOrderTableRef = ref(null)
const smartCheckMode = ref(false)
const selectedSmartRows = ref([])
const smartCheckLoading = ref(false)
const smartConfirmLoading = ref(false)
const smartSnapshotDateVisible = ref(false)
const smartSnapshotDate = ref(getLocalDateString(new Date()))
const smartReportVisible = ref(false)
const smartCheckReport = ref(null)
const smartReportSource = ref(null)
const smartReportRows = ref([])
const smartReportTotal = ref(0)
const smartReportQuery = ref({
  pageNum: 1,
  pageSize: 20
})
const smartAnalysisView = ref('sku')
const smartStatusFilter = ref([])
const smartReportAllDetails = ref([])
const smartExportLoading = ref('')
const { queryParams } = toRefs(data);
const tr = (text) => translateByMap(text, settingsStore.language || 'zh-cn')
const isEn = computed(() => (settingsStore.language || 'zh-cn') === 'en')
const smartCurrentExportLabel = computed(() => {
  if (smartAnalysisView.value === 'location') {
    return isEn.value ? 'Export By Location' : '导出库位明细'
  }
  if (smartAnalysisView.value === 'mismatch') {
    return isEn.value ? 'Export Location Mismatch' : '导出库位差异'
  }
  return isEn.value ? 'Export SKU Summary' : '导出 SKU汇总'
})
const smartViewHint = computed(() => {
  if (smartAnalysisView.value === 'mismatch') {
    return isEn.value
      ? 'Only SKUs whose total quantity matches but locations conflict'
      : '只显示合计数量对得上、但库位不一致、需要调货的 SKU'
  }
  if (smartAnalysisView.value === 'sku') {
    return isEn.value ? 'One row per SKU with total quantity' : '每个 SKU 一行，按全部库位合计'
  }
  return isEn.value ? 'One row per location, same as the original stocktake' : '每个库位一行，与盘库原始结果一致'
})

const smartBreakdown = computed(() => {
  if (smartReportAllDetails.value.length) {
    return computeReportBreakdown(smartReportAllDetails.value)
  }
  const report = smartCheckReport.value || {}
  return {
    mismatchSkuCount: Number(report.locationMismatchSkuCount || 0),
    mismatchShortageCount: Number(report.shortageFromMismatchCount || 0),
    mismatchSurplusCount: Number(report.surplusFromMismatchCount || 0),
    actualShortageCount: Number(report.actualShortageCount ?? Math.max((report.shortageCount || 0) - (report.shortageFromMismatchCount || 0), 0)),
    actualSurplusCount: Number(report.actualSurplusCount ?? Math.max((report.surplusCount || 0) - (report.surplusFromMismatchCount || 0), 0))
  }
})
const formLabelWidth = computed(() => '80px')
const translatedCheckStatusOptions = computed(() => (wms_check_status.value || []).map(it => ({ ...it, label: tr(it.label) })))
const skuFindCountText = computed(() => {
  if (skuFindLoading.value) return isEn.value ? 'Searching...' : '查找中...'
  return matchedSkuRowCount.value ? `${matchedSkuRowIndex.value + 1}/${matchedSkuRowCount.value}` : (isEn.value ? 'No match' : '无匹配')
})
const wmsStore = useWmsStore()

function getCheckOrderStateLabel(row) {
  if (isEn.value) {
    return row.orderStatus === 1 ? 'completed' : 'voided'
  }
  return row.orderStatus === 1 ? '完成盘点' : '作废'
}

function getEditDisabledTip(row) {
  if (isEn.value) {
    return `Stocktake order [${row.orderNo}] has been ${getCheckOrderStateLabel(row)} and cannot be edited.`
  }
  return `盘库单【${row.orderNo}】已${getCheckOrderStateLabel(row)}，无法修改！`
}

function getDeleteDisabledTip(row) {
  if (isEn.value) {
    return `Stocktake order [${row.orderNo}] has been completed and cannot be deleted.`
  }
  return `盘库单【${row.orderNo}】已完成盘点，无法删除！`
}

const smartReportSubtitle = computed(() => {
  const report = smartCheckReport.value || {}
  const orderCount = report.sourceOrderCount ?? '-'
  const skuCount = report.systemSkuCount ?? (report.details?.length || 0)
  const snapshotDate = report.snapshotDate || smartSnapshotDate.value || '-'
  return isEn.value
    ? `Inventory baseline ${snapshotDate} EOD - Checked ${orderCount} stocktake orders - ${skuCount} SKUs`
    : `库存基准日 ${snapshotDate} 日终 · 已核查 ${orderCount} 个盘库单 · ${skuCount} 个 SKU`
})
const canConfirmSmartReport = computed(() => smartReportSource.value === 'preview' && smartCheckReport.value && !smartCheckReport.value.orderId)

function getOrderOpTime(row) {
  const updateTime = row?.updateTime ? new Date(row.updateTime).getTime() : 0
  const createTime = row?.createTime ? new Date(row.createTime).getTime() : 0
  return Math.max(updateTime || 0, createTime || 0)
}

function sortOrdersByRecentOp(rows) {
  return [...(rows || [])].sort((a, b) => getOrderOpTime(b) - getOrderOpTime(a))
}

/** 查询盘库单列表（SKU 搜索逻辑对齐入库/出库/移库） */
function getList() {
  loading.value = true;
  const query = {...queryParams.value}
  query.orderNo = query.orderNo?.trim() || undefined
  query.skuCode = query.skuCode?.trim() || undefined
  activeSkuCode.value = query.skuCode || ''
  skuFindLoading.value = !!query.skuCode
  matchedSkuRowCount.value = 0
  matchedSkuRowIndex.value = 0
  const searchToken = ++skuSearchToken.value
  if (query.orderStatus === -2) {
    query.orderStatus = null
  }
  listCheckOrder(query).then(response => {
    if (searchToken !== skuSearchToken.value) return
    // 有 SKU 时后端已过滤无关盘库单；前端再按操作时间最近优先排序
    const rows = query.skuCode
      ? sortOrdersByRecentOp(response.rows)
      : (response.rows || [])
    checkOrderList.value = rows;
    total.value = response.total;
    detailLoading.value = checkOrderList.value.map(() => false)
    if (query.skuCode) {
      // 与入库一致：匹配单全部展开；明细按 SKU 拉取后，再隐藏没有任何匹配明细的盘库单
      expandedRowKeys.value = checkOrderList.value.map(row => row.id)
      Promise.all(checkOrderList.value.map(row => loadCheckOrderDetail(row, {
        skuCode: query.skuCode,
        force: true
      }))).then(() => {
        if (searchToken !== skuSearchToken.value) return
        const sku = String(query.skuCode).toLowerCase()
        const matchedRows = checkOrderList.value.filter(row =>
          (row.details || []).some(detail => String(getDetailSkuCode(detail) || '').toLowerCase() === sku)
        )
        checkOrderList.value = matchedRows
        detailLoading.value = matchedRows.map(() => false)
        expandedRowKeys.value = matchedRows.map(row => row.id)
        // 后端若未过滤，以当前页实际匹配数为准，避免未匹配单继续显示
        if (matchedRows.length !== rows.length) {
          total.value = matchedRows.length
        }
        loading.value = false
        scrollToMatchedSku(true)
      }).catch(() => {
        if (searchToken !== skuSearchToken.value) return
        loading.value = false
        skuFindLoading.value = false
      })
    } else {
      expandedRowKeys.value = []
      skuFindLoading.value = false
      loading.value = false
    }
  }).catch(() => {
    if (searchToken !== skuSearchToken.value) return
    loading.value = false
    skuFindLoading.value = false
  });
}

/** 鎼滅储鎸夐挳鎿嶄綔 */
function handleQuery() {
  queryParams.value.pageNum = 1;
  getList();
}

/** 閲嶇疆鎸夐挳鎿嶄綔 */
function resetQuery() {
  proxy.resetForm("queryRef");
  handleQuery();
}

/** 鏂板鎸夐挳鎿嶄綔 */
function handleAdd() {
  proxy.$router.push({ path: "/checkOrderEdit" });
}

/** 鍒犻櫎鎸夐挳鎿嶄綔 */
function handleDelete(row) {
  const _ids = row.id || ids.value;
  proxy.$modal.confirm(`确认删除盘库单【${row.orderNo}】吗？`).then(function() {
    loading.value = true;
    return delCheckOrder(_ids);
  }).then(() => {
    proxy.$modal.msgSuccess(isEn.value ? 'Deleted' : '删除成功');
  }).finally(() => {
    loading.value = false;
    getList();
  });
}

function handleUpdate(row) {
  proxy.$router.push({ path: "/checkOrderEdit",  query: { id: row.id } });
}

function handleGoDetail(row) {
  const index = expandedRowKeys.value.indexOf(row.id)
  if (index !== -1) {
    // 收起
    expandedRowKeys.value.splice(index, 1)
  } else {
    // 展开
    expandedRowKeys.value.push(row.id)
    loadCheckOrderDetail(row).then(() => scrollToMatchedSku(true))
  }
}

function handleViewRow(row) {
  if (isSmartCheckOrder(row)) {
    handleViewSmartReport(row)
    return
  }
  handleGoDetail(row)
}

function handleEnterSmartCheck() {
  smartCheckMode.value = true
  selectedSmartRows.value = []
  nextTick(() => checkOrderTableRef.value?.clearSelection?.())
}

function handleCancelSmartCheck() {
  smartCheckMode.value = false
  selectedSmartRows.value = []
  nextTick(() => checkOrderTableRef.value?.clearSelection?.())
}

function handleSmartSelectionChange(selection) {
  selectedSmartRows.value = selection.filter(row => isSmartCheckSelectable(row))
}

function isSmartCheckSelectable(row) {
  return !isSmartCheckOrder(row)
}

async function handleExport(row) {
  const progressLoading = createProgressLoading(isEn.value ? 'Exporting file' : '正在导出文件')
  try {
    const blobData = await exportCheckOrder(row.id, { headers: getExportLanguageHeaders(isEn.value) })
    const isBlob = blobValidate(blobData)
    if (!isBlob) {
      const resText = await blobData.text()
      const rspObj = JSON.parse(resText)
      throw new Error(rspObj?.msg || tr('导出失败'))
    }
    const excelData = await prepareLanguageXlsx(blobData, isEn.value)
    await progressLoading.finish()
    downloadXlsx(excelData, `${isEn.value ? 'Stocktake Details' : '盘库单明细'}-${row.orderNo || row.id}.xlsx`)
  } catch (e) {
    progressLoading.close()
    proxy.$modal.msgError(e?.message || tr('导出失败'))
  }
}

function isSmartCheckOrder(row) {
  return row?.orderNo?.startsWith('AUDIT-')
}

function formatStocktakeRemark(remark) {
  if (!isEn.value || !remark) {
    return remark || ''
  }
  const text = String(remark)
  const summaryMatch = text.match(/含\s*(\d+)\s*单\s*[·-]?\s*缺\s*(\d+)\s*多\s*(\d+)\s*一致\s*(\d+)/)
  if (summaryMatch) {
    const [, orderCount, shortageCount, surplusCount, matchedCount] = summaryMatch
    return `${orderCount} orders - Shortage ${shortageCount}, Surplus ${surplusCount}, Matched ${matchedCount}`
  }
  return tr(text)
}

function getSmartReportStatusText(row) {
  if (row?.analysisType === 'LOCATION_MISMATCH') {
    return isEn.value ? 'Location mismatch' : '库位差异'
  }
  if (isEn.value) {
    if (row.status === 'SHORTAGE') return 'Shortage'
    if (row.status === 'SURPLUS') return 'Surplus'
    if (row.status === 'MATCHED') return 'Matched'
  }
  if (row.status === 'SHORTAGE') return '盘亏'
  if (row.status === 'SURPLUS') return '盘盈'
  if (row.status === 'MATCHED') return '数量一致'
  return row.statusText || row.remark || '-'
}

function getRowClassName({ row }) {
  return isSmartCheckOrder(row) ? 'smart-audit-row' : ''
}

function handleStartSmartCheck() {
  if (!selectedSmartRows.value.length) {
    proxy.$modal.msgWarning(isEn.value ? 'Please select stocktake orders' : '请选择需要核查的盘库单')
    return
  }
  smartSnapshotDate.value = smartSnapshotDate.value || getLocalDateString(new Date())
  smartSnapshotDateVisible.value = true
}

async function confirmSmartSnapshotDate() {
  if (!smartSnapshotDate.value) {
    proxy.$modal.msgWarning(isEn.value ? 'Please select an inventory baseline date' : '请选择库存对比日期')
    return
  }
  smartCheckLoading.value = true
  try {
    const res = await smartCheckPreview({
      sourceOrderIds: selectedSmartRows.value.map(row => row.id),
      snapshotDate: smartSnapshotDate.value
    })
    smartCheckReport.value = res.data
    smartReportAllDetails.value = []
    smartReportSource.value = 'preview'
    smartAnalysisView.value = 'sku'
    smartStatusFilter.value = []
    resetSmartReportPagination()
    await loadSmartReportDetails()
    smartSnapshotDateVisible.value = false
    smartReportVisible.value = true
  } finally {
    smartCheckLoading.value = false
  }
}

async function handleConfirmSmartCheck() {
  if (!selectedSmartRows.value.length) {
    return
  }
  await proxy.$modal.confirm(isEn.value ? 'Confirm stocktake and create an AUDIT order?' : '确认盘库并生成核查单吗？')
  smartConfirmLoading.value = true
  try {
    const res = await smartCheckConfirm({
      sourceOrderIds: selectedSmartRows.value.map(row => row.id),
      previewToken: smartCheckReport.value?.previewToken,
      snapshotDate: smartCheckReport.value?.snapshotDate || smartSnapshotDate.value
    })
    smartCheckReport.value = res.data
    smartReportSource.value = 'audit'
    proxy.$modal.msgSuccess(isEn.value ? 'AUDIT order created' : '核查盘库单已生成')
    smartReportVisible.value = false
    handleCancelSmartCheck()
    getList()
  } finally {
    smartConfirmLoading.value = false
  }
}

async function handleViewSmartReport(row) {
  smartCheckLoading.value = true
  try {
    const orderRes = await getCheckOrder(row.id)
    const order = orderRes.data || row
    smartReportAllDetails.value = order.details || []
    smartCheckReport.value = buildSmartReportFromOrder(order)
    smartReportSource.value = 'audit'
    smartAnalysisView.value = 'sku'
    smartStatusFilter.value = []
    resetSmartReportPagination()
    await loadSmartReportDetails()
    smartReportVisible.value = true
  } finally {
    smartCheckLoading.value = false
  }
}

async function loadSmartReportDetails() {
  const report = smartCheckReport.value
  if (!report || (smartReportSource.value === 'preview' && !report.previewToken && !smartReportAllDetails.value.length)) {
    smartReportRows.value = []
    smartReportTotal.value = 0
    return
  }
  smartCheckLoading.value = true
  try {
    if (smartReportAllDetails.value.length) {
      let allRows = buildSmartAnalysisRows(smartReportAllDetails.value, smartAnalysisView.value)
      allRows = applySmartStatusFilter(allRows)
      const pageNum = smartReportQuery.value.pageNum || 1
      const pageSize = smartReportQuery.value.pageSize || 20
      const from = (pageNum - 1) * pageSize
      smartReportRows.value = allRows.slice(from, from + pageSize)
      smartReportTotal.value = allRows.length
      return
    }
    const query = {
      pageNum: smartReportQuery.value.pageNum,
      pageSize: smartReportQuery.value.pageSize,
      haveProfitAndLoss: false,
      analysisView: smartAnalysisView.value,
      statuses: smartAnalysisView.value === 'sku' && (smartStatusFilter.value || []).length
        ? smartStatusFilter.value.join(',')
        : undefined
    }
    const response = await smartCheckPreviewDetails(report.previewToken, query)
    const rows = getResponseRows(response)
      .map(buildSmartReportRow)
      .filter(row => smartAnalysisView.value === 'mismatch' || !isZeroQuantityMatched(row))
    smartReportRows.value = rows
    smartReportTotal.value = Number(response?.total ?? response?.data?.total ?? rows.length)
  } finally {
    smartCheckLoading.value = false
  }
}

async function handleExportSmartReport(view) {
  const report = smartCheckReport.value
  if (!report) {
    return
  }
  const targetView = view || smartAnalysisView.value || 'sku'
  const statuses = targetView === 'sku' && (smartStatusFilter.value || []).length
    ? smartStatusFilter.value.join(',')
    : undefined
  const params = {
    analysisView: targetView,
    lang: isEn.value ? 'en' : 'zh'
  }
  if (statuses) {
    params.statuses = statuses
  }
  const headers = getExportLanguageHeaders(isEn.value)
  smartExportLoading.value = targetView
  const progressLoading = createProgressLoading(isEn.value ? 'Exporting report' : '正在导出核查报告')
  try {
    let blobData
    if (smartReportSource.value === 'audit' && report.orderId) {
      blobData = await exportSmartCheckOrderReport(report.orderId, params, { headers })
    } else if (report.previewToken) {
      blobData = await exportSmartCheckPreviewReport(report.previewToken, params, { headers })
    } else {
      throw new Error(isEn.value ? 'Report data is unavailable, please reopen it' : '核查报告数据不可用，请重新打开')
    }
    const isBlob = blobValidate(blobData)
    if (!isBlob) {
      const resText = await blobData.text()
      const rspObj = JSON.parse(resText)
      throw new Error(rspObj?.msg || (isEn.value ? 'Export failed' : '导出失败'))
    }
    await progressLoading.finish()
    downloadXlsx(blobData, buildSmartExportFileName(report, targetView))
  } catch (e) {
    progressLoading.close()
    proxy.$modal.msgError(e?.message || (isEn.value ? 'Export failed' : '导出失败'))
  } finally {
    smartExportLoading.value = ''
  }
}

function buildSmartExportFileName(report, view) {
  const tag = report?.orderNo || (report?.snapshotDate ? `PREVIEW-${report.snapshotDate}` : 'PREVIEW')
  if (isEn.value) {
    if (view === 'location') return `Smart-Check-By-Location-${tag}.xlsx`
    if (view === 'mismatch') return `Smart-Check-Location-Mismatch-${tag}.xlsx`
    if (view === 'all') return `Smart-Check-Full-Report-${tag}.xlsx`
    return `Smart-Check-SKU-Summary-${tag}.xlsx`
  }
  if (view === 'location') return `库存智能核查-库位明细-${tag}.xlsx`
  if (view === 'mismatch') return `库存智能核查-库位差异-${tag}.xlsx`
  if (view === 'all') return `库存智能核查-完整报告-${tag}.xlsx`
  return `库存智能核查-SKU汇总-${tag}.xlsx`
}

function formatMismatchSideText(row, isSystemSide) {
  const rows = row?.locationRows || []
  const parts = []
  for (const item of rows) {
    const diff = Number(item.difference ?? (getCountedQuantity(item) - getActualQuantity(item)))
    if (isSystemSide && diff >= 0) continue
    if (!isSystemSide && diff <= 0) continue
    const name = getDetailWarehouseName(item) || item.warehouseName || (isEn.value ? 'Unknown Location' : '未知库位')
    const sys = formatQuantity(item.systemQuantity ?? getActualQuantity(item))
    const counted = formatQuantity(item.countedQuantity ?? getCountedQuantity(item))
    const absDiff = formatQuantity(Math.abs(diff))
    if (isEn.value) {
      parts.push(`${name} (Sys ${sys} / Counted ${counted}, ${isSystemSide ? '-' : '+'}${absDiff})`)
    } else {
      parts.push(`${name}（系统${sys} / 实盘${counted}，${isSystemSide ? '少' : '多'}${absDiff}）`)
    }
  }
  if (parts.length) {
    return parts.join(isEn.value ? '; ' : '；')
  }
  return (isSystemSide ? row?.systemLocations : row?.countedLocations) || '-'
}

function resetSmartReportPagination() {
  smartReportQuery.value.pageNum = 1
  smartReportRows.value = []
  smartReportTotal.value = 0
}

function handleSmartAnalysisViewChange() {
  resetSmartReportPagination()
  loadSmartReportDetails()
}

function switchSmartAnalysisView(view) {
  if (smartAnalysisView.value === view) {
    return
  }
  smartAnalysisView.value = view
  handleSmartAnalysisViewChange()
}

function applySmartStatusFilter(rows) {
  const selected = smartStatusFilter.value || []
  if (!selected.length) {
    return rows
  }
  return rows.filter(row => selected.includes(row.analysisType))
}

function handleSmartStatusFilterChange() {
  resetSmartReportPagination()
  loadSmartReportDetails()
}

function skuGroupKey(row) {
  return row?.skuId || row?.skuCode || ''
}

function describeSkuGroup(group) {
  const shortageParts = []
  const surplusParts = []
  const locationNames = []
  let systemTotal = 0
  let countedTotal = 0
  const diffRows = []
  for (const item of group) {
    systemTotal += Number(item.systemQuantity || 0)
    countedTotal += Number(item.countedQuantity || 0)
    const name = getDetailWarehouseName(item) || item.warehouseName
    if (name && !locationNames.includes(name)) locationNames.push(name)
    const difference = Number(item.difference || 0)
    if (difference === 0) continue
    diffRows.push(item)
    const abs = Math.abs(difference)
    const piece = `${name || '-'} ${difference < 0 ? '盘亏' : '盘盈'} ${abs}（系统${formatQuantity(item.systemQuantity)} / 实盘${formatQuantity(item.countedQuantity)}）`
    if (difference < 0) shortageParts.push(piece)
    else surplusParts.push(piece)
  }
  const net = countedTotal - systemTotal
  const isMismatch = net === 0 && shortageParts.length && surplusParts.length
  let correspondence = ''
  if (shortageParts.length && surplusParts.length) {
    correspondence = `${shortageParts.join('；')}  ↔  ${surplusParts.join('；')}`
  } else {
    correspondence = [...shortageParts, ...surplusParts].join('；')
  }
  return {
    group,
    first: group[0],
    systemTotal,
    countedTotal,
    net,
    isMismatch,
    correspondence,
    locationNames,
    diffRows,
    shortageRowCount: group.filter(item => Number(item.difference || 0) < 0).length,
    surplusRowCount: group.filter(item => Number(item.difference || 0) > 0).length
  }
}

function collectSkuGroups(details) {
  const locationRows = (details || [])
    .map(detail => buildSmartReportRow(detail))
    .filter(row => !isZeroQuantityMatched(row))
  const grouped = new Map()
  for (const row of locationRows) {
    const key = skuGroupKey(row)
    if (!key) continue
    if (!grouped.has(key)) grouped.set(key, [])
    grouped.get(key).push(row)
  }
  const skuGroups = []
  grouped.forEach(group => skuGroups.push(describeSkuGroup(group)))
  return { locationRows, skuGroups }
}

function computeReportBreakdown(details) {
  const { skuGroups } = collectSkuGroups(details)
  const result = {
    mismatchSkuCount: 0,
    mismatchShortageCount: 0,
    mismatchSurplusCount: 0,
    actualShortageCount: 0,
    actualSurplusCount: 0
  }
  skuGroups.forEach(group => {
    if (group.isMismatch) {
      result.mismatchSkuCount += 1
      result.mismatchShortageCount += group.shortageRowCount
      result.mismatchSurplusCount += group.surplusRowCount
    } else {
      result.actualShortageCount += group.shortageRowCount
      result.actualSurplusCount += group.surplusRowCount
    }
  })
  return result
}

function buildSmartAnalysisRows(details, view) {
  const { locationRows, skuGroups } = collectSkuGroups(details)
  const mismatchMeta = new Map()
  skuGroups.forEach(group => {
    const key = skuGroupKey(group.first)
    if (key) mismatchMeta.set(key, group)
  })
  if (view === 'location') {
    return locationRows.map(row => {
      const meta = mismatchMeta.get(skuGroupKey(row))
      if (meta?.isMismatch) {
        return {
          ...row,
          analysisType: 'LOCATION_MISMATCH',
          analysisText: '库位差异（需调货）',
          correspondence: meta.correspondence
        }
      }
      if (Number(row.difference || 0) < 0) {
        return { ...row, analysisType: 'NET_SHORTAGE', analysisText: '实际缺少' }
      }
      if (Number(row.difference || 0) > 0) {
        return { ...row, analysisType: 'NET_SURPLUS', analysisText: '实际多了' }
      }
      return { ...row, analysisText: row.analysisText || '数量一致' }
    })
  }
  const summaryRows = []
  skuGroups.forEach((meta) => {
    const first = meta.first
    const isMismatch = meta.isMismatch
    if (view === 'mismatch' && !isMismatch) {
      return
    }
    const analysisType = isMismatch ? 'LOCATION_MISMATCH' : (meta.net < 0 ? 'NET_SHORTAGE' : meta.net > 0 ? 'NET_SURPLUS' : 'MATCHED')
    const analysisText = isMismatch
      ? '库位差异（数量合计一致，疑似未调货）'
      : (meta.net < 0 ? '实际缺少' : meta.net > 0 ? '实际多了' : '数量一致')
    summaryRows.push({
      rowKey: `sku-${first.skuId || first.skuCode}`,
      skuId: first.skuId,
      skuCode: first.skuCode,
      itemName: first.itemName,
      warehouseName: meta.locationNames.join('；'),
      locationNames: meta.locationNames.join('；'),
      correspondence: meta.correspondence,
      locationRows: meta.diffRows,
      analysisType,
      analysisText,
      systemQuantity: meta.systemTotal,
      countedQuantity: meta.countedTotal,
      difference: meta.net,
      differenceDisplay: formatDifference(meta.net),
      status: isMismatch || meta.net === 0 ? 'MATCHED' : (meta.net < 0 ? 'SHORTAGE' : 'SURPLUS'),
      remark: meta.correspondence || analysisText
    })
  })
  return summaryRows
}

function buildSmartReportRow(detail) {
  const systemQuantity = Number(detail.systemQuantity ?? getActualQuantity(detail))
  const countedQuantity = Number(detail.countedQuantity ?? getCountedQuantity(detail))
  const difference = Number(detail.difference ?? (countedQuantity - systemQuantity))
  const status = detail.status || (difference < 0 ? 'SHORTAGE' : difference > 0 ? 'SURPLUS' : 'MATCHED')
  const locationRows = (detail.locationRows || []).map((item, index) => {
    const row = buildSmartReportRow(item)
    row.rowKey = `${item.skuId || 'sku'}-${item.warehouseId || index}`
    return row
  })
  return {
    rowKey: `${detail.skuId || 'sku'}-${detail.warehouseId || 'all'}-${detail.skuCode || ''}`,
    skuId: detail.skuId,
    warehouseId: detail.warehouseId,
    inventoryId: detail.inventoryId,
    skuCode: detail.skuCode || getDetailSkuCode(detail),
    itemName: detail.itemName || getDetailItemName(detail),
    warehouseName: detail.warehouseName,
    locationNames: detail.locationNames,
    correspondence: detail.correspondence,
    systemLocations: detail.systemLocations,
    countedLocations: detail.countedLocations,
    locationRows,
    analysisType: detail.analysisType,
    analysisText: detail.analysisText,
    systemQuantity,
    countedQuantity,
    difference,
    differenceDisplay: detail.differenceDisplay || getDifferenceDisplay({ difference }),
    status,
    statusText: detail.statusText || getSmartReportStatusText({ status }),
    remark: detail.memo || detail.remark
  }
}

function buildSmartReportFromOrder(order) {
  const summary = parseSmartSummary(order?.remark)
  const sourceOrderCount = parseSourceOrderCount(order?.remark)
  return {
    orderId: order?.id,
    orderNo: order?.orderNo,
    snapshotDate: parseSnapshotDate(order?.remark),
    sourceOrderCount,
    systemSkuCount: summary ? summary.shortageCount + summary.surplusCount + summary.matchedCount : 0,
    shortageCount: summary?.shortageCount || 0,
    surplusCount: summary?.surplusCount || 0,
    matchedCount: summary?.matchedCount || 0,
    locationMismatchSkuCount: computeReportBreakdown(order?.details).mismatchSkuCount,
    totalDifference: Number(order?.totalQuantity || 0),
    remark: order?.remark,
    details: []
  }
}

function parseSnapshotDate(remark) {
  const match = String(remark || '').match(/库存基准日\s*(\d{4}-\d{2}-\d{2})/)
  return match?.[1]
}

function getLocalDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function disableFutureSnapshotDate(date) {
  const today = new Date()
  today.setHours(23, 59, 59, 999)
  return date.getTime() > today.getTime()
}

function isZeroQuantityMatched(row) {
  return Number(row?.systemQuantity || 0) === 0 && Number(row?.countedQuantity || 0) === 0
}

function parseSourceOrderCount(remark) {
  const match = String(remark || '').match(/含\s*(\d+)\s*单/)
  return match ? Number(match[1]) : '-'
}

function parseSmartSummary(remark) {
  const match = String(remark || '').match(/缺\s*(\d+)\s*多\s*(\d+)\s*一致\s*(\d+)/)
  if (!match) {
    return null
  }
  return {
    shortageCount: Number(match[1] || 0),
    surplusCount: Number(match[2] || 0),
    matchedCount: Number(match[3] || 0)
  }
}

/** 鎵撳嵃鎸夐挳鎿嶄綔 */
async function handlePrint(row) {
  const printLoading = createProgressLoading(isEn.value ? 'Preparing print' : '正在准备打印')
  try {
  const res = await getCheckOrder(row.id)
  const checkOrder = res.data
  const detailRes = await listByCheckOrderId(row.id, {
    pageNum: 1,
    pageSize: 10000,
    haveProfitAndLoss: false
  })
  let table = []
  const detailRows = getResponseRows(detailRes)
  if (detailRows.length) {
    table = detailRows.map(detail => {
      return {
        itemName: getDetailItemName(detail),
        skuCode: getDetailSkuCode(detail) || '-',
        warehouseName: getDetailWarehouseName(detail) || '-',
        quantity: Number(getActualQuantity(detail)).toFixed(0),
        profitAndLoss: getDifferenceDisplay(detail),
        checkQuantity: Number(getCountedQuantity(detail)).toFixed(0)
      }
    })
  }
  const printData = {
    orderNo: checkOrder.orderNo,
    orderStatus: tr(proxy.selectDictLabel(wms_check_status.value, checkOrder.orderStatus)),
    warehouseName: useWmsStore().warehouseMap.get(checkOrder.warehouseId)?.warehouseName,
    totalQuantity: Number(checkOrder.totalQuantity).toFixed(0),
    createBy: checkOrder.createBy,
    createTime: proxy.parseTime(checkOrder.createTime, '{mm}-{dd} {hh}:{ii}'),
    updateBy: checkOrder.updateBy,
    updateTime: proxy.parseTime(checkOrder.updateTime, '{mm}-{dd} {hh}:{ii}'),
    remark: checkOrder.remark,
    table
  }
  let printTemplate = new proxy.$hiprint.PrintTemplate({template: checkPanel})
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
            width: 28% !important;
            white-space: normal !important;
            word-break: normal !important;
            overflow-wrap: break-word !important;
          }
          table td:nth-child(2),
          table th:nth-child(2) {
            width: 14% !important;
            white-space: nowrap !important;
          }
          table td:nth-child(3),
          table th:nth-child(3) {
            width: 18% !important;
            white-space: normal !important;
            word-break: break-all !important;
          }
          table td:nth-child(4),
          table th:nth-child(4),
          table td:nth-child(5),
          table th:nth-child(5),
          table td:nth-child(6),
          table th:nth-child(6) {
            width: 13% !important;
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
      `
    }
  })
  } catch (error) {
    printLoading.close()
    throw error
  }
}

function getRowKey(row) {
  return row.id
}

function handleExpandExchange(value, expandedRows) {
  if (!ifExpand(expandedRows)) {
    return
  }
  expandedRowKeys.value = expandedRows.map(it => it.id)
  loadCheckOrderDetail(value)
}

function loadCheckOrderDetail(row, options = {}) {
  const index = checkOrderList.value.findIndex(it => it.id === row.id)
  if (index === -1) return Promise.resolve()
  const skuCode = options.skuCode !== undefined
    ? (options.skuCode || undefined)
    : (activeSkuCode.value || undefined)
  const detailsKey = skuCode || '__all__'
  if (!options.force && row.details && row._detailsSkuKey === detailsKey) {
    return Promise.resolve()
  }
  detailLoading.value[index] = true
  const query = {
    pageNum: 1,
    // SKU 搜索时只拉匹配明细（性能）；普通展开拉完整明细
    pageSize: skuCode ? 100 : 10000,
    haveProfitAndLoss: false
  }
  if (skuCode) {
    query.skuCode = skuCode
  }
  return listByCheckOrderId(row.id, query).then(res => {
    const details = getResponseRows(res)
    checkOrderList.value[index].details = details
    checkOrderList.value[index]._detailsSkuKey = detailsKey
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

function isMatchedSku(row) {
  const sku = getActiveSkuCode()
  if (!sku) return false
  return String(getDetailSkuCode(row) || '').toLowerCase() === String(sku).toLowerCase()
}

function getDetailRowClassName({ row }) {
  return isMatchedSku(row) ? 'sku-highlight-row' : ''
}

function getMatchedSkuRows() {
  const page = document.querySelector('.check-order-page')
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

function getResponseRows(response) {
  if (Array.isArray(response?.rows)) return response.rows
  if (Array.isArray(response?.data?.rows)) return response.data.rows
  if (Array.isArray(response?.data)) return response.data
  return []
}

function getDetailItemName(row) {
  return row?.itemName || row?.item?.itemName || '-'
}

function getDetailSkuCode(row) {
  return row?.skuCode || row?.itemSku?.skuCode || ''
}

function getDetailWarehouseName(row) {
  if (row?.warehouseName) return row.warehouseName
  const warehouseId = row?.warehouseId
  if (!warehouseId) return ''
  const warehouse = wmsStore.warehouseMap.get(warehouseId)
  return warehouse?.locationName || warehouse?.warehouseName || ''
}

function getReportLocationText(row) {
  return row?.locationNames || getDetailWarehouseName(row) || '-'
}

function getSmartAnalysisText(row) {
  if (smartAnalysisView.value === 'mismatch' && row?.correspondence) return row.correspondence
  if (row?.analysisText) return tr(row.analysisText)
  if (row?.analysisType === 'LOCATION_MISMATCH') return tr('库位差异（需调货）')
  return '-'
}

function getCountedQuantity(row) {
  return row?.countedQuantity ?? row?.checkQuantity ?? 0
}

function getActualQuantity(row) {
  return row?.actualQuantity ?? row?.quantity ?? 0
}

function getDifferenceDisplay(row) {
  if (row?.differenceDisplay !== undefined && row?.differenceDisplay !== null) {
    return row.differenceDisplay
  }
  const difference = Number(row?.difference ?? (getCountedQuantity(row) - getActualQuantity(row)))
  return difference > 0 ? `+${difference}` : String(difference)
}

function formatQuantity(value) {
  const number = Number(value ?? 0)
  return Number.isFinite(number) ? number.toFixed(0) : '0'
}

function formatDifference(value) {
  const number = Number(value ?? 0)
  if (!Number.isFinite(number)) {
    return '0'
  }
  return number > 0 ? `+${number.toFixed(0)}` : number.toFixed(0)
}

function getSmartReportRowClass({ row }) {
  if (row.analysisType === 'LOCATION_MISMATCH') {
    return 'row-mismatch'
  }
  return ''
}

function getDiffBadgeClass(row) {
  const difference = Number(row?.difference || 0)
  if (row?.analysisType === 'LOCATION_MISMATCH' && difference === 0) return 'is-mismatch'
  if (difference < 0) return 'is-shortage'
  if (difference > 0) return 'is-surplus'
  return 'is-zero'
}

function getStatusPillClass(row) {
  if (row?.analysisType === 'LOCATION_MISMATCH') return 'is-mismatch'
  if (row?.status === 'SHORTAGE') return 'is-shortage'
  if (row?.status === 'SURPLUS') return 'is-surplus'
  return 'is-matched'
}

function initLookupOptions() {
  if (!wmsStore.warehouseList.length) {
    wmsStore.getWarehouseList()
  }
}

onMounted(() => {
  initLookupOptions()
  getList()
})
</script>
<style lang="scss">
.check-order-page .filter-form {
  display: flex;
  flex-wrap: wrap;
  column-gap: 16px;
}

.check-order-page .filter-item {
  width: calc(25% - 12px);
  margin-right: 0;
}

.check-order-page .filter-item-full {
  width: 100%;
}

.check-order-page .filter-item-actions {
  width: 100%;
}

.check-order-page .filter-radio-group {
  display: flex;
  flex-wrap: wrap;
  row-gap: 8px;
}

.check-order-page .action-btn {
  min-width: 96px;
}

.check-order-page .check-toolbar {
  align-items: center;
}

.check-order-page .check-toolbar-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
}

.check-order-page .smart-selected-count {
  color: #48658b;
  font-size: 14px;
}

.check-order-page.is-en .action-btn {
  min-width: 110px;
}

.check-order-page.is-en .el-form-item__label {
  white-space: nowrap;
}

.check-order-page.is-en .filter-item-actions .el-form-item__content {
  margin-left: 170px !important;
}

@media (max-width: 1600px) {
  .check-order-page .filter-item {
    width: calc(33.33% - 11px);
  }
}

@media (max-width: 1200px) {
  .check-order-page .filter-item {
    width: calc(50% - 8px);
  }
}

@media (max-width: 768px) {
  .check-order-page .filter-item,
  .check-order-page .filter-item-actions {
    width: 100%;
  }
}

.check-order-page .el-statistic__content {
  font-size: 14px;
  white-space: nowrap;
}

.check-order-page .el-table .vertical-top-cell {
  vertical-align: top
}

.check-order-page .el-table .sku-highlight-row > td {
  background: #fff4b8 !important;
}

.check-order-page .sku-find-floating {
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

.check-order-page .sku-find-floating .el-button {
  width: 34px;
}

@media (max-width: 768px) {
  .check-order-page .sku-find-floating {
    top: auto;
    right: 16px;
    bottom: 18px;
  }
}

.check-order-page .sku-find-count {
  width: 56px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #606266;
  font-size: 13px;
}

.check-order-page .sku-highlight-text {
  color: #8a5a00;
  font-weight: 600;
}

.check-order-page .el-table .smart-audit-row {
  color: #f5222d;
  background: #fff7f7;
}

.smart-check-dialog .el-dialog__body {
  padding: 14px 26px 8px;
}

.smart-check-dialog .el-dialog__header {
  padding: 20px 26px 6px;
  margin-right: 0;
}

.smart-check-dialog .el-dialog__title {
  font-size: 19px;
  font-weight: 700;
  color: #0f172a;
}

.smart-check-dialog .el-dialog__footer {
  padding: 10px 26px 18px;
}

.smart-check-report {
  min-height: 560px;
  color: #1f2937;
}

.report-head {
  margin-bottom: 18px;
}

.report-subtitle {
  color: #64748b;
  font-size: 13px;
}

/* 顶部汇总栏：传统后台细边框四格，去装饰与冗余公式 */
.smart-summary-panel {
  margin-bottom: 14px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #fff;
  overflow: hidden;
}

.smart-summary-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.smart-summary-cell {
  padding: 12px 16px;
  border-right: 1px solid #ebeef5;
  background: #fff;
}

.smart-summary-cell:last-child {
  border-right: none;
}

.smart-summary-cell.is-clickable {
  cursor: pointer;
  transition: background-color .15s ease;
}

.smart-summary-cell.is-clickable:hover {
  background: #f5f7fa;
}

.smart-summary-cell.is-clickable.active {
  background: #f0f7ff;
  box-shadow: inset 0 -2px 0 #409eff;
}

.smart-summary-title {
  font-size: 13px;
  font-weight: 500;
  color: #606266;
  line-height: 1.4;
}

.smart-summary-num {
  margin-top: 4px;
  font-size: 24px;
  font-weight: 600;
  line-height: 1.25;
  color: #303133;
}

.smart-summary-num.is-shortage { color: #cf1322; }
.smart-summary-num.is-surplus { color: #15803d; }
.smart-summary-num.is-mismatch { color: #b45309; }
.smart-summary-num.is-matched { color: #303133; }

.smart-summary-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}

.smart-summary-meta strong {
  font-weight: 600;
  color: #303133;
}

.smart-summary-action {
  color: #409eff;
}

.smart-summary-note {
  padding: 8px 16px;
  border-top: 1px solid #ebeef5;
  background: #fafafa;
  font-size: 12px;
  color: #606266;
  line-height: 1.5;
}

.view-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}

.view-toolbar-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.view-toolbar-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-left: auto;
}

.status-filter {
  width: 210px;
}

.view-hint {
  font-size: 12px;
  color: #909399;
}

/* 状态与差值都用胶囊，避免整行染色 */
.status-pill {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  white-space: nowrap;
}

.status-pill.is-shortage {
  color: #d92d20;
  background: #fef3f2;
}

.status-pill.is-surplus {
  color: #079455;
  background: #ecfdf3;
}

.status-pill.is-mismatch {
  color: #b45309;
  background: #fff4e5;
}

.status-pill.is-matched {
  color: #64748b;
  background: #f1f5f9;
}

.diff-badge {
  display: inline-block;
  min-width: 40px;
  padding: 1px 8px;
  border-radius: 6px;
  font-weight: 600;
  text-align: center;
}

.diff-badge.is-shortage {
  color: #d92d20;
  background: #fef3f2;
}

.diff-badge.is-surplus {
  color: #079455;
  background: #ecfdf3;
}

.diff-badge.is-zero {
  color: #94a3b8;
  background: transparent;
}

.diff-badge.is-mismatch {
  color: #b45309;
  background: #fff4e5;
}

.smart-report-table .el-table__row.row-mismatch > td {
  background: #fffdf7;
}

.smart-report-table .el-table__header-wrapper th.el-table__cell {
  background: #f8fafc;
  color: #64748b;
  font-weight: 600;
}

.smart-report-table {
  border-radius: 10px;
  overflow: hidden;
}

.correspondence-text {
  white-space: normal;
  line-height: 1.55;
  color: #b45309;
  font-size: 12.5px;
}

.mismatch-location-wrap {
  padding: 10px 24px 18px 48px;
  background: #fcfdff;
}

.mismatch-location-title {
  margin-bottom: 8px;
  color: #64748b;
  font-size: 12px;
  font-weight: 600;
}

.smart-dialog-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

@media (max-width: 1200px) {
  .smart-summary-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .smart-summary-cell {
    border-bottom: 1px solid #ebeef5;
  }

  .smart-summary-cell:nth-child(2n) {
    border-right: none;
  }

  .smart-summary-cell:nth-last-child(-n + 2) {
    border-bottom: none;
  }
}

@media (max-width: 900px) {
  .smart-summary-strip {
    grid-template-columns: 1fr;
  }

  .smart-summary-cell {
    border-right: none;
    border-bottom: 1px solid #ebeef5;
  }

  .smart-summary-cell:last-child {
    border-bottom: none;
  }
}
</style>
