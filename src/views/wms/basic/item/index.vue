<template>
  <div class="app-container item-page" :class="{ 'is-en': isEn }">
    <ItemSearchPanel
      ref="queryFormRef"
      :query-params="queryParams"
      :supplier-options="supplierOptions"
      :is-supplier-user="isSupplierUser"
      :default-time="defaultTime"
      :can-view-selling-price="showSellingPrice"
      :field-visible="fieldVisible"
      :ITEM_CONDITION_OPTIONS="ITEM_CONDITION_OPTIONS"
      :AUTH_AGENCY_OPTIONS="AUTH_AGENCY_OPTIONS"
      :tr="tr"
      @search="handleQuery"
      @reset="resetQuery"
      @open-name-tag-drawer="openNameTagDrawer"
    />
    <el-card class="mt20">
      <div class="item-content-layout" :class="{ 'is-category-collapsed': isCategoryPanelCollapsed }">
        <ItemCategoryPanel
          v-if="fieldVisible('category')"
          v-model:collapsed="isCategoryPanelCollapsed"
          :tree-options="itemCategoryTreeOptionsList"
          :tr="tr"
          :allow-drop="collapse"
          @add-category="handleAddType(false)"
          @append="append"
          @remove="remove"
          @edit="edit"
          @query-type="handleQueryType"
          @node-drop="handleNodeDrop"
          @layout-change="layoutItemTable"
        />
        <ItemTablePanel
          v-if="inventoryView.state.loaded"
          ref="itemTableRef"
          :collapsed="isCategoryPanelCollapsed"
          :item-list="itemList"
          :query-params="queryParams"
          :total="total"
          :loading="loading"
          :can-view-cost-price="showCostPrice"
          :can-view-selling-price="showSellingPrice"
          :field-visible="fieldVisible"
          :view-restricted="inventoryView.state.restricted"
          :amount-column-label="amountColumnLabel"
          :span-method="spanMethod"
          :get-item-row-key="getItemRowKey"
          :field-label="fieldLabel"
          :get-main-image-url="getMainImageUrl"
          :format-item-size-label="formatItemSizeLabel"
          :tr="tr"
          @toggle-category="toggleCategoryPanel"
          @export="handleExport"
          @import="openImportDialog"
          @import-log="openImportLogDialog"
          @add="handleAdd"
          @delete="handleDelete"
          @update="handleUpdate"
          @pagination="getList"
        />
      </div>
    </el-card>
    <!-- 添加或修改物料对话框 -->
    <ItemFormDrawer
      ref="itemFormRef"
      :dialog="dialog"
      :sku-loading="skuLoading"
      :form="form"
      :rules="formRules"
      :item-category-tree-select-list="itemCategoryTreeSelectList"
      :form-brand-options="formBrandOptions"
      :form-brand-loading="formBrandLoading"
      :form-model-loading="formModelLoading"
      :form-material-loading="formMaterialLoading"
      :ITEM_CONDITION_OPTIONS="ITEM_CONDITION_OPTIONS"
      :AUTH_AGENCY_OPTIONS="AUTH_AGENCY_OPTIONS"
      :ACCESSORY_TAG_OPTIONS="ACCESSORY_TAG_OPTIONS"
      :DEFECT_TAG_OPTIONS="DEFECT_TAG_OPTIONS"
      :ITEM_SIZE_OPTIONS="ITEM_SIZE_OPTIONS"
      :EXTERIOR_MATERIAL_OPTIONS="EXTERIOR_MATERIAL_OPTIONS"
      :COUNTRY_OF_ORIGIN_OPTIONS="COUNTRY_OF_ORIGIN_OPTIONS"
      :format-item-size-label="formatItemSizeLabel"
      :format-exterior-material-label="formatExteriorMaterialLabel"
      :format-country-of-origin-label="formatCountryOfOriginLabel"
      :format-accessory-tag-label="formatAccessoryTagLabel"
      :format-defect-tag-label="formatDefectTagLabel"
      :format-defect-tag-tooltip="formatDefectTagTooltip"
      :format-bag-inch-hint="formatBagInchHint"
      :bag-dim-labels="bagDimLabels"
      :supplier-options="supplierOptions"
      :is-supplier-user="isSupplierUser"
      :can-view-cost-price="showCostPrice"
      :can-edit-cost-price="canEditCostPrice && !inventoryView.state.restricted"
      :can-view-selling-price="showSellingPrice"
      :can-edit-selling-price="canEditSellingPrice && !inventoryView.state.restricted"
      :has-item-model-context="hasItemModelContext"
      :selected-item-model="selectedItemModel"
      :filtered-item-model-list="filteredItemModelList"
      :has-item-material-context="hasItemMaterialContext"
      :selected-item-material="selectedItemMaterial"
      :filtered-item-material-list="filteredItemMaterialList"
      :pending-image-files="pendingImageFiles"
      :IMAGE_LIMIT="IMAGE_LIMIT"
      :uploaded-image-preview-list="uploadedImagePreviewList"
      :pending-image-preview-list="pendingImagePreviewList"
      :has-uploading-images="hasUploadingImages"
      :uploading-image-count="uploadingImageCount"
      :button-loading="buttonLoading"
      :is-en="isEn"
      :tr="tr"
      @open-name-tag-drawer="openNameTagDrawer"
      @add-category="handleAddType(true)"
      @category-change="handleFormCategoryChange"
      @cost-price-change="handleCostPriceChange"
      @material-change="handleMaterialChange"
      @append-accessory-tag="appendAccessoryTag"
      @append-defect-tag="appendDefectTag"
      @image-drag-start="onImageDragStart"
      @image-drop="onImageDrop"
      @retry-image="retryItemImage"
      @remove-image="removeItemImage"
      @remove-pending-image="removePendingImage"
      @image-exceed="handleImageExceed"
      @pending-image-change="onPendingImageChange"
      @submit="submitForm"
      @cancel="cancel"
    />
    <ItemCategoryDialog
      ref="itemCategoryFormRef"
      :dialog="categoryDialog"
      :form="categoryForm"
      :rules="typeRules"
      :tree-options="itemCategoryTreeSelectList"
      :loading="buttonLoading"
      :tr="tr"
      @submit="submitCategoryForm"
      @cancel="cancelType"
    />
    <ItemNameTagDrawer
      v-model:visible="nameTagDrawerVisible"
      v-model:draft="newNameTag"
      :tags="nameTagList"
      :tr="tr"
      @add="addNameTag"
      @remove="removeNameTag"
      @insert="insertNameTag"
    />
    <el-dialog v-model="importDialog.visible" :title="importDialog.guide ? $t('wmsGuide.importHelp') : tr('导入Excel')"
      width="min(720px, calc(100vw - 32px))" class="item-import-window" append-to-body align-center :close-on-click-modal="false">
      <ItemImportGuide v-if="importDialog.guide" :is-supplier="isSupplierUser" />
      <div v-show="!importDialog.guide" class="import-dialog">
        <div class="import-dialog__intro">
          <span>{{ $t('wmsGuide.files') }}</span>
          <el-button link type="primary" :disabled="importDialog.loading" @click="importDialog.guide = true">
            {{ $t('wmsGuide.importHelp') }}
          </el-button>
        </div>
        <div class="import-dialog__toolbar">
          <el-button type="primary" plain icon="Download" @click="handleDownloadImportTemplate">{{ tr('下载模板') }}</el-button>
          <el-button
            plain
            icon="Delete"
            :disabled="importDialog.loading || (!importDialog.excelFile && !importDialog.zipFile)"
            @click="clearImportFiles"
          >{{ tr('清空文件') }}</el-button>
        </div>
        <div class="import-upload-grid">
          <div class="import-upload-card" :class="{ 'import-upload-card--selected': !!importDialog.excelFile }">
            <div class="import-upload-card__label">{{ $t('wmsGuide.items') }}</div>
            <div class="import-upload-card__caption">{{ $t('wmsGuide.perRow') }}</div>
            <el-upload
              ref="importExcelUploadRef"
              class="import-upload-drop"
              :class="{ 'import-upload-drop--selected': !!importDialog.excelFile }"
              action="#"
              drag
              :auto-upload="false"
              :limit="1"
              accept=".xlsx"
              :disabled="importDialog.loading"
              :show-file-list="false"
              :on-change="handleImportExcelChange"
              :on-remove="handleImportExcelRemove"
              :on-exceed="handleImportExcelExceed"
            >
              <template v-if="importDialog.excelFile">
                <el-icon class="import-upload-drop__icon import-upload-drop__icon--success"><CircleCheckFilled /></el-icon>
                <div class="import-upload-drop__filename" :title="importDialog.excelFile.name">{{ importDialog.excelFile.name }}</div>
                <div class="import-upload-drop__meta">{{ formatImportFileSize(importDialog.excelFile.size) }}</div>
                <div class="import-upload-drop__hint">{{ tr('已选择，点击可更换') }}</div>
              </template>
              <template v-else>
                <el-icon class="import-upload-drop__icon"><UploadFilled /></el-icon>
                <div class="import-upload-drop__text">
                  {{ tr('将Excel拖到此处，或') }}<em>{{ tr('点击选择') }}</em>
                </div>
              </template>
              <template #tip>
                <div class="import-upload-drop__tip">{{ tr('仅支持 .xlsx 格式，文件大小不超过 100MB') }}</div>
              </template>
            </el-upload>
          </div>
          <div class="import-upload-card" :class="{ 'import-upload-card--selected': !!importDialog.zipFile }">
            <div class="import-upload-card__label">{{ $t('wmsGuide.pictures') }}</div>
            <div class="import-upload-card__caption">{{ $t('wmsGuide.perFolder') }}</div>
            <el-upload
              ref="importZipUploadRef"
              class="import-upload-drop"
              :class="{ 'import-upload-drop--selected': !!importDialog.zipFile }"
              action="#"
              drag
              :auto-upload="false"
              :limit="1"
              accept=".zip"
              :disabled="importDialog.loading"
              :show-file-list="false"
              :on-change="handleImportZipChange"
              :on-remove="handleImportZipRemove"
              :on-exceed="handleImportZipExceed"
            >
              <template v-if="importDialog.zipFile">
                <el-icon class="import-upload-drop__icon import-upload-drop__icon--success"><CircleCheckFilled /></el-icon>
                <div class="import-upload-drop__filename" :title="importDialog.zipFile.name">{{ importDialog.zipFile.name }}</div>
                <div class="import-upload-drop__meta">{{ formatImportFileSize(importDialog.zipFile.size) }}</div>
                <div class="import-upload-drop__hint">{{ tr('已选择，点击可更换') }}</div>
              </template>
              <template v-else>
                <el-icon class="import-upload-drop__icon"><UploadFilled /></el-icon>
                <div class="import-upload-drop__text">
                  {{ tr('将Zip拖到此处，或') }}<em>{{ tr('点击选择') }}</em>
                </div>
              </template>
              <template #tip>
                <div class="import-upload-drop__tip">{{ tr('仅支持 .zip 格式，文件大小不超过 10GB') }}</div>
              </template>
            </el-upload>
          </div>
        </div>
        <div v-if="importDialog.loading" class="import-upload-progress">
          <div class="import-upload-progress__label">
            <span>{{ tr('正在上传文件') }}</span>
            <span>{{ importDialog.uploadProgress }}%</span>
          </div>
          <el-progress
            :percentage="importDialog.uploadProgress"
            :stroke-width="10"
            striped
            striped-flow
          />
          <div class="import-upload-progress__tip">{{ tr('大文件上传可能需要较长时间，请勿关闭窗口') }}</div>
        </div>
      </div>
      <template #footer>
        <template v-if="importDialog.guide">
          <el-button plain @click="handleDownloadImportTemplate">{{ tr('下载模板') }}</el-button>
          <el-button type="primary" @click="importDialog.guide = false">{{ $t('wmsGuide.back') }}</el-button>
        </template>
        <template v-else>
          <el-button :disabled="importDialog.loading" @click="importDialog.visible = false">{{ tr('取消') }}</el-button>
          <el-button type="primary" :loading="importDialog.loading" @click="submitImportDialog">{{ tr('开始导入') }}</el-button>
        </template>
      </template>
    </el-dialog>
    <el-dialog v-model="importLogDialog.visible" :title="tr('上传日志')" width="980px" append-to-body class="import-log-dialog">
      <div class="import-log-dialog__body">
        <el-table :data="importTasks" border v-loading="importLogDialog.loading">
          <el-table-column :label="tr('任务ID')" prop="id" min-width="180" show-overflow-tooltip />
          <el-table-column :label="tr('状态')" prop="status" width="120" align="center">
            <template #default="{ row }">
              <el-tag :type="importStatusType(row.status)">{{ importStatusLabel(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column :label="tr('成功')" prop="successCount" width="90" align="right" />
          <el-table-column :label="tr('失败')" prop="failCount" width="90" align="right" />
          <el-table-column :label="tr('创建时间')" prop="createTime" width="180" />
          <el-table-column :label="tr('操作')" width="100" align="center" header-align="left">
            <template #default="{ row }">
              <el-button link type="primary" @click="openImportDetail(row)">{{ tr('明细') }}</el-button>
            </template>
          </el-table-column>
        </el-table>
        <div class="import-dialog-pagination" v-show="importTaskTotal > 0">
          <pagination
            :total="importTaskTotal"
            v-model:page="importLogQuery.pageNum"
            v-model:limit="importLogQuery.pageSize"
            layout="total, sizes, prev, pager, next"
            @pagination="loadImportTasks"
          />
        </div>
      </div>
      <template #footer>
        <el-button icon="Refresh" @click="loadImportTasks">{{ tr('刷新') }}</el-button>
        <el-button @click="importLogDialog.visible = false">{{ tr('关闭') }}</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="importDetailDialog.visible" :title="tr('导入明细')" width="1080px" append-to-body class="import-detail-dialog">
      <div class="import-detail-dialog__body">
        <el-table :data="importDetails" border v-loading="importDetailDialog.loading">
          <el-table-column :label="tr('Excel行号')" prop="rowNum" width="100" align="right" />
          <el-table-column :label="tr('商品名称')" prop="itemName" min-width="180" show-overflow-tooltip />
          <el-table-column label="SKU" prop="skuCode" min-width="140" show-overflow-tooltip />
          <el-table-column :label="tr('状态')" prop="status" width="100" align="center">
            <template #default="{ row }">
              <el-tag :type="Number(row.status) === 1 ? 'success' : 'danger'">{{ Number(row.status) === 1 ? tr('成功') : tr('失败') }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column :label="tr('商品ID')" prop="itemId" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">
              <span>{{ row.itemId || '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column :label="tr('失败原因')" prop="errorMsg" min-width="280" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tooltip v-if="row.errorMsg" effect="dark" placement="top" :content="formatImportError(row.errorMsg)">
                <span class="import-error-text">{{ formatImportError(row.errorMsg) }}</span>
              </el-tooltip>
              <span v-else>-</span>
            </template>
          </el-table-column>
        </el-table>
        <div class="import-dialog-pagination" v-show="importDetailTotal > 0">
          <pagination
            :total="importDetailTotal"
            v-model:page="importDetailQuery.pageNum"
            v-model:limit="importDetailQuery.pageSize"
            layout="total, sizes, prev, pager, next"
            @pagination="loadImportDetails"
          />
        </div>
      </div>
    </el-dialog>
    <div id="outSkuIdBox" style="display: none">
      <img :src="qrcode"/>
      <canvas ref="barcode"></canvas>
    </div>
    <ItemExportOptionsDialog
      v-model="itemExportDialogVisible"
      :catalog-columns="itemExportCatalogColumns"
      :default-file-name="itemExportDefaultFileName"
      :loading="itemExportLoading"
      :is-en="isEn"
      :tr="tr"
      @confirm="confirmItemExport"
      @abort="abortItemExport"
    />
  </div>
</template>

<script setup name="Item">
import ItemImportGuide from './components/ItemImportGuide.vue'
import { itemRelationPayload } from '@/utils/itemDetailFields'
import {
  getItem,
  delItem,
  addItem,
  updateItem,
  uploadItemImage,
  deleteItemImage,
  getItemImages,
  downloadItemImportTemplate,
  importItemsByExcel,
  listItemImportTasks,
  listItemImportDetails
} from '@/api/wms/item';
import { listSupplierNoPage, getCurrentSupplier } from '@/api/wms/supplier';
import { computed, getCurrentInstance, nextTick, onActivated, onBeforeUnmount, onMounted, reactive, ref, toRefs, watch } from 'vue';
import { ElForm, ElMessage } from 'element-plus';
import {getRowspanMethod} from "@/utils/getRowSpanMethod";
import {listItemSkuPage, delItemSku, exportItemSku} from "@/api/wms/itemSku";
import {useRoute} from "vue-router";
import Qrcode from 'qrcode'
import JSBarcode from 'jsbarcode'
import {useWmsStore} from '@/store/modules/wms'
import { useItemCatalogDictStore } from '@/store/modules/itemCatalogDict'
import useSettingsStore from '@/store/modules/settings'
import { translateByMap } from '@/locales/runtime-map'
import { useInventoryView } from '@/utils/inventoryView'
import { CircleCheckFilled, UploadFilled } from '@element-plus/icons-vue'
import { formatDateTimeForQuery } from '@/utils/laTime'
import { toCatalogId, withCategoryPathLabels, isCatalogLeafId } from '@/utils/wmsUtil'
import { blobValidate } from '@/utils/ruoyi'
import { downloadXlsx, getExportLanguageHeaders, getExportLanguagePayload, prepareLanguageXlsx } from '@/utils/xlsxTranslate'
import ItemExportOptionsDialog from '@/views/wms/components/ItemExportOptionsDialog.vue'
import {
  ITEM_CATALOG_EXPORT_COLUMNS,
  exportFieldVisible,
  visibleItemExportColumns,
  isItemExportAborted
} from '@/utils/itemExportColumns'
import { saveAs } from 'file-saver'
import ItemCategoryPanel from './components/ItemCategoryPanel.vue'
import ItemSearchPanel from './components/ItemSearchPanel.vue'
import ItemTablePanel from './components/ItemTablePanel.vue'
import ItemFormDrawer from './components/ItemFormDrawer.vue'
import ItemCategoryDialog from './components/ItemCategoryDialog.vue'
import ItemNameTagDrawer from './components/ItemNameTagDrawer.vue'
import { useItemNameTags } from './composables/useItemNameTags'
import { useItemCategory } from './composables/useItemCategory'
import { parseBrandIdList } from '@/utils/itemBrand'

const barcode = ref(null)
const route = useRoute()
const {proxy} = getCurrentInstance();
const settingsStore = useSettingsStore()
const tr = (text) => translateByMap(text, settingsStore.language || 'zh-cn')
const isEn = computed(() => (settingsStore.language || 'zh-cn') === 'en')
const supplierOptions = ref([]);
const isSupplierUser = ref(false);

/** 初始化供应商相关数据 */
async function initSupplierData() {
  // 获取当前用户供应商身份（后端自动识别）
  try {
    const res = await getCurrentSupplier();
    if (res.data && res.data.isSupplier) {
      isSupplierUser.value = true;
    }
  } catch (_) {
    isSupplierUser.value = false;
  }
  // 非供应商用户加载全部供应商列表（用于筛选下拉）
  if (!isSupplierUser.value) {
    try {
      const res = await listSupplierNoPage({ status: 0 });
      supplierOptions.value = res.data || [];
    } catch (_) {
      supplierOptions.value = [];
    }
  }
}
const amountColumnLabel = computed(() => isEn.value ? 'Amount($)' : '金额($)')
const fieldLabel = (text) => `${tr(text)}${isEn.value ? ': ' : '：'}`
const canViewSellingPrice = computed(() => proxy?.$auth?.hasPermi('wms:itemSellingPrice:view'));
const canEditSellingPrice = computed(() => proxy?.$auth?.hasPermi('wms:itemSellingPrice:edit'));
const inventoryView = useInventoryView()
const fieldVisible = (key) => inventoryView.shows(key)
const canViewCostPrice = computed(() => proxy?.$auth?.hasPermi('wms:itemCostPrice:view'));
const showCostPrice = canViewCostPrice
const showSellingPrice = canViewSellingPrice
const canEditCostPrice = computed(() => proxy?.$auth?.hasPermi('wms:itemCostPrice:edit'));
/** 成本价变更时，销售价 = 成本价 × 该系数（保留两位小数） */
const SELLING_PRICE_FROM_COST_MULTIPLIER = 1.8
/**
 * 用户修改成本价后同步建议销售价（不监听 v-model，避免打开编辑回填时覆盖已有销售价）
 */
function handleCostPriceChange(val) {
  if (!canEditCostPrice.value) return
  if (!canViewSellingPrice.value && !canEditSellingPrice.value) return
  if (val === null || val === undefined || val === '') {
    form.value.sellingPrice = null
    return
  }
  const n = Number(val)
  if (!Number.isFinite(n) || n < 0) {
    form.value.sellingPrice = null
    return
  }
  form.value.sellingPrice = Math.round(n * SELLING_PRICE_FROM_COST_MULTIPLIER * 100) / 100
}

function handleMaterialChange(id) {
  const material = useWmsStore().itemMaterialMap.get(id)
  form.value.material = material?.materialName || undefined
}
const itemList = ref([]);
const itemTableRef = ref(null);
const importDialog = reactive({
  guide: false,
  visible: false,
  loading: false,
  uploadProgress: 0,
  excelFile: null,
  zipFile: null
})
const MAX_IMPORT_EXCEL_SIZE_BYTES = 100 * 1024 * 1024
const MAX_IMPORT_ZIP_SIZE_BYTES = 10 * 1024 * 1024 * 1024
const importLogDialog = reactive({
  visible: false,
  loading: false
})
const importDetailDialog = reactive({
  visible: false,
  loading: false,
  taskId: null
})
const importTasks = ref([])
const importTaskTotal = ref(0)
const importDetails = ref([])
const importDetailTotal = ref(0)
const importLogQuery = reactive({
  pageNum: 1,
  pageSize: 10
})
const importDetailQuery = reactive({
  pageNum: 1,
  pageSize: 10
})
const isCategoryPanelCollapsed = ref(true);
const layoutItemTable = () => itemTableRef.value?.doLayout?.();
const toggleCategoryPanel = () => {
  isCategoryPanelCollapsed.value = !isCategoryPanelCollapsed.value;
}
watch(isCategoryPanelCollapsed, () => nextTick(layoutItemTable));
const itemCategoryTreeSelectList = computed(() => withCategoryPathLabels(useWmsStore().itemCategoryTreeList || []));
const itemCategoryTreeOptionsList = computed(() => {
  let data = [...itemCategoryTreeSelectList.value];
  data.unshift({
    id: -1,
    label: '全部',
    children: []
  });
  return data;
});
const buttonLoading = ref(false);
const loading = ref(true);
const showSearch = ref(true);
const total = ref(0);
const skuLoading = ref(false)
const hydratingItemForm = ref(false)
const formCatalogToken = ref(0)
const formBrandLoading = ref(false)
const formModelLoading = ref(false)
const formMaterialLoading = ref(false)
const catalogDictStore = useItemCatalogDictStore()

function nextFormCatalogToken() {
  formCatalogToken.value += 1
  return formCatalogToken.value
}

function isCurrentFormCatalog(token) {
  return token === formCatalogToken.value
}
/** 创建时间选择器默认时间：当天 00:00:00 - 23:59:59（参考库存记录） */
const defaultTime = reactive([new Date(2000, 0, 1, 0, 0, 0), new Date(2000, 0, 1, 23, 59, 59)])
const queryFormRef = ref(ElForm);
const itemFormRef = ref(ElForm);
const itemCategoryFormRef = ref(ElForm);
const importExcelUploadRef = ref(null);
const importZipUploadRef = ref(null);
const spanMethod = computed(() => getRowspanMethod(itemList.value, rowSpanArray.value))
const rowSpanArray = ref(['itemId'])
const qrcode = ref(null)
const dialog = reactive({
  visible: false,
  title: ''
});

/** 鉴定机构多选：接口存逗号分隔字符串，表单用数组 */
function parseAuthAgencyList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }
  if (value == null || value === '') return []
  return String(value)
    .split(/[,，]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function serializeAuthAgency(value) {
  const list = parseAuthAgencyList(value)
  return list.length ? list.join(', ') : undefined
}

function resolveFormBrandId(itemBrandIds, itemBrand) {
  const list = useWmsStore().itemBrandList || []
  const candidates = []
  if (itemBrand != null && itemBrand !== '') {
    candidates.push(String(itemBrand))
  }
  candidates.push(...parseBrandIdList(itemBrandIds))
  for (const id of candidates) {
    if (list.some((b) => String(b?.id) === id)) {
      return id
    }
  }
  return undefined
}

/** 鉴定机构固定选项（仅可选，不可手输） */
const AUTH_AGENCY_OPTIONS = ['Entrupy', 'Real Authentication', 'Legitmark', 'CheckCheck', 'N/A']
/** 成色固定选项 */
const ITEM_CONDITION_OPTIONS = ['S', 'A', 'B', 'C', 'D']
const DEFAULT_ACCESSORIES = 'None'
/** 配件常用选项（界面中英对照，点击写入英文） */
const ACCESSORY_TAG_OPTIONS = [
  { value: 'Dustbag', zh: '防尘袋' },
  { value: 'Box', zh: '盒子' },
  { value: 'ID card', zh: '身份卡' },
  { value: 'Lock & Key', zh: '锁和钥匙' },
  { value: 'Strap', zh: '肩带' },
  { value: 'Receipt', zh: '收据' }
]
/** 瑕疵气泡（中文方便认，悬停看对照，写入仍用完整英文） */
const DEFECT_TAG_OPTIONS = [
  { code: 'A', short: 'New/Unused', shortZh: '全新未使用', value: 'Brand New / Unused with protective seals intact', valueZh: '全新未使用，保护封条完好' },
  { code: 'B', short: 'Like New', shortZh: '近新', value: 'Pristine / Like New / No noticeable signs of wear', valueZh: '近新，无明显使用痕迹' },
  { code: 'C', short: 'Hairline', shortZh: '细痕', value: 'Like New / Faint hairline scratches on hardware only', valueZh: '近新，仅五金有轻微细划痕' },
  { code: 'D', short: 'Scuffs', shortZh: '轻微磨损', value: 'Slight exterior scuffs / light surface rubbing', valueZh: '外表轻微擦伤或表面轻磨' },
  { code: 'E', short: 'Corners', shortZh: '边角磨损', value: 'Minor rubbing at bottom corners / edges', valueZh: '底部边角轻微磨损' },
  { code: 'F', short: 'Handle', shortZh: '手柄磨损', value: 'Light wear / indentations on handle & shoulder strap', valueZh: '手柄和肩带有轻微压痕或磨损' },
  { code: 'G', short: 'Hardware', shortZh: '五金划痕', value: 'Visible scratches / tarnish on metal parts', valueZh: '五金有明显划痕或氧化' },
  { code: 'H', short: 'Interior', shortZh: '内里污渍', value: 'Minor stains / indentations partially inside', valueZh: '内部有轻微污渍或压痕' },
  { code: 'I', short: 'Overall', shortZh: '整体磨损', value: 'Light overall wear across leather, corners & hardware', valueZh: '皮革、边角和五金整体轻微使用痕迹' }
]
const ITEM_SIZE_OPTIONS = [
  { value: 'Micro', label: '微型' },
  { value: 'Mini', label: '迷你' },
  { value: 'Small', label: '小号' },
  { value: 'Medium', label: '中号' },
  { value: 'Large', label: '大号' },
  { value: 'Extra Large', label: '加大号' },
  { value: 'Nano', label: '超迷你' }
]
const ITEM_SIZE_LABEL_MAP = Object.fromEntries(ITEM_SIZE_OPTIONS.map(item => [item.value, item.label]))
const EXTERIOR_MATERIAL_OPTIONS = [
  { value: 'Acrylic', zh: '亚克力' },
  { value: 'Bamboo', zh: '竹子' },
  { value: 'Canvas', zh: '帆布' },
  { value: 'Cotton', zh: '棉' },
  { value: 'Denim', zh: '牛仔' },
  { value: 'Exotic Leather', zh: '特殊皮' },
  { value: 'Faux Leather', zh: '人造皮' },
  { value: 'Fur', zh: '皮草' },
  { value: 'Jacquard', zh: '提花布' },
  { value: 'Leather', zh: '真皮' },
  { value: 'Linen', zh: '亚麻' },
  { value: 'Metal', zh: '金属' },
  { value: 'Nylon', zh: '尼龙' },
  { value: 'Patent Leather', zh: '漆皮' },
  { value: 'Pony Hair', zh: '马毛' },
  { value: 'PVC', zh: '聚氯乙烯' },
  { value: 'Raffia', zh: '编制草' },
  { value: 'Satin', zh: '缎面' },
  { value: 'Suede', zh: '麂皮' },
  { value: 'Velvet', zh: '天鹅绒' },
  { value: 'Wicker', zh: '藤编' },
  { value: 'Other', zh: '其他' }
]
const COUNTRY_OF_ORIGIN_OPTIONS = [
  { value: 'France', zh: '法国' },
  { value: 'Italy', zh: '意大利' },
  { value: 'Spain', zh: '西班牙' },
  { value: 'United States', zh: '美国' },
  { value: 'United Kingdom', zh: '英国' },
  { value: 'Portugal', zh: '葡萄牙' },
  { value: 'Romania', zh: '罗马尼亚' },
  { value: 'Turkey', zh: '土耳其' }
]
function formatExteriorMaterialLabel(item) {
  if (!item) return ''
  return isEn.value ? item.value : `${item.value} ${item.zh}`
}
function formatCountryOfOriginLabel(item) {
  if (!item) return ''
  return isEn.value ? item.value : `${item.value} ${item.zh}`
}
function resolveEnglishOption(token, options) {
  const raw = String(token || '').trim()
  if (!raw) return ''
  const exact = options.find(item => item.value === raw)
  if (exact) return exact.value
  const lower = raw.toLowerCase().replace(/\s+/g, '')
  const matched = [...options]
    .sort((a, b) => b.value.length - a.value.length)
    .find(item => {
      const valueKey = item.value.toLowerCase().replace(/\s+/g, '')
      return lower === valueKey || lower.startsWith(valueKey) || lower.includes(item.zh)
    })
  return matched ? matched.value : ''
}
function parseExteriorMaterialList(value) {
  const tokens = Array.isArray(value)
    ? value
    : String(value || '').split(/[,，、;/|]+/)
  return [...new Set(tokens.map(token => resolveEnglishOption(token, EXTERIOR_MATERIAL_OPTIONS)).filter(Boolean))]
}
function serializeExteriorMaterial(value) {
  const list = parseExteriorMaterialList(value)
  return list.length ? list.join(', ') : undefined
}

function formatItemSizeLabel(size) {
  if (size == null || size === '') return ''
  const zh = ITEM_SIZE_LABEL_MAP[size]
  if (!zh) return String(size)
  return isEn.value ? String(size) : `${zh} ${size}`
}

const CM_PER_INCH = 2.54
function roundBagDim(value) {
  const n = Number(value)
  if (value == null || value === '' || Number.isNaN(n)) return undefined
  return Math.round(n * 100) / 100
}
function inchToCm(inch) {
  const n = roundBagDim(inch)
  return n == null ? undefined : roundBagDim(n * CM_PER_INCH)
}
function cmToInch(cm) {
  const n = roundBagDim(cm)
  return n == null ? undefined : roundBagDim(n / CM_PER_INCH)
}
function bagDimensionsToCm(item = {}) {
  return {
    bagWidth: inchToCm(item.bagWidth),
    bagHeight: inchToCm(item.bagHeight),
    bagDepth: inchToCm(item.bagDepth)
  }
}
function bagDimensionsToInch(item = {}) {
  return {
    bagWidth: cmToInch(item.bagWidth),
    bagHeight: cmToInch(item.bagHeight),
    bagDepth: cmToInch(item.bagDepth)
  }
}
const bagDimLabels = computed(() => isEn.value
  ? { length: 'Bag Width', width: 'Bag Depth', height: 'Bag Height' }
  : { length: '长', width: '宽', height: '高' })
function formatBagInchHint(cm) {
  const inch = cmToInch(cm)
  if (inch == null) return ''
  return isEn.value ? `≈ ${inch} inch` : `约 ${inch} 英寸`
}
function formatAccessoryTagLabel(tag) {
  return isEn.value ? tag.value : `${tag.zh} ${tag.value}`
}
function formatDefectTagLabel(tag, expanded) {
  if (expanded) {
    return isEn.value ? tag.value : `${tag.valueZh} / ${tag.value}`
  }
  return isEn.value ? tag.short : `${tag.shortZh} ${tag.short}`
}
function formatDefectTagTooltip(tag) {
  return isEn.value ? tag.value : `${tag.valueZh}\n${tag.value}`
}

/** 点击配件 tag 时追加到输入框（已包含则不重复添加） */
const appendAccessoryTag = (tag) => {
  const val = form.value.accessories || ''
  const parts = val.split(/[,，、\n]+/)
    .map(s => s.trim())
    .filter(part => part && part.toLowerCase() !== DEFAULT_ACCESSORIES.toLowerCase())
  if (!parts.includes(tag)) parts.push(tag)
  form.value.accessories = parts.join(', ')
}
const appendDefectTag = (tag) => {
  const val = form.value.defect || ''
  const parts = val.split(/[,，、\n]+/).map(s => s.trim()).filter(Boolean)
  if (parts.includes(tag)) return
  form.value.defect = parts.length ? parts.concat(tag).join(', ') : tag
}
/** 列表主图缓存与加载状态（兜底按 itemId 请求） */
const listMainImageUrlMap = ref(new Map())
const listMainImageLoadingSet = ref(new Set())
const listMainImageNoImageSet = ref(new Set())
const listMainImageErrorAtMap = ref(new Map())
const MAIN_IMAGE_RETRY_DELAY_MS = 30000

const getMainImageUrl = (row) => {
  const itemId = row?.itemId
  if (!itemId) return ''
  return listMainImageUrlMap.value.get(itemId) || ''
}

const ensureMainImageLoaded = (row) => {
  const itemId = row?.itemId
  const cachedUrl = getMainImageUrl(row)
  if (cachedUrl) return cachedUrl
  if (!itemId) return ''
  if (listMainImageNoImageSet.value.has(itemId)) return ''
  if (listMainImageLoadingSet.value.has(itemId)) return ''
  const lastErrorAt = listMainImageErrorAtMap.value.get(itemId) || 0
  if (lastErrorAt && Date.now() - lastErrorAt < MAIN_IMAGE_RETRY_DELAY_MS) return ''
  listMainImageLoadingSet.value.add(itemId)
  ;(async () => {
    try {
      const res = await getItemImages(itemId, { silentError: true })
      const imageList = getImageListFromResponse(res) || []
      if (!imageList.length) {
        listMainImageNoImageSet.value.add(itemId)
        return
      }
      const mainImage = imageList.find((img) => Number(img?.isMain) === 1) || imageList[0]
      const nextUrl = mainImage?.thumbUrl || mainImage?.url || mainImage?.imageUrl || ''
      if (nextUrl) {
        listMainImageUrlMap.value.set(itemId, nextUrl)
      } else {
        listMainImageNoImageSet.value.add(itemId)
      }
    } catch (_) {
      // 兜底失败时静默，不影响列表展示；记录错误时间避免短时间内重试风暴
      listMainImageErrorAtMap.value.set(itemId, Date.now())
    } finally {
      listMainImageLoadingSet.value.delete(itemId)
    }
  })()
  return ''
}

const preloadMainImages = (rows) => {
  if (!fieldVisible('image')) return
  if (!Array.isArray(rows) || !rows.length) return
  rows.forEach((row) => {
    ensureMainImageLoaded(row)
  })
}
const initFormData = {
  id: undefined,
  itemName: undefined,
  itemCategory: undefined,
  itemBrand: undefined,
  itemCondition: undefined,
  year: undefined,
  cared: false,
  authAgency: [],
  consignInfo: undefined,
  defaultQty: 1,
  material: undefined,
  materialId: undefined,
  modelId: undefined,
  defect: undefined,
  accessories: DEFAULT_ACCESSORIES,
  size: undefined,
  bagWidth: undefined,
  bagHeight: undefined,
  bagDepth: undefined,
  exteriorMaterial: [],
  countryOfOrigin: undefined,
  remark: undefined,
  imageList: [], // 商品图片列表（编辑时由接口返回，项为 { id, url, isMain, sort }）
  skuCode: undefined, // SKU编码（与规格表第一行同步，主表校验与提示）
  costPrice: null,   // 成本价（与规格表第一行同步）
  sellingPrice: null, // 销售价（与规格表第一行同步）
}
function hasRequiredItemImage() {
  if (form.value?.id) {
    return Array.isArray(form.value.imageList) && form.value.imageList.some((img) => img?.uploadStatus !== 'failed')
  }
  return pendingImageFiles.value.length > 0
}

function validateItemImages(rule, value, callback) {
  if (hasRequiredItemImage()) {
    callback()
    return
  }
  callback(new Error('商品图片不能为空'))
}

function validateItemImagesOnNextTick() {
  nextTick(() => {
    itemFormRef.value?.validateField?.('imageList')
  })
}

const data = reactive({
  form: {...initFormData},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    itemName: undefined,
    skuCode: undefined,         // SKU编码
    itemBrand: [],              // 列表筛选：品牌多选
    itemCategory: [],           // 左侧分类树（单选，按列表传）
    itemCondition: [],          // 成色多选
    year: undefined,            // 年份
    cared: undefined,           // 是否已护理
    defaultQty: undefined,      // 默认数量
    authAgency: [],             // 列表筛选：鉴定机构多选
    consignInfo: undefined,     // 采购人
    createTimeRange: [],        // 创建时间区间 [开始, 结束]
    sellingPriceMin: undefined, // 销售价下限(元)
    sellingPriceMax: undefined, // 销售价上限(元)
    supplierId: [],             // 供应商多选
  },
  rules: {
    itemName: [
      {required: true, message: "名称不能为空", trigger: "blur"}
    ],
    itemCategory: [
      {required: true, message: "分类不能为空", trigger: "blur"}
    ],
    itemBrand: [
      { required: true, message: "品牌不能为空", trigger: "change" }
    ],
    itemCondition: [
      {required: true, message: "成色不能为空", trigger: "blur"}
    ],
    year: [
      {required: true, message: "年份不能为空", trigger: "blur"}
    ],
    skuCode: [
      {required: true, message: "SKU编码不能为空", trigger: "blur"}
    ],
    imageList: [
      { required: true, validator: validateItemImages, trigger: "change" }
    ],
  }
});
const {queryParams, form} = toRefs(data);
function requiredNumber(message) {
  return {
    required: true,
    validator: (_rule, value, callback) => {
      if (value === null || value === undefined || value === '') {
        callback(new Error(message))
        return
      }
      callback()
    },
    trigger: []
  }
}
const formRules = computed(() => ({
  ...data.rules,
  itemCategory: [{
    required: true,
    validator: (_rule, value, callback) => {
      if (value === null || value === undefined || value === '') {
        callback(new Error(tr('分类不能为空')))
        return
      }
      if (!isCatalogLeafId(itemCategoryTreeSelectList.value, value)) {
        callback(new Error(tr('请选择最末级分类')))
        return
      }
      callback()
    },
    trigger: 'change'
  }],
  costPrice: canViewCostPrice.value ? [requiredNumber(tr('成本价不能为空'))] : [],
  sellingPrice: canViewSellingPrice.value ? [requiredNumber(tr('销售价不能为空'))] : [],
  authAgency: [{ type: 'array', required: true, min: 1, message: tr('鉴定机构不能为空'), trigger: [] }],
  defaultQty: [requiredNumber(tr('数量不能为空'))],
  defect: [{ required: true, message: tr('瑕疵不能为空'), trigger: [] }],
  size: [{ required: true, message: tr('尺寸不能为空'), trigger: [] }],
  exteriorMaterial: [{ type: 'array', required: true, min: 1, message: tr('外观材质不能为空'), trigger: [] }],
  countryOfOrigin: [{ required: true, message: tr('产地不能为空'), trigger: [] }],
  bagWidth: [requiredNumber(isEn.value ? 'Bag Width cannot be empty' : '长不能为空')],
  bagDepth: [requiredNumber(isEn.value ? 'Bag Depth cannot be empty' : '宽不能为空')],
  bagHeight: [requiredNumber(isEn.value ? 'Bag Height cannot be empty' : '高不能为空')],
  accessories: [{ required: true, message: tr('配件不能为空'), trigger: [] }],
  consignInfo: [{ required: true, message: tr('采购人不能为空'), trigger: [] }]
}))
const appliedRouteSkuCode = ref('')

function applyRouteSkuFilter() {
  const skuCode = String(route.query.skuCode || '').trim()
  if (!skuCode || (skuCode === appliedRouteSkuCode.value && queryParams.value.skuCode === skuCode)) return false
  queryParams.value.skuCode = skuCode
  queryParams.value.pageNum = 1
  appliedRouteSkuCode.value = skuCode
  return true
}
const {
  nameTagDrawerVisible,
  nameTagList,
  newNameTag,
  openNameTagDrawer,
  addNameTag,
  removeNameTag,
  insertNameTag
} = useItemNameTags({ queryParams, form })

const modelMaterialIds = ref([]);
const formModelList = ref([])
const formMaterialList = ref([])
/** Brand ids allowed for current form category (legacy originals vs Rebag tree). */
const formBrandIds = ref([])
const lastFormCategory = ref()

const formBrandOptions = computed(() => {
  const all = useWmsStore().itemBrandList || []
  if (!form.value.itemCategory) return []
  const idSet = new Set(formBrandIds.value.map(String))
  return all.filter(item => idSet.has(String(item.id)))
})

async function refreshFormBrandOptions({ keepCurrentBrand = false } = {}) {
  const token = formCatalogToken.value
  const category = toCatalogId(form.value.itemCategory)
  if (!category) {
    if (isCurrentFormCatalog(token)) formBrandIds.value = []
    return
  }
  const cached = catalogDictStore.peekBrandIds(category)
  if (!cached) formBrandLoading.value = true
  try {
    const ids = await catalogDictStore.loadBrandIds(category)
    if (!isCurrentFormCatalog(token)) return
    if (toCatalogId(form.value.itemCategory) !== category) return
    formBrandIds.value = ids
  } catch (_) {
    if (!isCurrentFormCatalog(token)) return
    if (toCatalogId(form.value.itemCategory) !== category) return
    formBrandIds.value = []
  } finally {
    if (isCurrentFormCatalog(token)) formBrandLoading.value = false
  }
  if (
    isCurrentFormCatalog(token)
    && keepCurrentBrand
    && form.value.itemBrand
    && !formBrandIds.value.map(String).includes(String(form.value.itemBrand))
  ) {
    formBrandIds.value = [...formBrandIds.value, form.value.itemBrand]
  }
}

async function handleFormCategoryChange() {
  if (hydratingItemForm.value) return
  const current = toCatalogId(form.value.itemCategory)
  if (current === lastFormCategory.value) return
  lastFormCategory.value = current
  form.value.itemBrand = undefined
  form.value.modelId = undefined
  form.value.materialId = undefined
  form.value.material = undefined
  modelMaterialIds.value = []
  formModelList.value = []
  formMaterialList.value = []
  await refreshFormBrandOptions()
}

const hasItemModelContext = computed(() => !!form.value.itemBrand && !!form.value.itemCategory)
const hasItemMaterialContext = computed(() => hasItemModelContext.value && !!form.value.modelId)

const filteredItemModelList = computed(() => formModelList.value)

const filteredItemMaterialList = computed(() => {
  if (!formMaterialList.value.length) return []
  if (!modelMaterialIds.value.length) return formMaterialList.value
  const materialIdSet = new Set(modelMaterialIds.value.map(id => String(id)))
  return formMaterialList.value.filter(item => materialIdSet.has(String(item.id)))
})

async function loadFormModels({ keepCurrentModel = false } = {}) {
  const token = formCatalogToken.value
  const brand = toCatalogId(form.value.itemBrand)
  const category = toCatalogId(form.value.itemCategory)
  if (!brand || !category) {
    if (isCurrentFormCatalog(token)) formModelList.value = []
    return
  }
  const cached = catalogDictStore.peekModels({ itemCategory: category, itemBrand: brand })
  if (!cached) formModelLoading.value = true
  try {
    const list = await catalogDictStore.loadModels({ itemCategory: category, itemBrand: brand })
    if (!isCurrentFormCatalog(token)) return
    if (toCatalogId(form.value.itemBrand) !== brand || toCatalogId(form.value.itemCategory) !== category) return
    formModelList.value = list
  } catch (_) {
    if (!isCurrentFormCatalog(token)) return
    if (toCatalogId(form.value.itemBrand) !== brand || toCatalogId(form.value.itemCategory) !== category) return
    formModelList.value = []
  } finally {
    if (isCurrentFormCatalog(token)) formModelLoading.value = false
  }
  if (
    isCurrentFormCatalog(token)
    && keepCurrentModel
    && form.value.modelId
    && !formModelList.value.some(item => String(item.id) === String(form.value.modelId))
  ) {
    formModelList.value = [{
      id: form.value.modelId,
      modelName: form.value.modelName || String(form.value.modelId),
      imageUrl: form.value.modelImageUrl,
      itemBrand: form.value.itemBrand,
      itemCategory: form.value.itemCategory
    }, ...formModelList.value]
  }
}

async function loadModelMaterialOptions(modelId, { keepCurrentMaterial = false } = {}) {
  const token = formCatalogToken.value
  const id = toCatalogId(modelId)
  if (!id) {
    if (!isCurrentFormCatalog(token)) return
    modelMaterialIds.value = []
    formMaterialList.value = []
    if (!keepCurrentMaterial) {
      form.value.materialId = undefined
      form.value.material = undefined
    }
    return
  }
  const cached = catalogDictStore.peekMaterials({ modelId: id })
  if (!cached) formMaterialLoading.value = true
  try {
    const { ids, list } = await catalogDictStore.loadMaterials({ modelId: id })
    if (!isCurrentFormCatalog(token)) return
    if (toCatalogId(form.value.modelId) !== id) return
    modelMaterialIds.value = ids
    formMaterialList.value = list
  } catch (_) {
    if (!isCurrentFormCatalog(token)) return
    if (toCatalogId(form.value.modelId) !== id) return
    modelMaterialIds.value = []
    formMaterialList.value = []
  } finally {
    if (isCurrentFormCatalog(token)) formMaterialLoading.value = false
  }
  if (!isCurrentFormCatalog(token) || toCatalogId(form.value.modelId) !== id) return
  if (keepCurrentMaterial) {
    if (form.value.materialId && !modelMaterialIds.value.some(mid => String(mid) === String(form.value.materialId))) {
      modelMaterialIds.value = [...modelMaterialIds.value, form.value.materialId]
    }
    return
  }
  if (form.value.materialId && !modelMaterialIds.value.some(mid => String(mid) === String(form.value.materialId))) {
    form.value.materialId = undefined
    form.value.material = undefined
  }
}
function findSelectOptionById(list, id) {
  if (id === undefined || id === null || id === '') return null
  return list.find(item => String(item.id) === String(id)) || null
}

const selectedItemModel = computed(() => findSelectOptionById(formModelList.value, form.value.modelId))
const selectedItemMaterial = computed(() => findSelectOptionById(formMaterialList.value, form.value.materialId))

watch(
  () => [form.value.itemBrand, form.value.itemCategory],
  async () => {
    if (hydratingItemForm.value) return
    const token = formCatalogToken.value
    if (!hasItemModelContext.value) {
      if (!isCurrentFormCatalog(token)) return
      formModelList.value = []
      formMaterialList.value = []
      modelMaterialIds.value = []
      return
    }
    const keepModelId = form.value.modelId
    await loadFormModels()
    if (!isCurrentFormCatalog(token)) return
    if (
      keepModelId
      && !filteredItemModelList.value.some(item => String(item.id) === String(keepModelId))
    ) {
      form.value.modelId = undefined
      form.value.materialId = undefined
      form.value.material = undefined
    }
  }
)


watch(
  () => form.value.modelId,
  async (modelId, oldModelId) => {
    if (hydratingItemForm.value) return
    if (modelId === oldModelId) return
    await loadModelMaterialOptions(modelId)
  }
)

watch(
  () => filteredItemMaterialList.value,
  () => {
    if (hydratingItemForm.value || formMaterialLoading.value) return
    if (!form.value.materialId) return
    if (!filteredItemMaterialList.value.length) return
    const exists = filteredItemMaterialList.value.some(item => String(item.id) === String(form.value.materialId))
    if (!exists) {
      form.value.materialId = undefined
      form.value.material = undefined
    }
  }
)
const getList = async (requestConfig = {}) => {
  const query = { ...queryParams.value };
  if (!showSellingPrice.value) {
    delete query.sellingPriceMin;
    delete query.sellingPriceMax;
  }
  if (query.createTimeRange && query.createTimeRange.length === 2) {
    query.startTime = formatDateTimeForQuery(query.createTimeRange[0]);
    query.endTime = formatDateTimeForQuery(query.createTimeRange[1]);
  }
  loading.value = true;
  try {
    const res = await listItemSkuPage(query, requestConfig);
    const content = [...res.rows];
    itemList.value = content.map((it) => ({...it, id: it.skuId,itemId: it?.item?.id}));
    listMainImageLoadingSet.value.clear()
    listMainImageNoImageSet.value.clear()
    listMainImageErrorAtMap.value.clear()
    preloadMainImages(itemList.value)
    total.value = res.total;
  } finally {
    loading.value = false;
  }
}

/** 保存已经成功后再刷新列表；刷新失败不能反向误报为保存失败 */
async function refreshListAfterSave(uploadTasks = []) {
  if (uploadTasks.length) {
    const results = await Promise.allSettled(uploadTasks)
    if (results.some((result) => result.status === 'rejected')) {
      proxy?.$modal.msgWarning('商品已保存，但部分图片上传失败，可在修改中重新上传')
    }
  }
  try {
    await getList({ timeout: 30000, silentError: true })
  } catch (error) {
    console.warn('商品已保存，但列表自动刷新失败', error)
    proxy?.$modal.msgWarning('商品已保存，列表刷新较慢，请稍后手动刷新查看')
  }
}
const {
  categoryDialog,
  categoryForm,
  typeRules,
  handleAddType,
  append,
  remove,
  edit,
  collapse,
  handleNodeDrop,
  cancelType,
  handleQueryType,
  submitCategoryForm
} = useItemCategory({
  itemCategoryFormRef,
  queryParams,
  buttonLoading,
  proxy,
  tr,
  isEn,
  getList
})
const skuForm = reactive({
  itemSkuList: []
})
let imagePollTimer = null
const IMAGE_POLL_INTERVAL_MS = 5000
const IMAGE_POLL_TIMEOUT_MS = 120000

// 商品图片（方案B）：新增时暂存的待上传文件 { file, url }
const pendingImageFiles = ref([])
const IMAGE_LIMIT = 20
const IMAGE_SIZE_MB = 20
const imageDragState = reactive({ type: '', fromIndex: -1 })
const uploadedImagePreviewList = computed(() => (form.value.imageList || []).map(it => it.url || it.thumbUrl).filter(Boolean))
const pendingImagePreviewList = computed(() => pendingImageFiles.value.map(it => it.url).filter(Boolean))
const hasUploadingImages = computed(() => Array.isArray(form.value.imageList) && form.value.imageList.some(it => it.uploadStatus === 'uploading'))
const uploadingImageCount = computed(() => Array.isArray(form.value.imageList) ? form.value.imageList.filter(it => it.uploadStatus === 'uploading').length : 0)

function genTempId() {
  return `img_${Date.now()}_${Math.random().toString(16).slice(2)}`
}

function normalizeUploadedImageMeta() {
  if (!Array.isArray(form.value.imageList)) return
  form.value.imageList.forEach((img, idx) => {
    img.sort = idx
    img.isMain = idx === 0 ? 1 : 0
    if (!img.tempId) img.tempId = genTempId()
    if (img.imageId == null && img.id != null) img.imageId = img.id
    if (!img.uploadStatus) img.uploadStatus = img.imageId != null ? 'done' : 'uploading'
  })
}

function normalizeServerImage(img, idx) {
  const displayUrl = img?.url || img?.thumbUrl || img?.imageUrl || ''
  const imageId = img?.imageId ?? img?.id ?? null
  return {
    ...img,
    tempId: img?.tempId || genTempId(),
    imageId,
    id: imageId,
    url: displayUrl,
    thumbUrl: img?.thumbUrl || displayUrl,
    uploadStatus: imageId != null ? 'done' : 'uploading',
    sort: img?.sort ?? idx,
    isMain: idx === 0 ? 1 : 0,
    queuedAt: Date.now(),
    file: img?.file
  }
}

/** 构造提交给后端的图片排序数据（按当前前端顺序） */
function buildImageListPayload() {
  const list = Array.isArray(form.value.imageList) ? form.value.imageList : []
  const doneList = list.filter((img) => img.uploadStatus === 'done' && img.imageId != null)
  return doneList.map((img, idx) => ({
    id: img.imageId,
    itemId: img.itemId ?? form.value.id,
    ossId: img.ossId,
    thumbOssId: img.thumbOssId,
    isMain: idx === 0 ? 1 : 0,
    sort: idx,
    status: img.status ?? 1
  }))
}

function onImageDragStart(type, fromIndex) {
  imageDragState.type = type
  imageDragState.fromIndex = fromIndex
}

function onImageDrop(type, toIndex) {
  if (imageDragState.type !== type) return
  const fromIndex = imageDragState.fromIndex
  if (fromIndex < 0 || fromIndex === toIndex) return
  if (type === 'uploaded') {
    const list = form.value.imageList || []
    if (!list.length) return
    const [moved] = list.splice(fromIndex, 1)
    list.splice(toIndex, 0, moved)
    normalizeUploadedImageMeta()
  } else {
    const list = pendingImageFiles.value
    if (!list.length) return
    const [moved] = list.splice(fromIndex, 1)
    list.splice(toIndex, 0, moved)
  }
  imageDragState.type = ''
  imageDragState.fromIndex = -1
}

function beforeImageUpload(file) {
  const isImage = /^image\/(jpeg|jpg|png|gif|webp)/i.test(file.type)
  if (!isImage) {
    proxy?.$modal.msgError('只能上传 jpg/jpeg/png/gif/webp 格式图片')
    return false
  }
  const isLt = file.size / 1024 / 1024 < IMAGE_SIZE_MB
  if (!isLt) {
    proxy?.$modal.msgError(`图片大小不能超过 ${IMAGE_SIZE_MB}MB`)
    return false
  }
  return true
}

function handleImageExceed() {
  proxy?.$modal.msgError(`商品图片最多上传${IMAGE_LIMIT}张`)
}

/** 编辑时：自定义上传，走 /item/{itemId}/image/upload，不阻塞界面 */
async function customUpload(options) {
  const { file, existingImage } = options
  if (!beforeImageUpload(file)) return
  if (!form.value.id) return
  if (!Array.isArray(form.value.imageList)) form.value.imageList = []
  let localImage = existingImage
  if (!localImage) {
    const previewUrl = URL.createObjectURL(file)
    localImage = {
      tempId: genTempId(),
      imageId: null,
      itemId: form.value.id,
      url: previewUrl,
      thumbUrl: previewUrl,
      uploadStatus: 'uploading',
      file,
      sort: form.value.imageList.length,
      isMain: form.value.imageList.length === 0 ? 1 : 0,
      queuedAt: Date.now()
    }
    form.value.imageList.push(localImage)
  } else {
    localImage.file = file
    localImage.uploadStatus = 'uploading'
    localImage.queuedAt = Date.now()
    if (localImage.errorMessage) delete localImage.errorMessage
  }
  normalizeUploadedImageMeta()
  validateItemImagesOnNextTick()
  startImagePolling()
  ElMessage({ type: 'success', message: '图片已加入上传队列，正在后台处理', duration: 3000 })
  try {
    const res = await uploadItemImage(form.value.id, file, localImage.sort === 0, localImage.sort)
    if (res.code === 200) {
      const data = res.data || {}
      if (data.id != null && (data.url || data.thumbUrl || data.imageUrl)) {
        const merged = normalizeServerImage({ ...localImage, ...data }, localImage.sort)
        merged.uploadStatus = 'done'
        Object.assign(localImage, merged)
      } else if (data.id != null) {
        localImage.imageId = data.id
        localImage.id = data.id
      }
      localImage.itemId = form.value.id
      localImage.uploadStatus = localImage.imageId != null && (localImage.url || localImage.thumbUrl) ? 'done' : 'uploading'
      validateItemImagesOnNextTick()
      startImagePolling()
      nextTick(() => itemFormRef.value?.clearFiles?.())
    } else {
      localImage.uploadStatus = 'failed'
      validateItemImagesOnNextTick()
      localImage.errorMessage = res.msg || '上传失败'
      proxy?.$modal.msgError(localImage.errorMessage)
    }
  } catch (e) {
    localImage.uploadStatus = 'failed'
    validateItemImagesOnNextTick()
    localImage.errorMessage = '上传失败'
    proxy?.$modal.msgError('上传失败')
  }
}

/** 统一处理图片文件入口：新增/编辑、拖拽/点击都走这里 */
function handleSelectedImageFiles(files) {
  if (!files || !files.length) return
  const imageFiles = files.filter(file => /^image\/(jpeg|jpg|png|gif|webp)/i.test(file.type))
  if (!imageFiles.length) {
    proxy?.$modal.msgError('只能上传 jpg/jpeg/png/gif/webp 格式图片')
    return
  }

  // 编辑场景：直接上传到后端（复用 customUpload 逻辑），支持多张
  if (form.value.id) {
    const currentCount = (form.value.imageList?.length) || 0
    const remaining = IMAGE_LIMIT - currentCount
    if (remaining <= 0) {
      handleImageExceed()
      return
    }
    const validFiles = imageFiles.filter(file => beforeImageUpload(file))
    if (!validFiles.length) return
    const toUpload = validFiles.slice(0, remaining)
    if (imageFiles.length > toUpload.length || imageFiles.length > remaining) {
      proxy?.$modal.msgWarning(`最多还能上传 ${remaining} 张符合要求的图片，已自动忽略多余或不合规文件`)
    }
    toUpload.forEach(file => {
      customUpload({ file })
    })
    return
  }

  // 新增场景：仅加入待上传列表，不立刻请求后端
  const currentCount = pendingImageFiles.value.length
  const remaining = IMAGE_LIMIT - currentCount
  if (remaining <= 0) {
    handleImageExceed()
    return
  }
  const validFiles = imageFiles.filter(file => beforeImageUpload(file))
  if (!validFiles.length) return
  const toAdd = validFiles.slice(0, remaining)
  if (imageFiles.length > toAdd.length || imageFiles.length > remaining) {
    proxy?.$modal.msgWarning(`最多还能选择 ${remaining} 张符合要求的图片，已自动忽略多余或不合规文件`)
  }
  toAdd.forEach(file => {
    const url = URL.createObjectURL(file)
    pendingImageFiles.value.push({ file, url })
  })
  validateItemImagesOnNextTick()
}

/** el-upload 变更事件：点击选择文件也走统一入口 */
function onPendingImageChange(uploadFile) {
  const file = uploadFile?.raw
  if (!file) return
  handleSelectedImageFiles([file])
}

function removePendingImage(index) {
  const item = pendingImageFiles.value[index]
  if (item?.url) URL.revokeObjectURL(item.url)
  pendingImageFiles.value.splice(index, 1)
  validateItemImagesOnNextTick()
}

/** 删除已上传的商品图片：调用后端删除接口并从列表中移除 */
async function removeItemImage(index) {
  const list = form.value.imageList
  if (!list || !list[index]) return
  const img = list[index]
  const imageId = img.imageId ?? img.id
  if (imageId == null) {
    if (img.url && String(img.url).startsWith('blob:')) URL.revokeObjectURL(img.url)
    list.splice(index, 1)
    normalizeUploadedImageMeta()
    validateItemImagesOnNextTick()
    return
  }
  await proxy?.$modal.confirm('确认删除该图片吗？')
  try {
    await deleteItemImage(imageId)
    if (img.url && String(img.url).startsWith('blob:')) URL.revokeObjectURL(img.url)
    list.splice(index, 1)
    normalizeUploadedImageMeta()
    validateItemImagesOnNextTick()
    proxy?.$modal.msgSuccess('删除成功')
  } catch (e) {
    proxy?.$modal.msgError(e?.message || '删除失败')
  }
}
// sku 管理
const resetItemSkuList = () => {
  skuForm.itemSkuList = []
  skuForm.itemSkuList.push({
    id: '',
    itemId: '',
    skuCode: '',
    costPrice: null,
    sellingPrice: null,
  })
}

const onAppendBtnClick = () => {
  skuForm.itemSkuList.push({
    id: '',
    itemId: '',
    skuCode: '',
    costPrice: null,
    sellingPrice: null,
  })
}
const handleDeleteItemSku = async (row, index) => {
  if (!row.id) {
    skuForm.itemSkuList.splice(index, 1);
    return
  }
  if (skuForm.itemSkuList.length === 1) {
    return proxy?.$modal.msgError("至少包含一个商品规格");
  }
  await proxy?.$modal.confirm('确认删除规格【' + (row.skuCode || row.id) + '】吗？');
  loading.value = true;
  await delItemSku(row.id).finally(()=> loading.value = false);
  proxy?.$modal.msgSuccess("删除成功");
  const res = await getItem(row.itemId);
  skuForm.itemSkuList = res.data.sku
  form.value = res.data
  form.value.itemBrand = resolveFormBrandId(form.value.itemBrandIds, form.value.itemBrand)
  form.value.authAgency = parseAuthAgencyList(form.value.authAgency)
  await refreshFormBrandOptions({ keepCurrentBrand: true })
  await loadFormModels()
  await loadModelMaterialOptions(form.value.modelId)
}
const cancel = () => {
  nextFormCatalogToken()
  reset();
  dialog.visible = false;
}
const reset = () => {
  pendingImageFiles.value.forEach((item) => {
    if (item?.url) URL.revokeObjectURL(item.url)
  })
  pendingImageFiles.value = []
  ;(form.value.imageList || []).forEach((img) => {
    if (img.url && String(img.url).startsWith('blob:')) URL.revokeObjectURL(img.url)
  })
  stopImagePolling()
  itemFormRef.value?.clearFiles?.()
  form.value = {...initFormData};
  modelMaterialIds.value = [];
  formBrandIds.value = [];
  formModelList.value = [];
  formMaterialList.value = [];
  lastFormCategory.value = undefined;
  itemFormRef.value?.resetFields();
}

/** 表单重置 */
const handleQuery = () => {
  queryParams.value.skuCode = String(queryParams.value.skuCode ?? '').trim() || undefined
  queryParams.value.pageNum = 1;
  getList();
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields();
  handleQuery();
}

const getItemRowKey = (row) => row?.skuId
  ? String(row.skuId)
  : String(row?.itemId || row?.item?.id || '')

/** 新增按钮操作 */
const handleAdd = () => {
  hydratingItemForm.value = true
  nextFormCatalogToken()
  resetItemSkuList()
  reset()
  dialog.visible = true;
  dialog.title = isEn.value ? 'Add Item' : "新增商品";
  nextTick(() => {
    hydratingItemForm.value = false
  });
}
/** 修改按钮操作 */
const handleUpdate = (row) => {
  hydratingItemForm.value = true
  nextFormCatalogToken()
  resetItemSkuList()
  skuLoading.value = true
  reset()
  dialog.visible = true;
  dialog.title = isEn.value ? 'Edit Item' : "修改商品";
  nextTick(async () => {
    try {
      const _id = row?.itemId
      const [itemRes] = await Promise.all([
        getItem(_id),
        initItemBrandDataIfNeeded()
      ])
      const itemData = itemRes.data || {}
      const skuList = Array.isArray(itemData.sku) && itemData.sku.length
        ? itemData.sku.map((item) => ({ ...item }))
        : skuForm.itemSkuList
      skuForm.itemSkuList = skuList
      const imageList = (itemData.imageList || itemData.images || []).map((img, idx) => normalizeServerImage(img, idx))
      form.value = { ...form.value, ...row.item, ...itemData, imageList }
      form.value.itemCategory = toCatalogId(form.value.itemCategory)
      lastFormCategory.value = form.value.itemCategory
      form.value.itemBrand = toCatalogId(resolveFormBrandId(form.value.itemBrandIds, form.value.itemBrand) || form.value.itemBrand)
      form.value.modelId = toCatalogId(form.value.modelId)
      form.value.materialId = toCatalogId(form.value.materialId)
      form.value.authAgency = parseAuthAgencyList(form.value.authAgency)
      form.value.exteriorMaterial = parseExteriorMaterialList(form.value.exteriorMaterial)
      form.value.countryOfOrigin = resolveEnglishOption(form.value.countryOfOrigin, COUNTRY_OF_ORIGIN_OPTIONS) || undefined
      Object.assign(form.value, bagDimensionsToCm(form.value))
      if (form.value.cared == null) form.value.cared = false
      if (form.value.itemBrand) {
        formBrandIds.value = [form.value.itemBrand]
      }
      if (form.value.modelId) {
        formModelList.value = [{
          id: form.value.modelId,
          modelName: form.value.modelName || String(form.value.modelId),
          imageUrl: form.value.modelImageUrl,
          itemBrand: form.value.itemBrand,
          itemCategory: form.value.itemCategory
        }]
      }
      normalizeUploadedImageMeta()
      form.value.skuCode = skuForm.itemSkuList[0]?.skuCode ?? ''
      form.value.costPrice = canViewCostPrice.value ? (skuForm.itemSkuList[0]?.costPrice ?? null) : null
      form.value.sellingPrice = canViewSellingPrice.value ? (skuForm.itemSkuList[0]?.sellingPrice ?? null) : null
      skuLoading.value = false
      await Promise.all([
        refreshFormBrandOptions({ keepCurrentBrand: true }),
        loadFormModels({ keepCurrentModel: true }),
        loadModelMaterialOptions(form.value.modelId, { keepCurrentMaterial: true })
      ])
      await nextTick()
    } catch (error) {
      dialog.visible = false
      proxy?.$modal.msgError(error?.msg || error?.message || '加载商品详情失败')
    } finally {
      hydratingItemForm.value = false
      skuLoading.value = false
    }
  });
}
function scrollToFirstFormError() {
  nextTick(() => {
    const errorItem = document.querySelector('.el-drawer__body .el-form-item.is-error')
    errorItem?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

const submitForm = async () => {
  // 保存前清理 SKU 首尾空白，确保全空白输入也参与必填校验。
  form.value.skuCode = String(form.value.skuCode ?? '').trim();
  try {
    await itemFormRef.value.validate();
  } catch {
    scrollToFirstFormError()
    if (!hasRequiredItemImage()) {
      proxy?.$modal.msgError(tr('商品图片不能为空'))
    }
    return;
  }

  if (!hasRequiredItemImage()) {
    proxy?.$modal.msgError(tr('商品图片不能为空'))
    validateItemImagesOnNextTick()
    scrollToFirstFormError()
    return
  }

  // 将主表填的 SKU 编码同步到规格行，再提交
  if (skuForm.itemSkuList && skuForm.itemSkuList.length) {
    skuForm.itemSkuList[0].skuCode = form.value.skuCode;
    if (canEditCostPrice.value) {
      skuForm.itemSkuList[0].costPrice = form.value.costPrice;
    }
    if (canEditSellingPrice.value) {
      skuForm.itemSkuList[0].sellingPrice = form.value.sellingPrice;
    }
  }
  const submitSkuList = (skuForm.itemSkuList || []).map((sku) => {
    const nextSku = { ...sku, skuCode: String(sku.skuCode ?? '').trim() };
    if (!canEditCostPrice.value) {
      delete nextSku.costPrice;
    }
    if (!canEditSellingPrice.value) {
      delete nextSku.sellingPrice;
    }
    return nextSku;
  });
  form.value.sku = submitSkuList;

  if (!skuForm.itemSkuList || skuForm.itemSkuList.length === 0) {
    proxy?.$modal.msgError("至少包含一个商品规格");
    return;
  }
  if (hasUploadingImages.value) {
    proxy?.$modal.msgWarning('图片上传中，请稍后再保存')
    return
  }

  buttonLoading.value = true;
  try {
    if (form.value.itemBrand == null || form.value.itemBrand === '') {
      proxy?.$modal.msgError('品牌不能为空')
      buttonLoading.value = false
      return
    }
    // 先保存商品，拿到 itemId（新增时后端返回 Long 类型 itemId）
    let itemId = form.value.id;
    if (itemId) {
      normalizeUploadedImageMeta()
      const payload = {
        ...form.value,
        ...bagDimensionsToInch(form.value),
        ...itemRelationPayload(form.value),
        itemBrand: form.value.itemBrand,
        authAgency: serializeAuthAgency(form.value.authAgency),
        exteriorMaterial: serializeExteriorMaterial(form.value.exteriorMaterial),
        countryOfOrigin: resolveEnglishOption(form.value.countryOfOrigin, COUNTRY_OF_ORIGIN_OPTIONS) || undefined,
        ...(canEditCostPrice.value ? {} : { costPrice: undefined }),
        ...(canEditSellingPrice.value ? {} : { sellingPrice: undefined }),
        imageList: buildImageListPayload()
      }
      delete payload.itemBrands
      await updateItem(payload);
    } else {
      const payload = { ...form.value, ...bagDimensionsToInch(form.value), ...itemRelationPayload(form.value) };
      payload.itemBrand = form.value.itemBrand
      payload.authAgency = serializeAuthAgency(form.value.authAgency);
      payload.exteriorMaterial = serializeExteriorMaterial(form.value.exteriorMaterial);
      payload.countryOfOrigin = resolveEnglishOption(form.value.countryOfOrigin, COUNTRY_OF_ORIGIN_OPTIONS) || undefined;
      delete payload.itemBrands
      payload.pendingImageCount = pendingImageFiles.value.length;
      if (!canEditCostPrice.value) {
        delete payload.costPrice;
      }
      if (!canEditSellingPrice.value) {
        delete payload.sellingPrice;
      }
      delete payload.imageList;
      const res = await addItem(payload);
      itemId = res?.data?.id ?? res?.data?.itemId ?? res?.data;
      if (!itemId) {
        throw new Error('新增商品返回的ID为空');
      }
    }

    // 如果有待上传图片，后台入队上传，不阻塞界面；上传完成后再刷新列表，
    // 避免列表查询和图片处理并发导致查询超时并被误认为提交失败。
    let uploadTasks = []
    if (itemId && pendingImageFiles.value.length) {
      ElMessage({ type: 'success', message: '图片在上传队列中（后台异步上传请勿重复提交）', duration: 5000 })
      const files = [...pendingImageFiles.value];
      uploadTasks = files.map((item, index) => uploadItemImage(itemId, item.file, index === 0, index))
    }

    proxy?.$modal.msgSuccess(tr('修改成功'));
    dialog.visible = false;
    pendingImageFiles.value = [];
    refreshListAfterSave(uploadTasks)
  } catch (err) {
    proxy?.$modal.msgError(err?.message || err?.msg || tr('失败'));
  } finally {
    buttonLoading.value = false;
  }
}

/** 从 getItemImages 响应里取出图片数组（兼容 data 直接为数组或 data.list / data.images） */
function getImageListFromResponse(res) {
  if (!res || res.code !== 200) return null
  const d = res.data
  if (Array.isArray(d)) return d
  if (d && Array.isArray(d.list)) return d.list
  if (d && Array.isArray(d.images)) return d.images
  return null
}

/** 轮询商品图片列表，发现 _local 的图片在后端已有 url 时替换并提示上传成功 */
async function pollItemImagesIfNeeded() {
  if (!form.value.id) return
  if (!Array.isArray(form.value.imageList) || !form.value.imageList.length) return
  const now = Date.now()
  const uploadingList = form.value.imageList.filter((img) => img.uploadStatus === 'uploading')
  if (!uploadingList.length) {
    stopImagePolling()
    return
  }
  try {
    const res = await getItemImages(form.value.id, { silentError: true })
    const serverList = getImageListFromResponse(res)
    if (!serverList || !serverList.length) {
      form.value.imageList.forEach((img) => {
        if (img.uploadStatus === 'uploading' && img.queuedAt && now - img.queuedAt > IMAGE_POLL_TIMEOUT_MS) {
          img.uploadStatus = 'failed'
          img.errorMessage = '上传超时，请重试'
        }
      })
      return
    }
    let updated = false
    form.value.imageList = (form.value.imageList || []).map((localImg, index) => {
      if (localImg.uploadStatus !== 'uploading') return localImg
      const matchById = localImg.imageId != null && serverList.find(s => s.id != null && s.id === localImg.imageId)
      const matchBySort = localImg.sort != null && serverList.find(s => s.sort != null && s.sort === localImg.sort)
      const matchByIndex = serverList[index]
      const matched = matchById || matchBySort || matchByIndex
      const hasUrl = matched && matched.id != null && (matched.url || matched.thumbUrl || matched.imageUrl)
      if (hasUrl) {
        updated = true
        if (localImg.url && String(localImg.url).startsWith('blob:')) URL.revokeObjectURL(localImg.url)
        return normalizeServerImage({ ...localImg, ...matched, uploadStatus: 'done' }, localImg.sort ?? index)
      }
      if (localImg.queuedAt && now - localImg.queuedAt > IMAGE_POLL_TIMEOUT_MS) {
        return { ...localImg, uploadStatus: 'failed', errorMessage: '上传超时，请重试' }
      }
      return localImg
    })
    if (updated) {
      ElMessage({ type: 'success', message: '商品图片上传成功' })
    }
    if (!form.value.imageList.some((img) => img.uploadStatus === 'uploading')) {
      stopImagePolling()
    }
  } catch (e) {
    // 轮询失败静默
  }
}

function startImagePolling() {
  if (!form.value.id || !dialog.visible || !hasUploadingImages.value) return
  if (imagePollTimer) return
  imagePollTimer = setInterval(() => pollItemImagesIfNeeded(), IMAGE_POLL_INTERVAL_MS)
  pollItemImagesIfNeeded()
}

function stopImagePolling() {
  if (imagePollTimer) {
    clearInterval(imagePollTimer)
    imagePollTimer = null
  }
}

function retryItemImage(img, index) {
  if (!img || !form.value.id) return
  const file = img.file
  if (!file) {
    proxy?.$modal.msgWarning('该图片缺少本地文件，请重新选择上传')
    return
  }
  const list = form.value.imageList || []
  const current = list[index]
  if (!current) return
  customUpload({ file, existingImage: current })
}

watch(
  () => dialog.visible,
  (visible) => {
    if (visible) {
      startImagePolling()
    } else {
      stopImagePolling()
    }
  }
)

watch(
  () => hasUploadingImages.value,
  (uploading) => {
    if (uploading) startImagePolling()
    else stopImagePolling()
  }
)

onBeforeUnmount(() => {
  stopImagePolling()
})

const initItemCategoryDataIfNeeded = async () => {
  const wmsStore = useWmsStore()
  const tasks = []
  if (!Array.isArray(wmsStore.itemCategoryList) || wmsStore.itemCategoryList.length === 0) {
    tasks.push(wmsStore.getItemCategoryList())
  }
  if (!Array.isArray(wmsStore.itemCategoryTreeList) || wmsStore.itemCategoryTreeList.length === 0) {
    tasks.push(wmsStore.getItemCategoryTreeList())
  }
  if (tasks.length > 0) {
    await Promise.all(tasks)
  }
}
const initItemBrandDataIfNeeded = async () => {
  const wmsStore = useWmsStore()
  if (!Array.isArray(wmsStore.itemBrandList) || wmsStore.itemBrandList.length === 0) {
    await wmsStore.getItemBrandList()
  }
}
/** 删除按钮操作 */
const handleDelete = async (row) => {
  const _ids = row?.itemId;
  await proxy?.$modal.confirm(tr('确认删除') + tr('商品') + '【' + row?.item.itemName + '】' + '？');
  loading.value = true;
  await delItem(_ids).finally(()=> loading.value = false);
  proxy?.$modal.msgSuccess(tr("删除成功"));
  await getList();
}
const treeRef = ref(null)
const itemExportDialogVisible = ref(false)
const itemExportLoading = ref(false)
const itemExportCatalogColumns = computed(() =>
  visibleItemExportColumns(
    ITEM_CATALOG_EXPORT_COLUMNS,
    showCostPrice.value,
    showSellingPrice.value,
    exportFieldVisible(fieldVisible, isSupplierUser.value)
  )
)
const itemExportDefaultFileName = computed(() =>
  isEn.value ? 'LuxeAFWMS-Item Management.xlsx' : 'LuxeAFWMS-商品管理.xlsx'
)

const handleExport = () => {
  itemExportDialogVisible.value = true
}

let itemExportAbortController = null

const abortItemExport = () => {
  itemExportAbortController?.abort()
}

const confirmItemExport = async ({ exportColumns, includeImages, fileName }) => {
  const query = { ...queryParams.value }
  if (!showSellingPrice.value) {
    delete query.sellingPriceMin
    delete query.sellingPriceMax
  }
  if (query.createTimeRange && query.createTimeRange.length === 2) {
    query.startTime = formatDateTimeForQuery(query.createTimeRange[0])
    query.endTime = formatDateTimeForQuery(query.createTimeRange[1])
  }
  delete query.createTimeRange
  const exportLanguage = getExportLanguagePayload(isEn.value)
  itemExportAbortController?.abort()
  itemExportAbortController = new AbortController()
  const { signal } = itemExportAbortController
  try {
    itemExportLoading.value = true
    const blobData = await exportItemSku(
      {
        ...query,
        ...exportLanguage,
        exportColumns,
        includeImages: includeImages && fieldVisible('image')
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
      proxy?.$modal.msgError(rspObj?.msg || tr('导出失败'))
      return
    }
    const excelData = await prepareLanguageXlsx(blobData, isEn.value)
    downloadXlsx(excelData, fileName || itemExportDefaultFileName.value)
    itemExportDialogVisible.value = false
  } catch (e) {
    if (isItemExportAborted(e) || signal.aborted) {
      proxy?.$modal.msgWarning(tr('已取消导出'))
      return
    }
    proxy?.$modal.msgError(e?.message || tr('导出失败'))
  } finally {
    itemExportLoading.value = false
  }
}

const IMPORT_STATUS_LABELS = {
  0: '待处理',
  1: '处理中',
  2: '成功',
  3: '部分成功',
  4: '失败'
}

function importStatusLabel(status) {
  return tr(IMPORT_STATUS_LABELS[Number(status ?? 0)] || '待处理')
}

function importStatusType(status) {
  const value = Number(status ?? 0)
  if (value === 2) return 'success'
  if (value === 3) return 'warning'
  if (value === 4) return 'danger'
  if (value === 1) return 'primary'
  return 'info'
}

function formatImportError(message) {
  if (!message) return ''
  let text = String(message).trim()
  while (/^[A-Za-z_$][\w$.]*(?:Exception)?:\s*/.test(text)) {
    const next = text.replace(/^[A-Za-z_$][\w$.]*(?:Exception)?:\s*/, '')
    if (next === text) break
    text = next
  }
  text = text.replace(/\/tmp\/\S+/g, '').replace(/[A-Za-z]:\\[^\s,]+/gi, '')

  const lower = text.toLowerCase()
  if (lower.includes('no space left on device')) {
    return '服务器临时目录磁盘空间不足，请清理临时文件或联系管理员后重试'
  }
  if (lower.includes('error reading png metadata') || lower.includes('error reading png')) {
    return 'PNG 图片无法读取，文件可能已损坏或格式不兼容，请重新导出后重试'
  }
  if (lower.includes('no suitable imagereader')) {
    return '无法识别图片格式，请确认文件为 JPG/PNG 且未损坏'
  }
  if (lower.includes('not a png file') || lower.includes('invalid png') || lower.includes('bad png signature')) {
    return 'PNG 文件格式无效或已损坏，请重新导出后重试'
  }

  if (text.includes('->')) {
    const reasonIdx = text.lastIndexOf(': ')
    if (reasonIdx >= 0) {
      const tail = text.slice(reasonIdx + 2).trim()
      if (tail && !tail.includes('/')) {
        const mapped = formatImportError(tail)
        if (mapped !== tail) return mapped
        return tail
      }
    }
  }

  text = text.replace(/\s{2,}/g, ' ').trim()
  return text || String(message).trim()
}

function openImportDialog() {
  importDialog.guide = false
  importDialog.visible = true
  nextTick(() => clearImportFiles())
}

function resetImportUploadProgress() {
  importDialog.uploadProgress = 0
}

function formatImportFileSize(size) {
  const bytes = Number(size || 0)
  if (bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  const digits = unitIndex === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2
  return `${value.toFixed(digits)} ${units[unitIndex]}`
}

function clearImportFiles() {
  importDialog.excelFile = null
  importDialog.zipFile = null
  resetImportUploadProgress()
  importExcelUploadRef.value?.clearFiles?.()
  importZipUploadRef.value?.clearFiles?.()
}

async function handleDownloadImportTemplate() {
  const data = await downloadItemImportTemplate({
    headers: getExportLanguageHeaders(isEn.value)
  })
  const isBlob = blobValidate(data)
  if (!isBlob) {
    const resText = await data.text()
    const rspObj = JSON.parse(resText)
    proxy?.$modal.msgError(rspObj?.msg || tr('下载失败'))
    return
  }
  saveAs(new Blob([data]), isEn.value ? 'Item Import Template.xlsx' : '商品导入模板.xlsx')
}

function handleImportExcelChange(uploadFile) {
  const file = uploadFile?.raw
  if (!file) return
  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    proxy?.$modal.msgError(tr('请选择xlsx格式Excel文件'))
    importDialog.excelFile = null
    importExcelUploadRef.value?.clearFiles?.()
    return
  }
  if (file.size > MAX_IMPORT_EXCEL_SIZE_BYTES) {
    proxy?.$modal.msgError(tr('Excel文件不能超过 100MB'))
    importDialog.excelFile = null
    importExcelUploadRef.value?.clearFiles?.()
    return
  }
  importDialog.excelFile = file
}

function handleImportExcelRemove() {
  importDialog.excelFile = null
}

function handleImportExcelExceed(files) {
  importExcelUploadRef.value?.clearFiles?.()
  const file = files[0]
  if (file) {
    importExcelUploadRef.value?.handleStart?.(file)
  }
}

function handleImportZipChange(uploadFile) {
  const file = uploadFile?.raw
  if (!file) return
  if (!file.name.toLowerCase().endsWith('.zip')) {
    proxy?.$modal.msgError(tr('请选择zip压缩包'))
    importDialog.zipFile = null
    importZipUploadRef.value?.clearFiles?.()
    return
  }
  if (file.size > MAX_IMPORT_ZIP_SIZE_BYTES) {
    proxy?.$modal.msgError(tr('图片Zip包不能超过 10GB'))
    importDialog.zipFile = null
    importZipUploadRef.value?.clearFiles?.()
    return
  }
  importDialog.zipFile = file
}

function handleImportZipRemove() {
  importDialog.zipFile = null
}

function handleImportZipExceed(files) {
  importZipUploadRef.value?.clearFiles?.()
  const file = files[0]
  if (file) {
    importZipUploadRef.value?.handleStart?.(file)
  }
}

async function submitImportDialog() {
  if (!importDialog.excelFile) {
    proxy?.$modal.msgWarning(tr('请选择Excel文件'))
    return
  }
  if (!importDialog.zipFile) {
    proxy?.$modal.msgWarning(tr('请选择图片Zip包'))
    return
  }
  importDialog.loading = true
  resetImportUploadProgress()
  try {
    await importItemsByExcel(importDialog.excelFile, importDialog.zipFile, {
      onUploadProgress: (event) => {
        if (event.total > 0) {
          importDialog.uploadProgress = Math.min(99, Math.round((event.loaded * 100) / event.total))
          return
        }
        if (event.loaded > 0 && importDialog.uploadProgress < 95) {
          importDialog.uploadProgress += 1
        }
      }
    })
    importDialog.uploadProgress = 100
    proxy?.$modal.msgSuccess(tr('导入任务已提交'))
    importDialog.visible = false
    openImportLogDialog()
  } finally {
    importDialog.loading = false
    resetImportUploadProgress()
  }
}

async function openImportLogDialog() {
  importLogDialog.visible = true
  importLogQuery.pageNum = 1
  await loadImportTasks()
}

async function loadImportTasks() {
  importLogDialog.loading = true
  try {
    const res = await listItemImportTasks(importLogQuery)
    importTasks.value = res.rows || []
    importTaskTotal.value = res.total || 0
  } finally {
    importLogDialog.loading = false
  }
}

async function openImportDetail(row) {
  importDetailDialog.taskId = row.id
  importDetailDialog.visible = true
  importDetailQuery.pageNum = 1
  await loadImportDetails()
}

async function loadImportDetails() {
  if (!importDetailDialog.taskId) return
  importDetailDialog.loading = true
  try {
    const res = await listItemImportDetails(importDetailDialog.taskId, importDetailQuery)
    importDetails.value = res.rows || []
    importDetailTotal.value = res.total || 0
  } finally {
    importDetailDialog.loading = false
  }
}
/** 下载条形码 */
const downloadBarcode = (row) => {
  JSBarcode(barcode.value, row.barcode, {
    format: "CODE128",
    displayValue: true
  })
  const canvas = barcode.value
  //创建a标签
  let a = document.createElement('a')
  //设置下载文件的名字
  a.download = row.barcode
  a.href = canvas.toDataURL("image/png")
  a.click()
}
/** 下载二维码 */
const downloadQrcode = async (row) => {
  qrcode.value = await Qrcode.toDataURL(row.barcode)
  //创建a标签
  let a = document.createElement('a')
  //获取二维码的url并赋值为a.href
  a.href = qrcode.value
  //设置下载文件的名字
  a.download = row.barcode
  //点击事件，相当于下载
  a.click()
  //提示信息
  // this.$message.warn('下载中，请稍后...')
}
onMounted(async () => {
  await inventoryView.load()
  initSupplierData();
  nextTick(() => {
    applyRouteSkuFilter()
    getList();
    if (route.query.openDrawer) {
      handleAdd()
    }
  })
  Promise.all([
    initItemCategoryDataIfNeeded(),
    initItemBrandDataIfNeeded()
  ]).catch(() => {})
});

onActivated(() => {
  if (applyRouteSkuFilter()) getList()
})
</script>
<style>
.item-import-window .el-dialog__body {
  word-break: normal;
  padding-top: 12px;
  padding-bottom: 16px;
  max-height: 68vh;
  overflow: auto;
}

.import-dialog__intro {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--el-color-primary-light-9);
  color: var(--el-text-color-regular);
  padding: 10px 14px;
  line-height: 1.6;
  border-radius: var(--el-border-radius-base);
}

.import-dialog__intro .el-button {
  flex-shrink: 0;
  color: var(--el-color-primary-dark-2);
}

.import-dialog__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}

.import-upload-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-top: 20px;
}

.import-upload-card {
  min-width: 0;
}

.import-upload-card__label {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.import-upload-card__caption {
  margin: 4px 0 10px;
  line-height: 1.5;
  font-size: 13px;
  color: var(--el-text-color-regular);
}

.import-upload-card--selected .import-upload-card__label {
  color: var(--el-color-success);
}

.import-upload-drop {
  width: 100%;
}

.import-upload-drop :deep(.el-upload) {
  width: 100%;
}

.import-upload-drop :deep(.el-upload-dragger) {
  width: 100%;
  height: 148px;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.import-upload-drop--selected :deep(.el-upload-dragger) {
  border-color: var(--el-color-success-light-5);
  background: var(--el-color-success-light-9);
}

.import-upload-drop__icon {
  font-size: 40px;
  color: #c0c4cc;
  margin-bottom: 8px;
}

.import-upload-drop__icon--success {
  color: var(--el-color-success);
}

.import-upload-drop__filename {
  max-width: 100%;
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  color: #303133;
  text-align: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.import-upload-drop__meta {
  margin-top: 4px;
  font-size: 12px;
  line-height: 18px;
  color: #909399;
}

.import-upload-drop__hint {
  margin-top: 6px;
  font-size: 12px;
  line-height: 18px;
  color: var(--el-color-primary);
}

.import-upload-progress {
  margin-top: 20px;
  padding: 14px 16px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #fafafa;
}

.import-upload-progress__label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 500;
  color: #606266;
}

.import-upload-progress__tip {
  margin-top: 8px;
  font-size: 12px;
  line-height: 18px;
  color: #909399;
}

.import-upload-drop__text {
  font-size: 13px;
  line-height: 20px;
  color: #606266;
  text-align: center;
}

.import-upload-drop__text em {
  color: var(--el-color-primary);
  font-style: normal;
}

.import-upload-drop__tip {
  margin-top: 6px;
  font-size: 12px;
  line-height: 18px;
  color: #909399;
  text-align: center;
}

.import-log-dialog__body,
.import-detail-dialog__body {
  padding: 0 16px 8px;
  overflow-x: hidden;
}

.import-log-dialog .el-dialog__body,
.import-detail-dialog .el-dialog__body {
  padding-top: 10px;
  padding-bottom: 16px;
  overflow-x: hidden;
}

.import-dialog-pagination {
  width: 100%;
  box-sizing: border-box;
  padding: 14px 12px 6px;
  margin-top: 4px;
  border-top: 1px solid #ebeef5;
}

.import-dialog-pagination .pagination-container {
  position: static !important;
  height: auto !important;
  width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  background: transparent !important;
}

.import-dialog-pagination .pagination-container .el-pagination {
  position: static !important;
  right: auto !important;
  left: auto !important;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}

.import-error-text {
  display: inline-block;
  max-width: 100%;
  line-height: 1.5;
  word-break: break-word;
  vertical-align: middle;
}

@media (max-width: 560px) {
  .import-upload-grid {
    grid-template-columns: 1fr;
  }
}

.import-dialog-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.item-content-layout {
  display: flex;
  align-items: flex-start;
  gap: 0;
  width: 100%;
}

.item-list-panel__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.item-list-panel {
  flex: 1 1 auto;
  min-width: 0;
  position: relative;
  padding-left: 0;
}

.item-list-title-wrap {
  min-width: 0;
  display: inline-flex;
  align-items: center;
  gap: 12px;
}

.item-list-title {
  font-size: 18px;
  line-height: 32px;
  white-space: nowrap;
}

.item-list-expand-btn {
  width: 32px;
  height: 32px;
  padding: 0;
  color: #606266;
  border-color: #dcdfe6;
}

.item-list-expand-btn:hover {
  color: var(--el-color-primary);
  border-color: var(--el-color-primary-light-5);
  background: var(--el-color-primary-light-9);
}

.item-list-expand-btn :deep(.el-icon),
.item-list-expand-btn .el-icon {
  margin: 0;
  font-size: 16px;
}

.el-table .my-cell {
  vertical-align: top
}

.el-table__empty-text {
  width: 100%;
}
.item-main-image {
  width: 72px;
  height: 72px;
  border-radius: 6px;
  display: inline-block;
}

.item-image-upload {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
}
.item-image-upload .image-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.item-image-upload .image-item {
  position: relative;
  width: 100px;
  height: 100px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  overflow: hidden;
}
.item-image-upload .image-item .thumb {
  width: 100%;
  height: 100%;
  display: block;
}
.item-image-upload .image-item .main-tag {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(64, 158, 255, 0.9);
  color: #fff;
  font-size: 12px;
  text-align: center;
  padding: 2px 0;
}
.item-image-upload .image-item .btn-remove {
  position: absolute;
  top: 2px;
  right: 2px;
  padding: 2px;
  min-height: 0;
  background: rgba(0,0,0,0.5);
  color: #fff;
  border-radius: 4px;
}
.item-image-upload .image-item .btn-retry {
  position: absolute;
  left: 2px;
  top: 2px;
  padding: 2px 4px;
  min-height: 0;
  background: rgba(230, 162, 60, 0.95);
  color: #fff;
  border-radius: 4px;
}
.item-image-upload .image-item .status-tag {
  position: absolute;
  left: 0;
  top: 0;
  padding: 2px 6px;
  font-size: 12px;
  line-height: 16px;
  color: #fff;
  border-bottom-right-radius: 6px;
}
.item-image-upload .image-item .status-uploading {
  background: rgba(64, 158, 255, 0.95);
}
.item-image-upload .image-item .status-failed {
  background: rgba(245, 108, 108, 0.95);
}
.item-image-upload .upload-unified {
  width: 280px;
}
.item-image-upload .upload-unified :deep(.el-upload-dragger) {
  width: 280px;
  height: 126px;
  padding: 8px 10px;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}
.item-image-upload .upload-unified .avatar-uploader-icon {
  margin-bottom: 4px;
}
.item-image-upload .upload-unified .upload-main-text {
  font-size: 13px;
  line-height: 18px;
  color: #606266;
}
.item-image-upload .upload-unified .upload-tip-text {
  margin-top: 6px;
  font-size: 12px;
  line-height: 17px;
  color: #909399;
}
.item-image-upload .upload-state-tip {
  width: 100%;
  margin-top: 6px;
  color: #e6a23c;
  font-size: 12px;
}
.item-image-upload .image-rule-tip {
  width: 100%;
  margin-top: 8px;
  color: #f56c6c;
  font-size: 13px;
  line-height: 20px;
}

.mt8 { margin-top: 8px; }
.accessory-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.accessory-tag {
  cursor: pointer;
}
.accessory-tag:hover {
  opacity: 0.85;
}

.item-name-with-tag {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.item-name-with-tag .item-name-input { flex: 1; }
.item-name-with-tag .name-tag-btn {
  flex-shrink: 0;
  padding: 0 8px;
}
.item-name-with-tag .name-tag-btn-text { margin-left: 4px; }

.query-price-range {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.query-price-range :deep(.el-input-number) {
  flex: 1;
}
.query-price-range-separator {
  color: #606266;
  flex-shrink: 0;
}

.image-select :deep(.el-input__wrapper) {
  min-height: 42px;
  border-radius: 8px;
}
.image-select :deep(.el-input__inner) {
  height: 42px;
  line-height: 42px;
  font-weight: 600;
  color: #1f2937;
}
.image-select :deep(.el-input__prefix) {
  display: flex;
  align-items: center;
  left: 8px;
}
.image-select-prefix {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  overflow: hidden;
  background: #f2f5f8;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.image-select-prefix img,
.image-select-empty {
  width: 100%;
  height: 100%;
  display: block;
}
.image-select-prefix img {
  object-fit: cover;
}
.image-select-empty {
  border: 1px dashed #dcdfe6;
  background: linear-gradient(135deg, #f8fafc, #eef2f7);
}
.image-select-popper.el-popper {
  border-radius: 10px;
  overflow: hidden;
}
.image-select-popper .el-select-dropdown {
  border-radius: 10px;
}
.image-select-popper .el-select-dropdown__wrap {
  max-height: 360px;
}
.image-select-popper .el-select-dropdown__item {
  height: auto;
  min-height: 0;
  padding: 0;
  line-height: normal;
  color: #1f2937;
}
.image-select-popper .el-select-dropdown__item.hover,
.image-select-popper .el-select-dropdown__item:hover {
  background: transparent;
}
.image-select-popper .el-select-dropdown__item.selected {
  color: #1f2937;
  font-weight: 400;
}
.image-option {
  min-height: 68px;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  gap: 14px;
  transition: background-color 0.16s ease;
}
.image-select-popper .el-select-dropdown__item.hover .image-option,
.image-option:hover {
  background: #f3f6fb;
}
.image-option.is-selected {
  background: #f6f8fb;
}
.image-option-thumb {
  width: 46px;
  height: 46px;
  border-radius: 8px;
  overflow: hidden;
  background: #f2f5f8;
  flex: 0 0 46px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.image-option-thumb img,
.image-option-empty {
  width: 100%;
  height: 100%;
  display: block;
}
.image-option-thumb img {
  object-fit: cover;
}
.image-option-empty {
  border: 1px dashed #dcdfe6;
  background: linear-gradient(135deg, #f8fafc, #eef2f7);
}
.image-option-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}
.image-option-check {
  flex: 0 0 auto;
  margin-left: 8px;
  font-size: 18px;
  color: #111827;
}

.name-tag-drawer .name-tag-add {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.name-tag-drawer .name-tag-add .el-input { flex: 1; }
.name-tag-drawer .name-tag-tip {
  font-size: 12px; color: #909399; margin-bottom: 12px;
}
.name-tag-drawer .name-tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.name-tag-drawer .name-tag-item {
  cursor: pointer;
}
.name-tag-drawer .name-tag-item:hover { opacity: 0.85; }
.name-tag-drawer .name-tag-empty {
  font-size: 13px; color: #909399;
}

.item-page.is-en .el-form-item__label {
  white-space: nowrap;
}

.item-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

  .item-page .action-btn {
    min-width: 96px;
  }

.inch-field {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.inch-field .el-input-number {
  flex: 1;
}
.inch-unit {
  flex: 0 0 auto;
  color: #606266;
  white-space: nowrap;
}

.item-page.is-en .action-btn {
  min-width: 110px;
}

@media (max-width: 768px) {
  .item-list-panel__header {
    flex-direction: column;
    align-items: stretch;
  }

  .item-toolbar-actions {
    flex-wrap: wrap;
  }
}

</style>
