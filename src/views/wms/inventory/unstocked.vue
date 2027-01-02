<template>
  <div class="app-container inventory-unstocked-page" :class="{ 'is-en': isEn }">
    <el-card>
      <el-form
        :model="queryParams"
        ref="queryRef"
        :label-width="formLabelWidth"
        class="unstocked-query-form mt12"
        @submit.prevent="handleQuery"
      >
        <el-row :gutter="16">
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item prop="itemName">
              <template #label>
                <span class="label-with-tip">
                  {{ tr('商品名称') }}
                  <el-tooltip :content="tr('商品名称模糊匹配')" placement="top">
                    <el-icon class="label-tip-icon"><QuestionFilled /></el-icon>
                  </el-tooltip>
                </span>
              </template>
              <el-input v-model="queryParams.itemName" clearable :placeholder="tr('请输入商品名称')" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item prop="skuCode">
              <template #label>
                <span class="label-with-tip">
                  {{ tr('SKU编号') }}
                  <el-tooltip :content="tr('SKU编号精确匹配')" placement="top">
                    <el-icon class="label-tip-icon"><QuestionFilled /></el-icon>
                  </el-tooltip>
                </span>
              </template>
              <el-input v-model="queryParams.skuCode" clearable :placeholder="tr('SKU编码精确匹配')" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item :label="tr('商品分类')" prop="itemCategory">
              <el-tree-select
                v-model="queryParams.itemCategory"
                :data="itemCategoryTreeSelectList"
                :props="{ value: 'id', label: 'label', children: 'children' }"
                value-key="id"
                :placeholder="tr('可多选')"
                multiple
                collapse-tags
                :max-collapse-tags="1"
                show-checkbox
                check-strictly
                check-on-click-node
                clearable
                filterable
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item :label="tr('商品品牌')" prop="itemBrand">
              <el-select
                v-model="selectedBrandGroups"
                multiple
                clearable
                filterable
                :placeholder="tr('可多选')"
                style="width: 100%"
              >
                <el-option
                  v-for="item in brandGroups"
                  :key="String(item.id)"
                  :label="item.brandName"
                  :value="String(item.id)"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item :label="tr('成色')" prop="itemCondition">
              <el-select
                v-model="queryParams.itemCondition"
                multiple
                clearable
                collapse-tags
                :max-collapse-tags="1"
                style="width: 100%"
                :placeholder="tr('可多选')"
              >
                <el-option v-for="opt in ITEM_CONDITION_OPTIONS" :key="opt" :label="opt" :value="opt" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item prop="itemYear">
              <template #label>
                <span class="label-with-tip">
                  {{ tr('年份') }}
                  <el-tooltip :content="tr('年份精准匹配')" placement="top">
                    <el-icon class="label-tip-icon"><QuestionFilled /></el-icon>
                  </el-tooltip>
                </span>
              </template>
              <el-input-number
                v-model="queryParams.itemYear"
                :min="0"
                :max="9999"
                :controls="false"
                style="width: 100%"
                :placeholder="tr('年份')"
                @keyup.enter="handleQuery"
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item prop="skuCreateBy">
              <template #label>
                <span class="label-with-tip">
                  {{ tr('创建人') }}
                  <el-tooltip :content="tr('从下拉列表选择创建人')" placement="top">
                    <el-icon class="label-tip-icon"><QuestionFilled /></el-icon>
                  </el-tooltip>
                </span>
              </template>
              <el-select
                v-model="queryParams.skuCreateBy"
                clearable
                filterable
                style="width: 100%"
                :placeholder="tr('请选择')"
              >
                <el-option v-for="name in creatorOptions" :key="name" :label="name" :value="name" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item :label="tr('鉴定机构')" prop="authAgency">
              <el-select
                v-model="queryParams.authAgency"
                multiple
                clearable
                filterable
                style="width: 100%"
                :placeholder="tr('可多选')"
              >
                <el-option v-for="opt in AUTH_AGENCY_OPTIONS" :key="opt" :label="opt" :value="opt" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="canViewCostPrice || canViewSellingPrice" :gutter="16">
          <el-col v-if="canViewCostPrice" :xs="24" :md="canViewSellingPrice ? 12 : 24">
            <el-form-item :label="tr('成本价')">
              <div class="query-price-range">
                <el-form-item prop="costPriceMin" class="query-price-range-item">
                  <el-input-number
                    v-model="queryParams.costPriceMin"
                    :min="0"
                    :precision="2"
                    :controls="false"
                    :placeholder="tr('最低')"
                    style="width: 100%"
                    @keyup.enter="handleQuery"
                  />
                </el-form-item>
                <span class="query-price-range-separator">{{ tr('至') }}</span>
                <el-form-item prop="costPriceMax" class="query-price-range-item">
                  <el-input-number
                    v-model="queryParams.costPriceMax"
                    :min="0"
                    :precision="2"
                    :controls="false"
                    :placeholder="tr('最高')"
                    style="width: 100%"
                    @keyup.enter="handleQuery"
                  />
                </el-form-item>
              </div>
            </el-form-item>
          </el-col>
          <el-col v-if="canViewSellingPrice" :xs="24" :md="canViewCostPrice ? 12 : 24">
            <el-form-item :label="tr('销售价')">
              <div class="query-price-range">
                <el-form-item prop="sellingPriceMin" class="query-price-range-item">
                  <el-input-number
                    v-model="queryParams.sellingPriceMin"
                    :min="0"
                    :precision="2"
                    :controls="false"
                    :placeholder="tr('最低')"
                    style="width: 100%"
                    @keyup.enter="handleQuery"
                  />
                </el-form-item>
                <span class="query-price-range-separator">{{ tr('至') }}</span>
                <el-form-item prop="sellingPriceMax" class="query-price-range-item">
                  <el-input-number
                    v-model="queryParams.sellingPriceMax"
                    :min="0"
                    :precision="2"
                    :controls="false"
                    :placeholder="tr('最高')"
                    style="width: 100%"
                    @keyup.enter="handleQuery"
                  />
                </el-form-item>
              </div>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col v-if="!isSupplierUser" :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item :label="tr('供应商')" prop="supplierId">
              <el-select
                v-model="queryParams.supplierId"
                multiple
                clearable
                filterable
                collapse-tags
                :max-collapse-tags="1"
                :placeholder="tr('可多选')"
                style="width: 100%"
              >
                <el-option :label="tr('Luxeaf 自有')" :value="-1" />
                <el-option
                  v-for="supplier in supplierOptions"
                  :key="String(supplier.id)"
                  :label="supplier.supplierName"
                  :value="supplier.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item :label="tr('已护理')" prop="cared">
              <el-switch
                v-model="queryParams.cared"
                active-text="Yes"
                inactive-text="No"
                :active-value="true"
                :inactive-value="false"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="24">
            <el-form-item label=" ">
              <el-button type="primary" icon="Search" class="action-btn" native-type="submit">{{ tr('搜索') }}</el-button>
              <el-button icon="Refresh" class="action-btn" native-type="button" @click="resetQuery">{{ tr('重置') }}</el-button>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <el-card class="mt20">
      <el-row :gutter="10" class="mb8" type="flex" justify="space-between" align="middle">
        <el-col :xs="24" :sm="8" :md="10" :lg="12">
          <span class="page-title">{{ tr('未入库商品') }}</span>
          <span class="sku-count-label">{{ tr('共计 {count} 条 SKU').replace('{count}', unstockedSkuCountDisplay) }}</span>
        </el-col>
        <el-col :xs="24" :sm="16" :md="14" :lg="12" class="stats-col">
          <div class="stats-toolbar">
            <div class="stats-summary">
              <span class="stats-label">{{ tr('未入库总金额') }}：</span>
              <span class="stats-value">
                {{ totalAmountDisplay }}
              </span>
              <span class="stats-separator">|</span>
              <span class="stats-label">{{ tr('未入库总件数') }}：</span>
              <span class="stats-value">
                {{ totalCountDisplay }}{{ tr('件') }}
              </span>
            </div>
            <el-button
              :type="batchMode ? 'warning' : 'default'"
              icon="Operation"
              @click="toggleBatchMode"
            >
              {{ batchMode ? tr('取消批量操作') : tr('批量操作') }}
            </el-button>
            <el-button
              type="primary"
              :loading="exportLoading"
              :disabled="loading"
              @click="handleExportExcel"
            >
              {{ tr('导出Excel') }}
            </el-button>
          </div>
        </el-col>
      </el-row>

      <div v-if="batchMode" class="batch-action-bar">
        <div class="batch-action-left">
          <el-icon class="batch-action-icon"><Select /></el-icon>
          <span class="batch-action-info">
            {{
              isAllFilteredSelected
                ? tr('已选择全部 {count} 个未入库商品').replace('{count}', selectedRows.length)
                : tr('已选择 {count} 个未入库商品').replace('{count}', selectedRows.length)
            }}
          </span>
          <el-button
            v-if="!isAllFilteredSelected && total > 0"
            type="primary"
            icon="CircleCheck"
            class="batch-select-action-btn"
            :loading="selectAllLoading"
            @click="handleSelectAllFiltered"
          >
            {{ tr('全部勾选') }}
          </el-button>
          <el-button
            v-if="selectedRows.length > 0"
            type="warning"
            plain
            icon="Close"
            class="batch-select-action-btn"
            :disabled="selectAllLoading"
            @click="clearUnstockedSelection"
          >
            {{ tr('取消全选') }}
          </el-button>
        </div>
        <div class="batch-action-right">
          <el-button
            type="primary"
            icon="Printer"
            :loading="batchExportPdfLoading"
            :disabled="selectedRows.length === 0"
            @click="handleBatchExportPdf"
          >
            {{ tr('批量导出为PDF') }}
          </el-button>
        </div>
      </div>

      <el-table
        ref="tableRef"
        v-loading="loading"
        :data="list"
        border
        class="mt20 unstocked-table"
        :empty-text="tr('暂无未入库商品')"
        cell-class-name="vertical-top-cell"
        :row-key="rowKey"
        @sort-change="handleSortChange"
        @selection-change="handleUnstockedSelectionChange"
      >
        <el-table-column v-if="batchMode" type="selection" width="50" align="center" fixed="left" reserve-selection />
        <el-table-column :label="tr('商品名称')" prop="itemName" min-width="160" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.itemName) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('image')" :label="tr('商品图片')" width="110" align="center">
          <template #default="{ row }">
            <el-image
              v-if="row.thumbUrl"
              :src="row.thumbUrl"
              fit="cover"
              class="item-main-image"
              :preview-src-list="[row.thumbUrl]"
              preview-teleported
            >
              <template #error>
                <div class="image-empty">{{ tr('暂无图片') }}</div>
              </template>
            </el-image>
            <div v-else class="image-empty">{{ tr('暂无图片') }}</div>
          </template>
        </el-table-column>
        <el-table-column :label="tr('SKU编号')" prop="skuCode" min-width="140" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.skuCode) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('category')" :label="tr('分类')" prop="categoryName" min-width="120" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.categoryName) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('brand')" :label="tr('品牌')" min-width="100" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.brandName) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('condition')" :label="tr('成色')" prop="itemCondition" width="88" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.itemCondition" type="info" size="small">{{ row.itemCondition }}</el-tag>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column v-if="showField('year')" :label="tr('年份')" prop="year" width="80" align="center" sortable="custom">
          <template #default="{ row }">{{ cellNumberOrDash(row.year, 0) }}</template>
        </el-table-column>
        <el-table-column
          v-if="canViewCostPrice && showField('cost')"
          :label="tr('成本价')"
          prop="costPrice"
          width="110"
          align="center"
          sortable="custom"
        >
          <template #default="{ row }">
            <span v-if="row.costPrice != null && row.costPrice !== ''">{{ formatMoney(row.costPrice) }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column
          v-if="canViewSellingPrice && showField('selling')"
          :label="tr('销售价')"
          prop="sellingPrice"
          width="110"
          align="center"
          sortable="custom"
        >
          <template #default="{ row }">
            <span v-if="row.sellingPrice != null && row.sellingPrice !== ''">{{ formatMoney(row.sellingPrice) }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column v-if="showField('model')" :label="tr('包型')" prop="modelName" min-width="120" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.modelName) }}</template>
        </el-table-column>
        <template v-if="showField('dimensions')">
          <el-table-column v-for="field in ITEM_DIMENSION_FIELDS" :key="field.key" :prop="field.key"
                           :label="itemDimensionLabel(field, isEn)" min-width="115" align="center" show-overflow-tooltip>
            <template #default="{ row }">{{ formatItemDimensionValue(field.key, row[field.key], isEn) }}</template>
          </el-table-column>
        </template>
        <el-table-column v-if="showField('material')" :label="tr('材质')" prop="material" min-width="100" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.material) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('defect')" :label="tr('缺陷')" prop="defect" min-width="100" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.defect) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('accessories')" :label="tr('配件')" prop="accessories" min-width="100" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.accessories) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('cared')" :label="tr('护理')" prop="cared" width="88" align="center">
          <template #default="{ row }">{{ formatCared(row.cared) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('authAgency')" :label="tr('鉴定机构')" prop="authAgency" min-width="120" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.authAgency) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('purchaser')" :label="tr('采购人')" prop="consignInfo" min-width="120" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.consignInfo) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('supplier')" :label="tr('供应商')" prop="supplierName" min-width="140" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ formatSupplierName(row) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('quantity')" :label="tr('默认数量')" prop="defaultQty" width="100" align="center">
          <template #default="{ row }">{{ cellNumberOrDash(row.defaultQty, 0) }}</template>
        </el-table-column>
        <el-table-column v-if="showField('remark')" :label="tr('备注')" prop="remark" min-width="120" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.remark) }}</template>
        </el-table-column>
        <el-table-column :label="tr('创建人')" prop="createBy" width="100" align="center" show-overflow-tooltip>
          <template #default="{ row }">{{ cellText(row.createBy) }}</template>
        </el-table-column>
        <el-table-column :label="tr('创建时间')" prop="createTime" width="168" align="center" sortable="custom">
          <template #default="{ row }">
            <span v-if="row.createTime">{{ formatTime(row.createTime) }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column :label="tr('状态')" width="108" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.neverInbound" type="warning" size="small">{{ tr('未入库') }}</el-tag>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column :label="tr('操作')" width="200" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="goReceipt">{{ tr('去入库') }}</el-button>
            <el-button link type="primary" @click="goItem(row)">{{ tr('商品管理') }}</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-row>
        <pagination
          v-show="total > 0"
          :total="total"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          @pagination="getList"
        />
      </el-row>
    </el-card>
    <ItemExportOptionsDialog
      v-model="itemExportDialogVisible"
      :catalog-columns="itemExportCatalogColumns"
      :extra-columns="itemExportExtraColumns"
      :default-file-name="itemExportDefaultFileName"
      :loading="exportLoading"
      :is-en="isEn"
      :tr="tr"
      @confirm="confirmItemExport"
      @abort="abortItemExport"
    />
  </div>
</template>

<script setup name="UnstockedSkus">
import { QuestionFilled } from '@element-plus/icons-vue'
import { exportUnstockedSkus, getUnstockedSkusTotalAmount, getUnstockedSkusTotalCount, listUnstockedSkuCreators, listUnstockedSkus } from '@/api/wms/inventory'
import { getCurrentSupplier, listSupplierNoPage } from '@/api/wms/supplier'
import { computed, getCurrentInstance, nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useWmsStore } from '@/store/modules/wms'
import useSettingsStore from '@/store/modules/settings'
import { ITEM_DIMENSION_FIELDS, formatItemDimensionValue, itemDimensionLabel } from '@/utils/itemDetailFields'
import { translateByMap } from '@/locales/runtime-map'
import { blobValidate } from '@/utils/ruoyi'
import { downloadXlsx, getExportLanguageHeaders, getExportLanguagePayload, prepareLanguageXlsx } from '@/utils/xlsxTranslate'
import ItemExportOptionsDialog from '@/views/wms/components/ItemExportOptionsDialog.vue'
import {
  ITEM_CATALOG_EXPORT_COLUMNS,
  UNSTOCKED_EXTRA_EXPORT_COLUMNS,
  exportFieldVisible,
  visibleItemExportColumns,
  isItemExportAborted
} from '@/utils/itemExportColumns'
import { escapeHtml, formatMoney as catalogFormatMoney, openCatalogPdfExport } from '@/utils/catalogPdfExport'
import { useInventoryView } from '@/utils/inventoryView'
import { parseBrandIdList } from '@/utils/itemBrand'

const SELECT_ALL_PAGE_SIZE = 100

const ITEM_CONDITION_OPTIONS = ['S', 'A', 'B', 'C', 'D']
const AUTH_AGENCY_OPTIONS = ['Entrupy', 'Real Authentication', 'Legitmark', 'CheckCheck', 'N/A']
const creatorOptions = ref([])

const { proxy } = getCurrentInstance()
const router = useRouter()
const wmsStore = useWmsStore()
const settingsStore = useSettingsStore()
const tr = (text) => translateByMap(text, settingsStore.language || 'zh-cn')
const isEn = computed(() => (settingsStore.language || 'zh-cn') === 'en')
const formLabelWidth = computed(() => (isEn.value ? '128px' : '96px'))

const canViewCostPrice = computed(() => proxy?.$auth?.hasPermi('wms:itemCostPrice:view'))
const canViewSellingPrice = computed(() => proxy?.$auth?.hasPermi('wms:itemSellingPrice:view'))
const inventoryView = useInventoryView()
const showField = (key) => inventoryView.shows(key)

const itemCategoryTreeSelectList = computed(() => wmsStore.itemCategoryTreeList)

const list = ref([])
const loading = ref(true)
const exportLoading = ref(false)
const batchExportPdfLoading = ref(false)
const selectAllLoading = ref(false)
const batchMode = ref(false)
const selectedRows = ref([])
const selectedRowMap = ref(new Map())
let suppressUnstockedSelectionChange = false
const total = ref(0)
const unstockedSkuCount = ref(null)
const unstockedSkuCountDisplay = computed(() => unstockedSkuCount.value === null
  ? '--'
  : unstockedSkuCount.value.toLocaleString('en-US'))
const totalAmount = ref(null)
const totalCount = ref(0)
const tableRef = ref(null)

const isAllFilteredSelected = computed(() => total.value > 0 && selectedRows.value.length >= total.value)

const queryParams = ref({
  pageNum: 1,
  pageSize: 10,
  itemName: undefined,
  skuCode: undefined,
  itemCategory: [],
  itemBrand: [],
  itemCondition: [],
  itemYear: undefined,
  costPriceMin: undefined,
  costPriceMax: undefined,
  sellingPriceMin: undefined,
  sellingPriceMax: undefined,
  skuCreateBy: undefined,
  authAgency: [],
  supplierId: [],
  cared: undefined,
  orderByColumn: undefined,
  isAsc: undefined
})

// 与库存统计、商品管理一致：同名品牌只显示一个筛选项，查询仍带上各分类下的全部品牌 ID。
const brandGroups = computed(() => {
  const groups = new Map()
  for (const brand of wmsStore.itemBrandList || []) {
    if (brand?.id == null || brand.id === '') continue
    const id = String(brand.id)
    const brandName = String(brand.brandName || '').trim()
    const key = brandName ? `name:${brandName}` : `id:${id}`
    if (!groups.has(key)) {
      groups.set(key, { id, brandName: brandName || id, brandIds: [] })
    }
    const group = groups.get(key)
    if (!group.brandIds.includes(id)) group.brandIds.push(id)
  }
  return [...groups.values()]
})

const selectedBrandGroups = computed({
  get() {
    const selectedIds = new Set(parseBrandIdList(queryParams.value.itemBrand))
    return brandGroups.value
      .filter(group => group.brandIds.some(id => selectedIds.has(id)))
      .map(group => group.id)
  },
  set(values) {
    const selectedGroups = new Set(values)
    queryParams.value.itemBrand = brandGroups.value
      .filter(group => selectedGroups.has(group.id))
      .flatMap(group => group.brandIds)
  }
})

function rowKey(row) {
  return row?.skuCode ? String(row.skuCode) : `${row?.itemName || ''}\0${row?.createTime || ''}`
}

function getUnstockedSelectionKey(row) {
  return row?.skuCode ? String(row.skuCode) : ''
}

function syncSelectedRows() {
  selectedRows.value = Array.from(selectedRowMap.value.values())
}

async function restoreUnstockedSelection() {
  await nextTick()
  tableRef.value?.clearSelection()
  if (batchMode.value) {
    list.value.forEach(row => {
      const key = getUnstockedSelectionKey(row)
      if (key && selectedRowMap.value.has(key)) {
        tableRef.value?.toggleRowSelection(row, true)
      }
    })
  }
  await nextTick()
  suppressUnstockedSelectionChange = false
}

function clearUnstockedSelection() {
  selectedRowMap.value.clear()
  selectedRows.value = []
  tableRef.value?.clearSelection()
}

function clearUnstockedSelectionWhenNotBatching() {
  if (!batchMode.value) {
    clearUnstockedSelection()
  }
}

function handleUnstockedSelectionChange(selection) {
  if (suppressUnstockedSelectionChange) return
  const selectedKeySet = new Set(selection.map(getUnstockedSelectionKey))
  list.value.forEach(row => {
    const key = getUnstockedSelectionKey(row)
    if (!key) return
    if (selectedKeySet.has(key)) {
      selectedRowMap.value.set(key, row)
    } else {
      selectedRowMap.value.delete(key)
    }
  })
  syncSelectedRows()
}

async function fetchAllUnstockedRows() {
  const baseQuery = buildRequestQuery()
  delete baseQuery.pageNum
  delete baseQuery.pageSize
  const allRows = []
  let pageNum = 1
  let totalCount = 0
  while (true) {
    const response = await listUnstockedSkus({ ...baseQuery, pageNum, pageSize: SELECT_ALL_PAGE_SIZE })
    const rows = response.rows || []
    allRows.push(...rows)
    totalCount = response.total ?? allRows.length
    if (rows.length === 0 || allRows.length >= totalCount) break
    pageNum += 1
  }
  return allRows
}

async function handleSelectAllFiltered() {
  if (total.value === 0 || isAllFilteredSelected.value) return
  try {
    selectAllLoading.value = true
    suppressUnstockedSelectionChange = true
    const allRows = await fetchAllUnstockedRows()
    selectedRowMap.value.clear()
    allRows.forEach(row => {
      const key = getUnstockedSelectionKey(row)
      if (key) selectedRowMap.value.set(key, row)
    })
    syncSelectedRows()
    await restoreUnstockedSelection()
    if (selectedRows.value.length === 0) {
      proxy.$modal.msgWarning(tr('没有可选择的未入库商品'))
    }
  } catch (e) {
    proxy.$modal.msgError(e?.message || tr('全选失败'))
  } finally {
    selectAllLoading.value = false
  }
}

function toggleBatchMode() {
  batchMode.value = !batchMode.value
  if (!batchMode.value) {
    clearUnstockedSelection()
  } else {
    suppressUnstockedSelectionChange = true
    restoreUnstockedSelection()
  }
}

function formatPdfCared(value) {
  if (value === true) return tr('已护理')
  if (value === false) return tr('未护理')
  return '--'
}

function formatPdfProfit(row) {
  const cost = Number(row.costPrice)
  const selling = Number(row.sellingPrice)
  if (!Number.isFinite(cost) || !Number.isFinite(selling)) return '--'
  return catalogFormatMoney(selling - cost)
}

function buildUnstockedPdfColumns() {
  const canViewCost = canViewCostPrice.value
  const canViewSelling = canViewSellingPrice.value
  const columns = [
    {
      key: 'image',
      label: tr('商品图片'),
      className: 'image-cell',
      render: row => {
        const imgUrl = row.thumbUrl || ''
        return imgUrl
          ? `<img src="${escapeHtml(imgUrl)}" alt="" />`
          : escapeHtml(tr('暂无图片'))
      }
    },
    { key: 'itemName', label: tr('商品名称'), render: row => escapeHtml(row.itemName || '--') },
    { key: 'skuCode', label: tr('SKU编号'), render: row => escapeHtml(row.skuCode || '--') },
    { key: 'category', label: tr('分类'), render: row => escapeHtml(row.categoryName || '--') },
    { key: 'brand', label: tr('品牌'), render: row => escapeHtml(row.brandName || '--') },
    { key: 'condition', label: tr('成色'), render: row => escapeHtml(row.itemCondition || '--') },
    { key: 'year', label: tr('年份'), className: 'number-cell', render: row => row.year != null ? escapeHtml(row.year) : '--' },
    { key: 'modelName', label: tr('包型'), render: row => escapeHtml(row.modelName || '--') },
    ...ITEM_DIMENSION_FIELDS.map(field => ({ key: field.key, label: itemDimensionLabel(field, isEn.value), render: row => escapeHtml(formatItemDimensionValue(field.key, row[field.key], isEn.value)) })),
    { key: 'material', label: tr('材质'), render: row => escapeHtml(row.material || '--') },
    { key: 'defect', label: tr('缺陷'), render: row => escapeHtml(row.defect || '--') },
    { key: 'accessories', label: tr('配件'), render: row => escapeHtml(row.accessories || '--') },
    { key: 'cared', label: tr('护理'), render: row => escapeHtml(formatPdfCared(row.cared)) },
    { key: 'authAgency', label: tr('鉴定机构'), render: row => escapeHtml(row.authAgency || '--') },
    { key: 'consignInfo', label: tr('采购人'), render: row => escapeHtml(row.consignInfo || '--') },
    ...(showField('supplier') ? [{ key: 'supplierName', label: tr('供应商'), render: row => escapeHtml(formatSupplierName(row)) }] : []),
    { key: 'defaultQty', label: tr('默认数量'), className: 'number-cell', render: row => row.defaultQty != null ? escapeHtml(row.defaultQty) : '--' },
    { key: 'remark', label: tr('备注'), render: row => escapeHtml(row.remark || '--') },
    { key: 'createBy', label: tr('创建人'), render: row => escapeHtml(row.createBy || '--') },
    { key: 'createTime', label: tr('创建时间'), render: row => escapeHtml(row.createTime ? formatTime(row.createTime) : '--') }
  ]
  if (canViewCost) {
    columns.push({
      key: 'costPrice',
      label: tr('成本价'),
      className: 'number-cell',
      render: row => {
        const rawCost = Number(row.costPrice)
        const rawValue = row.costPrice !== null && row.costPrice !== undefined && Number.isFinite(rawCost)
          ? String(rawCost)
          : ''
        return `<span data-cost-value="${escapeHtml(rawValue)}">${escapeHtml(catalogFormatMoney(row.costPrice))}</span>`
      }
    })
  }
  if (canViewSelling) {
    columns.push({
      key: 'sellingPrice',
      label: tr('销售价'),
      className: 'number-cell',
      render: row => escapeHtml(catalogFormatMoney(row.sellingPrice))
    })
  }
  if (canViewCost && canViewSelling) {
    columns.push({
      key: 'profit',
      label: tr('利润'),
      className: 'number-cell',
      render: row => escapeHtml(formatPdfProfit(row))
    })
  }
  return columns
}

function handleBatchExportPdf() {
  if (!batchMode.value) return
  if (selectedRows.value.length === 0) {
    proxy.$modal.msgWarning(tr('请至少选择一条未入库商品'))
    return
  }
  try {
    batchExportPdfLoading.value = true
    const opened = openCatalogPdfExport({
      title: tr('未入库商品报表'),
      rows: selectedRows.value,
      columns: buildUnstockedPdfColumns(),
      canViewCost: canViewCostPrice.value,
      isEn: isEn.value
    })
    if (!opened) {
      proxy.$modal.msgError(tr('批量导出失败'))
      return
    }
    proxy.$modal.msgSuccess(tr('批量导出成功'))
  } catch (e) {
    proxy.$modal.msgError(e?.message || tr('批量导出失败'))
  } finally {
    batchExportPdfLoading.value = false
  }
}

function cellText(v) {
  if (v === null || v === undefined || (typeof v === 'string' && v.trim() === '')) return '--'
  return v
}

function cellNumberOrDash(v, precision = 0) {
  if (v === null || v === undefined || (typeof v === 'string' && v.trim() === '')) return '--'
  const n = Number(v)
  if (!Number.isFinite(n)) return '--'
  return precision > 0 ? n.toFixed(precision) : String(n)
}

function formatMoney(v) {
  const n = Number(v)
  if (!Number.isFinite(n)) return '--'
  return n.toFixed(2)
}

function formatCurrency(v) {
  const n = Number(v)
  if (!Number.isFinite(n)) return '--'
  return '$ ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatCared(v) {
  if (v === true) return tr('已护理')
  if (v === false) return tr('未护理')
  return '--'
}

function formatTime(t) {
  return proxy.parseTime(t)
}

function numParam(v) {
  if (v === null || v === undefined || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

function buildRequestQuery() {
  const p = queryParams.value
  const q = {
    pageNum: p.pageNum,
    pageSize: p.pageSize
  }
  if (p.orderByColumn) q.orderByColumn = p.orderByColumn
  if (p.isAsc === 'ascending') q.isAsc = 'asc'
  else if (p.isAsc === 'descending') q.isAsc = 'desc'
  else if (p.isAsc) q.isAsc = p.isAsc

  if (p.itemName != null && String(p.itemName).trim() !== '') q.itemName = String(p.itemName).trim()
  if (p.skuCode != null && String(p.skuCode).trim() !== '') q.skuCode = String(p.skuCode).trim()
  if (Array.isArray(p.itemCategory) && p.itemCategory.length) q.itemCategory = p.itemCategory
  if (Array.isArray(p.itemBrand) && p.itemBrand.length) q.itemBrand = p.itemBrand
  if (Array.isArray(p.itemCondition) && p.itemCondition.length) q.itemCondition = p.itemCondition

  const y = numParam(p.itemYear)
  if (y !== undefined) q.itemYear = y

  if (canViewCostPrice.value) {
    const cmin = numParam(p.costPriceMin)
    const cmax = numParam(p.costPriceMax)
    if (cmin !== undefined) q.costPriceMin = cmin
    if (cmax !== undefined) q.costPriceMax = cmax
  }
  if (canViewSellingPrice.value) {
    const smin = numParam(p.sellingPriceMin)
    const smax = numParam(p.sellingPriceMax)
    if (smin !== undefined) q.sellingPriceMin = smin
    if (smax !== undefined) q.sellingPriceMax = smax
  }

  if (p.skuCreateBy != null && String(p.skuCreateBy).trim() !== '') {
    q.skuCreateBy = String(p.skuCreateBy).trim()
  }
  if (Array.isArray(p.authAgency) && p.authAgency.length) q.authAgency = p.authAgency
  if (Array.isArray(p.supplierId) && p.supplierId.length) q.supplierId = p.supplierId
  if (typeof p.cared === 'boolean') q.cared = p.cared

  return q
}

function buildAmountRequestQuery() {
  const q = buildRequestQuery()
  delete q.pageNum
  delete q.pageSize
  return q
}

const itemExportDialogVisible = ref(false)
const itemExportCatalogColumns = computed(() =>
  visibleItemExportColumns(
    ITEM_CATALOG_EXPORT_COLUMNS,
    canViewCostPrice.value,
    canViewSellingPrice.value,
    exportFieldVisible(showField, isSupplierUser.value)
  )
)
const itemExportExtraColumns = computed(() =>
  visibleItemExportColumns(
    UNSTOCKED_EXTRA_EXPORT_COLUMNS,
    canViewCostPrice.value,
    canViewSellingPrice.value,
    exportFieldVisible(showField, isSupplierUser.value)
  )
)
const itemExportDefaultFileName = computed(() =>
  isEn.value ? 'LuxeAFWMS-Unstocked SKUs.xlsx' : 'LuxeAFWMS-未入库商品.xlsx'
)

function handleExportExcel() {
  itemExportDialogVisible.value = true
}

let itemExportAbortController = null

function abortItemExport() {
  itemExportAbortController?.abort()
}

async function confirmItemExport({ exportColumns, includeImages, fileName }) {
  itemExportAbortController?.abort()
  itemExportAbortController = new AbortController()
  const { signal } = itemExportAbortController
  try {
    exportLoading.value = true
    const exportLanguage = getExportLanguagePayload(isEn.value)
    const blobData = await exportUnstockedSkus(
      {
        ...buildAmountRequestQuery(),
        ...exportLanguage,
        exportColumns,
        includeImages: includeImages && showField('image')
      },
      {
        timeout: 0,
        signal,
        silentError: true,
        headers: getExportLanguageHeaders(isEn.value)
      }
    )
    if (signal.aborted) return
    const isBlob = blobValidate(blobData)
    if (!isBlob) {
      const resText = await blobData.text()
      const rspObj = JSON.parse(resText)
      const errMsg = rspObj?.msg || tr('导出失败')
      throw new Error(errMsg)
    }
    const excelData = await prepareLanguageXlsx(blobData, isEn.value)
    downloadXlsx(excelData, fileName || itemExportDefaultFileName.value)
    proxy.$modal.msgSuccess(tr('导出成功'))
    itemExportDialogVisible.value = false
  } catch (e) {
    if (isItemExportAborted(e) || signal.aborted) {
      proxy.$modal.msgWarning(tr('已取消导出'))
      return
    }
    proxy.$modal.msgError(e?.message || tr('导出失败'))
  } finally {
    exportLoading.value = false
  }
}

function formatSupplierName(row) {
  return row?.supplierName || tr('Luxeaf 自有')
}

const totalAmountDisplay = computed(() => {
  if (totalAmount.value === null || totalAmount.value === undefined || totalAmount.value === '') return '--'
  return formatCurrency(totalAmount.value)
})

const totalCountDisplay = computed(() => {
  const n = Number(totalCount.value)
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.trunc(n))
})

let listRequestId = 0
function getList() {
  const requestId = ++listRequestId
  unstockedSkuCount.value = null
  loading.value = true
  listUnstockedSkus(buildRequestQuery())
    .then(async (response) => {
      if (requestId !== listRequestId) return
      list.value = response.rows || []
      total.value = response.total ?? 0
      const count = Number(response.total)
      if (response.total != null && Number.isSafeInteger(count) && count >= 0) {
        unstockedSkuCount.value = count
      }
      loading.value = false
      await restoreUnstockedSelection()
    })
    .catch(() => {
      if (requestId === listRequestId) loading.value = false
    })
}

function getTotalAmount(showError = true) {
  getUnstockedSkusTotalAmount(buildAmountRequestQuery())
    .then((res) => {
      totalAmount.value = res?.data
    })
    .catch(() => {
      totalAmount.value = null
      if (showError) {
        proxy?.$modal?.msgWarning(tr('未入库总金额获取失败'))
      }
    })
}

function getTotalCount() {
  getUnstockedSkusTotalCount(buildAmountRequestQuery())
    .then((res) => {
      const n = Number(res?.data)
      totalCount.value = Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0
    })
    .catch(() => {
      totalCount.value = 0
    })
}

function handleQuery() {
  clearUnstockedSelectionWhenNotBatching()
  queryParams.value.pageNum = 1
  getList()
  getTotalAmount()
  getTotalCount()
}

function resetQuery() {
  clearUnstockedSelectionWhenNotBatching()
  queryParams.value.orderByColumn = undefined
  queryParams.value.isAsc = undefined
  proxy.resetForm('queryRef')
  tableRef.value?.clearSort?.()
  handleQuery()
}

function handleSortChange({ prop, order }) {
  clearUnstockedSelectionWhenNotBatching()
  queryParams.value.orderByColumn = prop
  queryParams.value.isAsc = order || undefined
  queryParams.value.pageNum = 1
  getList()
}

function goReceipt() {
  router.push({ name: 'ReceiptOrder' }).catch(() => {})
}

function goItem(row) {
  const q = row?.skuCode ? { skuCode: row.skuCode } : {}
  router.push({ name: 'Item', query: q }).catch(() => {})
}

const isSupplierUser = ref(false)
const supplierOptions = ref([])

async function initSupplierFilter() {
  try {
    const res = await getCurrentSupplier()
    isSupplierUser.value = !!(res.data && res.data.isSupplier)
  } catch (_) {
    isSupplierUser.value = false
  }
  if (isSupplierUser.value) return
  try {
    const res = await listSupplierNoPage({ status: 0 })
    supplierOptions.value = res.data || []
  } catch (_) {
    supplierOptions.value = []
  }
}

async function loadCreatorOptions() {
  try {
    const res = await listUnstockedSkuCreators()
    creatorOptions.value = Array.isArray(res?.data) ? res.data.filter(Boolean) : []
  } catch (_) {
    creatorOptions.value = []
  }
}

function initLookupOptions() {
  const tasks = [loadCreatorOptions()]
  if (!wmsStore.itemBrandList.length) {
    tasks.push(wmsStore.getItemBrandList())
  }
  if (!wmsStore.itemCategoryList.length) {
    tasks.push(wmsStore.getItemCategoryList())
  }
  if (!wmsStore.itemCategoryTreeList.length) {
    tasks.push(wmsStore.getItemCategoryTreeList())
  }
  tasks.push(initSupplierFilter())
  if (tasks.length) {
    Promise.allSettled(tasks)
  }
}

onMounted(async () => {
  await inventoryView.load()
  initLookupOptions()
  getList()
  getTotalAmount(false)
  getTotalCount()
})
</script>

<style scoped lang="scss">
.page-title {
  font-size: large;
}

.sku-count-label {
  margin-left: 12px;
  color: var(--el-text-color-regular, #606266);
  font-size: 14px;
  white-space: nowrap;
}

.mt12 {
  margin-top: 12px;
}

.label-with-tip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.label-tip-icon {
  font-size: 14px;
  color: var(--el-color-info);
  cursor: help;
  vertical-align: middle;
}

.unstocked-query-form :deep(.el-form-item) {
  margin-bottom: 18px;
}

.query-price-range {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.query-price-range :deep(.el-input-number) {
  width: 100%;
}

.query-price-range-item {
  flex: 1;
}

.query-price-range :deep(.query-price-range-item.el-form-item) {
  margin-bottom: 0;
}

.query-price-range :deep(.query-price-range-item .el-form-item__content) {
  display: flex;
  align-items: center;
  width: 100%;
}

.query-price-range-separator {
  display: inline-flex;
  align-items: center;
  color: var(--el-text-color-regular, #606266);
  flex-shrink: 0;
  line-height: 1;
}

.inventory-unstocked-page .action-btn {
  min-width: 96px;
}

.inventory-unstocked-page.is-en .action-btn {
  min-width: 110px;
}

.inventory-unstocked-page .el-table .vertical-top-cell {
  vertical-align: top;
}

.unstocked-table {
  width: 100%;
}

.stats-col {
  display: flex;
  justify-content: flex-end;
}

.stats-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px 16px;
  min-height: 32px;
}

.stats-summary {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  line-height: 32px;
}

.stats-label {
  color: var(--el-text-color-regular, #606266);
}

.stats-value {
  font-size: 18px;
  font-weight: 600;
  color: var(--el-color-primary);
}

.stats-separator {
  margin: 0 12px;
  color: var(--el-border-color-darker, #d4d7de);
}

@media (max-width: 768px) {
  .stats-col,
  .stats-toolbar,
  .stats-summary {
    justify-content: flex-start;
  }
}

.item-main-image {
  width: 72px;
  height: 72px;
  border-radius: 6px;
  display: inline-block;
}

.image-empty {
  width: 72px;
  height: 72px;
  border-radius: 6px;
  border: 1px dashed var(--el-border-color, #dcdfe6);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary, #909399);
  font-size: 12px;
}

.batch-action-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 10px 16px;
  margin-bottom: 12px;
  background: var(--el-color-primary-light-9, #ecf5ff);
  border: 1px solid var(--el-color-primary-light-5, #c6e2ff);
  border-radius: 6px;
}

.batch-action-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  flex-wrap: wrap;
}

.batch-action-icon {
  font-size: 18px;
  color: var(--el-color-primary, #409eff);
}

.batch-action-info {
  color: var(--el-text-color-primary, #303133);
  font-size: 14px;
  font-weight: 500;
}

.batch-select-action-btn {
  font-weight: 600;
}

.batch-action-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
