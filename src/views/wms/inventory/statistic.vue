<template>
  <div class="app-container inventory-statistic-page" :class="{ 'is-en': isEn }">
    <el-card>
      <el-form
        :model="queryParams"
        ref="queryRef"
        :label-width="isEn ? '168px' : '90px'"
        class="statistic-query-form mt12"
        @submit.prevent="handleQuery"
      >
        <el-row :gutter="16">
          <el-col :xs="24" :sm="12">
            <el-form-item :label="tr('维度')" prop="itemId">
              <el-radio-group v-model="queryType" size="default" @change="handleSortTypeChange">
                <el-radio-button label="item">{{ tr('商品') }}</el-radio-button>
                <el-radio-button label="warehouse">{{ tr('仓库') }}</el-radio-button>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :xs="24" :sm="24" :md="snapshotDateColSpan" :lg="snapshotDateColSpan">
            <el-form-item :label="tr('库存日期')" prop="snapshotDate">
              <el-date-picker
                v-model="queryParams.snapshotDate"
                type="date"
                format="MM/DD/YYYY"
                value-format="YYYY-MM-DD"
                :placeholder="snapshotDatePlaceholder"
                :disabled-date="disableFutureSnapshotDate"
                :editable="true"
                clearable
                style="width: 100%"
                @change="handleSnapshotDateChange"
              />
            </el-form-item>
          </el-col>
          <el-col v-if="showField('supplier') && !isSupplierUser" :xs="24" :sm="24" :md="supplierFilterColSpan" :lg="supplierFilterColSpan">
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
                <el-option v-for="s in supplierOptions" :key="s.id" :label="s.supplierName" :value="s.id" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item :label="tr('仓库')" prop="warehouseId">
              <WarehouseLocationSelect v-model="queryParams.warehouseId" clearable include-inactive filter-mode />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item :label="tr('商品名称')" prop="itemName">
              <el-input v-model="queryParams.itemName" clearable :placeholder="tr('商品名称')" @keyup.enter="handleQuery"></el-input>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item :label="tr('SKU编号')" prop="skuCode">
              <el-input v-model="queryParams.skuCode" clearable :placeholder="tr('SKU编号')" @keyup.enter="handleQuery"></el-input>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item v-if="showField('category')" :label="tr('商品分类')" prop="itemCategory">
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
        </el-row>
        <el-row :gutter="16">
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item v-if="showField('brand')" :label="tr('商品品牌')" prop="itemBrand">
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
                  :key="item.id"
                  :label="item.brandName"
                  :value="item.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item v-if="showField('condition')" :label="tr('成色')" prop="itemCondition">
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
            <el-form-item v-if="showField('year')" :label="tr('年份')" prop="year">
              <el-input-number v-model="queryParams.year" :min="0" :max="9999" :controls="false" style="width: 100%" @keyup.enter="handleQuery" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item v-if="showField('authAgency')" :label="tr('鉴定机构')" prop="authAgency">
              <el-select
                v-model="queryParams.authAgency"
                multiple
                clearable
                style="width: 100%"
                :placeholder="tr('可多选')"
              >
                <el-option v-for="opt in AUTH_AGENCY_OPTIONS" :key="opt" :label="opt" :value="opt" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item v-if="showField('quantity')" :label="tr('数量')" prop="defaultQty">
              <el-input-number v-model="queryParams.defaultQty" :min="0" :controls="false" style="width: 100%" @keyup.enter="handleQuery" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item v-if="showField('turnoverDays')" :label="tr('周转天数')" prop="turnoverDaysMin">
              <el-input-number
                v-model="queryParams.turnoverDaysMin"
                :min="0"
                :precision="0"
                :controls="false"
                :placeholder="tr('最小周转天数')"
                style="width: 100%"
                @keyup.enter="handleQuery"
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item v-if="showField('cared')" :label="tr('已护理')" prop="cared">
              <el-switch v-model="queryParams.cared" active-text="Yes" inactive-text="No" :active-value="true" :inactive-value="false" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12" :md="6" :lg="6">
            <el-form-item :label="tr('采购人')" prop="consignInfo">
              <el-autocomplete
                v-model="queryParams.consignInfo"
                class="purchaser-search"
                clearable
                trigger-on-focus
                :fetch-suggestions="suggestPurchasers"
                :placeholder="tr('请输入采购人')"
                style="width: 100%"
                @keyup.enter="handleQuery"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :xs="24" :sm="24" :md="priceFilterColSpan" :lg="priceFilterColSpan">
            <el-form-item :label="tr('\u521b\u5efa\u65f6\u95f4')" prop="createTimeRange">
              <el-date-picker
                v-model="queryParams.createTimeRange"
                type="datetimerange"
                :range-separator="tr('至')"
                format="MM/DD/YYYY HH:mm:ss"
                value-format="YYYY-MM-DD HH:mm:ss"
                :default-time="defaultTime"
                :start-placeholder="tr('开始时间')"
                :end-placeholder="tr('结束时间')"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col v-if="showField('receipt')" :xs="24" :sm="24" :md="priceFilterColSpan" :lg="priceFilterColSpan">
            <el-form-item :label="tr('首次入库时间')" :label-width="isEn ? '168px' : '110px'" prop="firstActualReceiptTimeRange">
              <el-date-picker
                v-model="queryParams.firstActualReceiptTimeRange"
                type="datetimerange"
                :range-separator="tr('至')"
                format="MM/DD/YYYY HH:mm:ss"
                value-format="YYYY-MM-DD HH:mm:ss"
                :default-time="defaultTime"
                :start-placeholder="tr('开始时间')"
                :end-placeholder="tr('结束时间')"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="24" :md="priceFilterColSpan" :lg="priceFilterColSpan">
            <el-form-item v-if="showField('receipt')" :label="tr('本库位首次入库时间')" :label-width="isEn ? '210px' : '145px'" prop="receiptTimeRange">
              <el-date-picker
                v-model="queryParams.receiptTimeRange"
                type="datetimerange"
                :range-separator="tr('\u81f3')"
                format="MM/DD/YYYY HH:mm:ss"
                value-format="YYYY-MM-DD HH:mm:ss"
                :default-time="defaultTime"
                :start-placeholder="tr('\u5f00\u59cb\u65f6\u95f4')"
                :end-placeholder="tr('\u7ed3\u675f\u65f6\u95f4')"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row v-if="showCost || showSelling" :gutter="16" class="query-price-row">
          <el-col :xs="24" :sm="24" :md="priceFilterColSpan" :lg="priceFilterColSpan" v-if="showCost">
            <el-form-item :label="tr('成本价')">
              <div class="query-price-range">
                <el-form-item prop="costPriceMin" class="query-price-range-item">
                  <el-input-number v-model="queryParams.costPriceMin" :min="0" :precision="2" :controls="false" :placeholder="tr('最低')" style="width: 100%" @keyup.enter="handleQuery" />
                </el-form-item>
                <span class="query-price-range-separator">{{ tr('至') }}</span>
                <el-form-item prop="costPriceMax" class="query-price-range-item">
                  <el-input-number v-model="queryParams.costPriceMax" :min="0" :precision="2" :controls="false" :placeholder="tr('最高')" style="width: 100%" @keyup.enter="handleQuery" />
                </el-form-item>
              </div>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="24" :md="priceFilterColSpan" :lg="priceFilterColSpan" v-if="showSelling">
            <el-form-item :label="tr('\u9500\u552e\u4ef7')">
              <div class="query-price-range">
                <el-form-item prop="sellingPriceMin" class="query-price-range-item">
                  <el-input-number v-model="queryParams.sellingPriceMin" :min="0" :precision="2" :controls="false" :placeholder="tr('最低')" style="width: 100%" @keyup.enter="handleQuery" />
                </el-form-item>
                <span class="query-price-range-separator">{{ tr('至') }}</span>
                <el-form-item prop="sellingPriceMax" class="query-price-range-item">
                  <el-input-number v-model="queryParams.sellingPriceMax" :min="0" :precision="2" :controls="false" :placeholder="tr('最高')" style="width: 100%" @keyup.enter="handleQuery" />
                </el-form-item>
              </div>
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
      <div class="table-toolbar mb8">
        <div class="toolbar-left">
          <span class="page-title">{{ tr('库存统计') }}</span>
          <el-tooltip :content="tr('按当前列表筛选条件统计，每个 SKU 只计一次')" placement="top">
            <span class="sku-count-label ml10" tabindex="0">{{ tr('共计 {count} 条 SKU').replace('{count}', inventorySkuCountDisplay) }}</span>
          </el-tooltip>
          <el-tag v-if="queryParams.snapshotDate" class="ml10" type="info">
            {{ tr('日终库存快照') }}：{{ queryParams.snapshotDate }}
          </el-tag>
        </div>
        <div class="toolbar-right">
          <div class="toolbar-filters-summary">
            <div v-if="showCost || showField('stockQuantity')" class="inventory-summary">
              <template v-if="showCost">
                <span class="inventory-summary-label">{{ tr('库存总金额') }}：</span>
                <span class="inventory-summary-value">{{ inventorySummaryAmountDisplay }}</span>
              </template>
              <span v-if="showCost && showField('stockQuantity')" class="inventory-summary-separator">|</span>
              <template v-if="showField('stockQuantity')">
                <span class="inventory-summary-label">{{ tr('库存总件数') }}：</span>
                <span class="inventory-summary-value">{{ inventorySummaryQuantityDisplay }}{{ inventorySummaryQuantity === null ? '' : tr('件') }}</span>
              </template>
              <el-tooltip :content="tr('按当前筛选条件统计现有库存；选择历史日期时统计该日日终库存。金额按库位平均入库成本计算。')" placement="top" effect="dark">
                <el-icon class="inventory-summary-info" tabindex="0" :aria-label="tr('按当前筛选条件统计现有库存；选择历史日期时统计该日日终库存。金额按库位平均入库成本计算。')"><InfoFilled /></el-icon>
              </el-tooltip>
            </div>
            <el-checkbox v-model="filterNonZero" :label="tr('只查无库存商品')" size="large" @change="handleChangeFilterNonZero"/>
            <el-checkbox v-model="filterable" :label="tr('只查有库存商品')" size="large" @change="handleChangeFilterZero"/>
          </div>
          <el-button
            :type="batchMode ? 'warning' : 'default'"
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
          <el-button v-if="canImportInventory && !inventoryView.state.restricted" @click="inventoryImportVisible=true">{{ tr('导入库存') }}</el-button>
          <el-button
            @click="openExportTaskDialog"
          >
            {{ tr('导出记录') }}
          </el-button>
        </div>
      </div>

      <!-- 批量操作栏 -->
      <div v-if="batchMode" class="batch-action-bar">
        <div class="batch-action-left">
          <el-icon class="batch-action-icon"><Select /></el-icon>
          <span class="batch-action-info">
            {{
              isAllFilteredSelected
                ? tr('已选择全部 {count} 个商品').replace('{count}', selectedRows.length)
                : tr('已选择 {count} 个商品').replace('{count}', selectedRows.length)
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
            @click="clearInventorySelection"
          >
            {{ tr('取消全选') }}
          </el-button>
        </div>
        <div class="batch-action-right">
          <el-button
            type="primary"
            icon="Download"
            :loading="batchExportExcelLoading"
            :disabled="selectedRows.length === 0"
            @click="handleBatchExportExcel"
          >
            {{ tr('批量导出为Excel') }}
          </el-button>
          <el-button
            type="primary"
            icon="Printer"
            :loading="batchExportPdfLoading"
            :disabled="selectedRows.length === 0"
            @click="handleBatchExportPdf"
          >
            {{ tr('批量导出为PDF') }}
          </el-button>
          <el-divider direction="vertical" />
          <el-button
            v-if="!inventoryView.state.restricted"
            type="success"
            icon="Upload"
            :disabled="selectedRows.length === 0 || !!queryParams.snapshotDate"
            :title="queryParams.snapshotDate ? tr('历史快照不可用于批量上架') : ''"
            @click="handleBatchPublish"
          >
            {{ tr('批量上架') }}
          </el-button>
        </div>
      </div>

      <el-table
        ref="tableRef"
        :data="inventoryList"
        :row-key="getInventorySelectionKey"
        border
        :span-method="spanMethod"
        cell-class-name="vertical-top-cell"
        v-loading="loading"
        :empty-text="tr('暂无库存')"
        class="statistic-table"
        :default-sort="{ prop: 'receiptTime', order: 'descending' }"
        @sort-change="handleColumnSortChange"
        @selection-change="handleSelectionChange"
      >
        <el-table-column v-if="batchMode" type="selection" width="50" align="center" fixed="left" reserve-selection />
        <el-table-column :label="tr('操作')" :width="isEn ? 132 : 110" align="center" fixed="left">
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              icon="View"
              :disabled="!row.skuId"
              @click="openDetailDrawer(row)"
            >
              {{ tr('详细信息') }}
            </el-button>
          </template>
        </el-table-column>

        <!-- ========== 仓库维度列 ========== -->
        <template v-if="queryType === 'warehouse'">
          <el-table-column :label="tr('仓库')" prop="warehouseGroupKey" min-width="240" align="center" show-overflow-tooltip>
            <template #default="{ row }">
              <div>
                <strong v-if="warehouseRoomLabel(row)" class="warehouse-location__room">{{ warehouseRoomLabel(row) }}</strong>{{ warehouseNameRest(row) }}
              </div>
              <div>{{ tr('一级仓库商品总数') }}：{{ getWarehouseSummaryQuantity(row) }}</div>
              <div v-if="showCost">{{ tr('一级仓库商品总价') }}：{{ formatMoney(getWarehouseSummaryAmount(row)) }}</div>
            </template>
          </el-table-column>
          <el-table-column :label="tr('商品名称')" prop="warehouseItemGroupKey" min-width="480" align="center" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="copyable-cell">
                <span class="copyable-text">{{ getItemName(row) }}</span>
                <el-button
                  v-if="canCopyText(getItemName(row))"
                  v-copyText="getItemName(row)"
                  v-copyText:callback="copyTextSuccess"
                  class="copy-btn"
                  link
                  type="primary"
                  icon="DocumentCopy"
                  :title="tr('复制')"
                />
              </span>
            </template>
          </el-table-column>
          <el-table-column v-if="showField('image')" :label="tr('商品图片')" width="110" align="center">
            <template #default="{ row }">
              <el-image
                v-if="getItemImage(row)"
                :src="getItemImage(row)"
                fit="cover"
                class="item-main-image"
                :preview-src-list="[getItemImage(row)]"
                preview-teleported
                :hide-on-click-modal="true"
                @show="setPreviewImageContext([{ url: getItemImage(row) }], 0, getPreviewImageTitle(row))"
                @switch="setPreviewImageIndex"
              >
                <template #viewer>
                  <div class="inventory-preview-actions">
                    <button class="inventory-preview-action" type="button" :title="tr('下载')" @click.stop="downloadCurrentPreviewImage">
                      <el-icon><Download /></el-icon>
                    </button>
                    <button class="inventory-preview-action" type="button" :title="tr('打印')" @click.stop="printCurrentPreviewImage">
                      <el-icon><Printer /></el-icon>
                    </button>
                  </div>
                </template>
                <template #error>
                  <div class="image-empty">{{ tr('暂无图片') }}</div>
                </template>
              </el-image>
              <div v-else class="image-empty">{{ tr('暂无图片') }}</div>
            </template>
          </el-table-column>
          <el-table-column :label="tr('SKU编号')" prop="skuCode" min-width="120" align="center" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="copyable-cell">
                <span class="copyable-text">{{ getSkuCode(row) }}</span>
                <el-button
                  v-if="canCopyText(getSkuCode(row))"
                  v-copyText="getSkuCode(row)"
                  v-copyText:callback="copyTextSuccess"
                  class="copy-btn"
                  link
                  type="primary"
                  icon="DocumentCopy"
                  :title="tr('复制')"
                />
              </span>
            </template>
          </el-table-column>
          <el-table-column v-if="showField('supplier') && !isSupplierUser" :label="tr('供应商')" :min-width="isEn ? 140 : 120" align="center" show-overflow-tooltip>
            <template #default="{ row }">{{ formatSupplierName(row) }}</template>
          </el-table-column>
        </template>

        <!-- ========== 商品维度列 ========== -->
        <template v-else>
          <el-table-column :label="tr('商品名称')" prop="itemGroupKey" min-width="480" align="center" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="copyable-cell">
                <span class="copyable-text">{{ getItemName(row) }}</span>
                <el-button
                  v-if="canCopyText(getItemName(row))"
                  v-copyText="getItemName(row)"
                  v-copyText:callback="copyTextSuccess"
                  class="copy-btn"
                  link
                  type="primary"
                  icon="DocumentCopy"
                  :title="tr('复制')"
                />
              </span>
            </template>
          </el-table-column>
          <el-table-column v-if="showField('image')" :label="tr('商品图片')" width="110" align="center">
            <template #default="{ row }">
              <el-image
                v-if="getItemImage(row)"
                :src="getItemImage(row)"
                fit="cover"
                class="item-main-image"
                :preview-src-list="[getItemImage(row)]"
                preview-teleported
                :hide-on-click-modal="true"
                @show="setPreviewImageContext([{ url: getItemImage(row) }], 0, getPreviewImageTitle(row))"
                @switch="setPreviewImageIndex"
              >
                <template #viewer>
                  <div class="inventory-preview-actions">
                    <button class="inventory-preview-action" type="button" :title="tr('下载')" @click.stop="downloadCurrentPreviewImage">
                      <el-icon><Download /></el-icon>
                    </button>
                    <button class="inventory-preview-action" type="button" :title="tr('打印')" @click.stop="printCurrentPreviewImage">
                      <el-icon><Printer /></el-icon>
                    </button>
                  </div>
                </template>
                <template #error>
                  <div class="image-empty">{{ tr('暂无图片') }}</div>
                </template>
              </el-image>
              <div v-else class="image-empty">{{ tr('暂无图片') }}</div>
            </template>
          </el-table-column>
          <el-table-column :label="tr('SKU编号')" prop="skuGroupKey" min-width="120" align="center" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="copyable-cell">
                <span class="copyable-text">{{ getSkuCode(row) }}</span>
                <el-button
                  v-if="canCopyText(getSkuCode(row))"
                  v-copyText="getSkuCode(row)"
                  v-copyText:callback="copyTextSuccess"
                  class="copy-btn"
                  link
                  type="primary"
                  icon="DocumentCopy"
                  :title="tr('复制')"
                />
              </span>
            </template>
          </el-table-column>
          <el-table-column :label="tr('仓库')" prop="skuWarehouseGroupKey" :min-width="isEn ? 112 : 80" align="center" show-overflow-tooltip>
            <template #default="{ row }">
              <strong v-if="warehouseRoomLabel(row)" class="warehouse-location__room">{{ warehouseRoomLabel(row) }}</strong>{{ warehouseNameRest(row) }}
            </template>
          </el-table-column>
          <el-table-column v-if="showField('supplier') && !isSupplierUser" :label="tr('供应商')" :min-width="isEn ? 140 : 120" align="center" show-overflow-tooltip>
            <template #default="{ row }">{{ formatSupplierName(row) }}</template>
          </el-table-column>
        </template>

        <!-- ========== 库存数量 ========== -->
        <el-table-column v-if="showField('stockQuantity')" :label="tr('库存数量')" prop="quantity" width="90" align="center">
          <template #default="{ row }">
            {{ Number(row.quantity) }}
          </template>
        </el-table-column>

        <!-- 全 SKU 首次实际入库，独立于本库位日期及周转字段展示权限。 -->
        <el-table-column v-if="showField('receipt')" :label="tr('首次入库时间')" prop="firstActualReceiptTime" :width="isEn ? 225 : 190" align="center" sortable="custom">
          <template #default="{ row }">
            {{ formatTime(row.firstActualReceiptTime) }}
          </template>
        </el-table-column>

        <!-- ========== 新增列：入库时间 ========== -->
        <el-table-column v-if="showField('receipt')" :label="tr('本库位首次入库时间')" prop="receiptTime" :width="isEn ? 245 : 190" align="center" sortable="custom">
          <template #default="{ row }">
            {{ formatTime(row.receiptTime) }}
          </template>
        </el-table-column>

        <!-- ========== 新增列：出库时间 ========== -->
        <el-table-column v-if="showField('shipment')" :label="tr('本库位最后出库时间')" prop="shipmentTime" :width="isEn ? 245 : 190" align="center" sortable="custom">
          <template #default="{ row }">
            <!-- 有出库历史但库存未清零时 shipmentTime 为 null，属于业务规则，显示 -- -->
            {{ formatTime(row.shipmentTime) }}
          </template>
        </el-table-column>

        <el-table-column v-if="showField('outboundPlatform')" :label="tr('出库平台')" prop="outboundPlatform" :width="isEn ? 165 : 120" align="center" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.outboundPlatform || '--' }}
          </template>
        </el-table-column>

        <!-- ========== 新增列：周转天数 ========== -->
        <el-table-column v-if="showField('turnoverDays')" :label="tr('周转天数')" prop="turnoverDays" :width="isEn ? 240 : 200" align="center" sortable="custom">
          <template #default="{ row }">
            <el-tooltip placement="top" effect="dark">
              <template #content>
                <div v-for="(line, index) in turnoverExplanation(row, tr)" :key="index">{{ line }}</div>
              </template>
              <span tabindex="0" :aria-label="turnoverExplanation(row, tr).join('；')" :class="{ 'turnover-days-alert': row.turnoverDays != null && isTurnoverDaysAlert(row.turnoverDays) }">{{ formatTurnoverDays(row, tr) }}</span>
            </el-tooltip>
          </template>
        </el-table-column>

        <!-- ========== 商品成本价 ========== -->
        <el-table-column v-if="showCost" :label="tr('成本价')" prop="costPrice" :width="isEn ? 165 : 135" align="center" sortable="custom">
          <template #header="{ column }">
            <span class="inventory-price-header">
              {{ column.label }}
              <el-tooltip :content="tr('该成本价是商品管理页面中的成本价')" placement="top" effect="dark">
                <el-icon class="inventory-price-info" tabindex="0" :aria-label="tr('该成本价是商品管理页面中的成本价')" @click.stop @keydown.stop><InfoFilled /></el-icon>
              </el-tooltip>
            </span>
          </template>
          <template #default="{ row }">
            {{ formatMoney(row.costPrice) }}
          </template>
        </el-table-column>

        <!-- ========== 商品销售价 ========== -->
        <el-table-column v-if="showSelling" :label="tr('销售价')" prop="sellingPrice" :width="isEn ? 178 : 135" align="center" sortable="custom">
          <template #header="{ column }">
            <span class="inventory-price-header">
              {{ column.label }}
              <el-tooltip :content="tr('该销售价是商品管理页面中的销售价')" placement="top" effect="dark">
                <el-icon class="inventory-price-info" tabindex="0" :aria-label="tr('该销售价是商品管理页面中的销售价')" @click.stop @keydown.stop><InfoFilled /></el-icon>
              </el-tooltip>
            </span>
          </template>
          <template #default="{ row }">
            {{ formatMoney(row.sellingPrice) }}
          </template>
        </el-table-column>

        <!-- ========== 新增列：利润 ========== -->
        <el-table-column v-if="showProfit" :label="tr('利润')" prop="totalProfit" width="110" align="center" sortable="custom">
          <template #default="{ row }">
            <!--
              totalProfit 语义：
              - 无出库时后端返回 0，显示 0.00
              - 有出库时显示历史累计利润
              - null 显示 --（兜底）
            -->
            <span :class="{ 'profit-margin-alert': isHighProfitMargin(row) }">{{ formatProfit(row.totalProfit) }}</span>
          </template>
        </el-table-column>
      </el-table>

      <el-row>
        <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum"
                    v-model:limit="queryParams.pageSize" @pagination="getList"/>
      </el-row>
    </el-card>

    <el-drawer
      v-model="detailDrawer.visible"
      size="60%"
      append-to-body
      class="inventory-detail-drawer"
      :class="{ 'is-en': isEn }"
    >
      <template #header>
        <div class="detail-drawer-header">
          <span>{{ tr('商品详细信息') }}</span>
          <el-button
            type="primary"
            plain
            icon="Download"
            :disabled="!detailItem && !detailSku"
            @click="exportDetailPdf"
          >
            {{ tr('导出为PDF') }}
          </el-button>
        </div>
      </template>
      <div v-loading="detailDrawer.loading" class="detail-drawer-body">
        <template v-if="detailItem || detailSku">
          <div class="detail-header">
            <div>
              <h2 class="detail-title" data-runtime-i18n-ignore="true">{{ displayValue(detailItem?.itemName) }}</h2>
              <div class="detail-subtitle" data-runtime-i18n-ignore="true">
                <span>SKU {{ displayValue(detailSku?.skuCode) }}</span>
                <span v-if="showField('brand') && getBrandName(detailItem)">·</span>
                <span v-if="showField('brand') && getBrandName(detailItem)">{{ getBrandName(detailItem) }}</span>
              </div>
            </div>
            <div class="condition-mark">
              <span>{{ tr('成色') }}</span>
              <strong>{{ maskDetail('condition', displayValue(detailItem?.itemCondition)) }}</strong>
            </div>
          </div>

          <div class="detail-field-grid">
            <div
              v-for="field in detailFieldList"
              :key="field.label"
              class="detail-field"
              :class="{ 'is-wide': field.wide, 'is-break': field.breakRow }"
            >
              <div class="detail-field-label">{{ field.label }}</div>
              <div class="detail-field-value" data-runtime-i18n-ignore="true">
                <div v-if="field.type === 'accessories' && accessoryList.length" class="accessory-list">
                  <el-tag v-for="tag in accessoryList" :key="tag" type="info" effect="plain">{{ tag }}</el-tag>
                </div>
                <span v-else>{{ field.value }}</span>
              </div>
            </div>
          </div>

          <div class="detail-image-section">
            <div class="detail-section-title">{{ tr('商品图片') }} ({{ detailImages.length }})</div>
            <div v-if="showField('image') && detailImages.length" class="detail-image-list">
              <div v-for="(img, idx) in detailImages" :key="img.id || idx" class="detail-image-card">
                <el-image
                  :src="img.thumbUrl || img.url"
                  :preview-src-list="detailImagePreviewList"
                  :initial-index="idx"
                  preview-teleported
                  :hide-on-click-modal="true"
                  fit="cover"
                  class="detail-image"
                  @show="setPreviewImageContext(detailImages, idx, getDetailPreviewImageTitle())"
                  @switch="setPreviewImageIndex"
                >
                  <template #viewer>
                    <div class="inventory-preview-actions">
                      <button class="inventory-preview-action" type="button" :title="tr('下载')" @click.stop="downloadCurrentPreviewImage">
                        <el-icon><Download /></el-icon>
                      </button>
                      <button class="inventory-preview-action" type="button" :title="tr('打印')" @click.stop="printCurrentPreviewImage">
                        <el-icon><Printer /></el-icon>
                      </button>
                    </div>
                  </template>
                </el-image>
              </div>
            </div>
            <div v-else class="detail-empty">{{ showField('image') ? tr('暂无图片') : '--' }}</div>
          </div>
        </template>
        <el-empty v-else :description="tr('暂无数据')" />
      </div>
    </el-drawer>

    <el-dialog v-model="inventoryImportVisible" :title="tr('导入库存')" width="600px" :close-on-click-modal="false">
      <el-alert :title="tr('导入按新增入库处理，不覆盖现有库存；房间留空时入库到一级仓库。')" type="info" :closable="false" />
      <el-button class="mt10" @click="proxy.download('wms/inventory/importTemplate',{},'inventory_import.xlsx')">{{ tr('下载库存模板') }}</el-button>
      <el-upload :http-request="uploadInventory" accept=".xlsx,.xls" :show-file-list="false" :disabled="inventoryImportBusy" class="mt10">
        <el-button type="primary" :loading="inventoryImportBusy">{{ tr('选择文件并导入') }}</el-button>
      </el-upload>
    </el-dialog>
    <el-dialog v-model="exportTaskDialogVisible" :title="tr('导出记录')" width="860px">
      <el-table :data="exportTaskList" v-loading="exportTaskListLoading" border>
        <el-table-column prop="fileName" :label="tr('文件名')" min-width="250">
          <template #default="{ row }">
            {{ row.fileName || (row.exportType === 'BATCH' ? tr('库存统计批量导出') : tr('库存统计')) }}
          </template>
        </el-table-column>
        <el-table-column prop="rowCount" :label="tr('数据量')" width="90" align="center">
          <template #default="{ row }">{{ row.rowCount ?? '--' }}</template>
        </el-table-column>
        <el-table-column :label="tr('状态')" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="exportTaskStatusType(row.status)">{{ exportTaskStatusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" :label="tr('创建时间')" width="170" />
        <el-table-column :label="tr('操作')" width="150" align="center" fixed="right">
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              :disabled="row.status !== EXPORT_TASK_STATUS_SUCCESS"
              @click="downloadCompletedExportTask(row)"
            >
              {{ tr('下载') }}
            </el-button>
            <el-button
              link
              type="danger"
              :loading="deletingExportTaskId === row.id"
              @click="deleteExportTaskRecord(row)"
            >
              {{ tr('删除') }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button :loading="exportTaskListLoading" @click="loadExportTaskList">{{ tr('刷新') }}</el-button>
        <el-button type="primary" @click="exportTaskDialogVisible = false">{{ tr('关闭') }}</el-button>
      </template>
    </el-dialog>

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

    <!-- 批量上架对话框 -->
    <PublishDialog ref="publishDialogRef" @success="getList" />
  </div>
</template>

<script setup name="Inventory">
import WarehouseLocationSelect from '@/components/WarehouseLocationSelect/index.vue'

import {
  importInventoryFile,
  deleteInventoryExportTask,
  downloadInventoryExportTask,
  getInventoryBoardSkuCount,
  getInventoryExportTask,
  listInventoryBoard,
  listInventoryExportTasks,
  listInventoryBoardWarehouseSummary,
  submitInventoryBoardBatchExportTask,
  submitInventoryBoardExportTask
} from '@/api/wms/inventory'
import { downloadItemImage, getItemImages } from '@/api/wms/item'
import { getCurrentSupplier, listSupplierNoPage } from '@/api/wms/supplier'
import { computed, getCurrentInstance, nextTick, onActivated, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getRowspanMethod } from '@/utils/getRowSpanMethod'
import { useWmsStore } from '@/store/modules/wms'
import useSettingsStore from '@/store/modules/settings'
import { translateByMap } from '@/locales/runtime-map'
import { useInventoryView } from '@/utils/inventoryView'
import { blobValidate } from '@/utils/ruoyi'
import { formatDateForQuery, formatDateTimeForQuery } from '@/utils/laTime'
import { formatBrandNames, parseBrandIdList } from '@/utils/itemBrand'
import { suggestPurchasers } from '@/utils/itemPurchaser'
import { itemDimensionFields } from '@/utils/itemDetailFields'
import { formatTurnoverDays, turnoverExplanation } from '@/utils/inventoryTurnover'
import PublishDialog from '@/views/wms/platform/listings/components/PublishDialog.vue'
import ItemExportOptionsDialog from '@/views/wms/components/ItemExportOptionsDialog.vue'
import {
  ITEM_CATALOG_EXPORT_COLUMNS,
  INVENTORY_EXTRA_EXPORT_COLUMNS,
  exportFieldVisible,
  visibleItemExportColumns,
  isItemExportAborted
} from '@/utils/itemExportColumns'
const route = useRoute()

const { proxy } = getCurrentInstance()
const settingsStore = useSettingsStore()
const isEn = computed(() => (settingsStore.language || 'zh-cn') === 'en')
const spanMethod = computed(() => getRowspanMethod(inventoryList.value, rowSpanArray.value))
const canViewSellingPrice = computed(() => proxy?.$auth?.hasPermi('wms:itemSellingPrice:view'))
const inventoryView = useInventoryView()
const showField = (key) => inventoryView.shows(key)
const canViewCostPrice = computed(() => proxy?.$auth?.hasPermi('wms:itemCostPrice:view'))
const showCost = computed(() => canViewCostPrice.value && showField('cost'))
const showSelling = computed(() => canViewSellingPrice.value && showField('selling'))
const showProfit = computed(() => showCost.value && showSelling.value && showField('profit') && !(inventoryView.state.restricted && Math.abs(Number(inventoryView.state.costFactor) - 1) > 0.0001))
const visiblePriceFilterCount = computed(() => Number(showCost.value) + Number(showSelling.value))
const priceFilterColSpan = computed(() => visiblePriceFilterCount.value === 0 ? 12 : visiblePriceFilterCount.value === 1 ? 8 : 6)
const supplierFilterColSpan = computed(() => Math.min(24, priceFilterColSpan.value * 2))
const snapshotDateColSpan = computed(() => {
  if (isSupplierUser.value) return 12
  return Math.max(6, 24 - supplierFilterColSpan.value)
})
const itemCategoryTreeSelectList = computed(() => useWmsStore().itemCategoryTreeList)
const AUTH_AGENCY_OPTIONS = ['Entrupy', 'Real Authentication', 'Legitmark', 'CheckCheck', 'N/A']
const ITEM_CONDITION_OPTIONS = ['S', 'A', 'B', 'C', 'D']
const defaultTime = [new Date(2000, 0, 1, 0, 0, 0), new Date(2000, 0, 1, 23, 59, 59)]

const canImportInventory = computed(() => proxy?.$auth?.hasPermi('wms:inventory:all') && proxy?.$auth?.hasPermi('wms:receipt:all'))
const inventoryImportVisible = ref(false), inventoryImportBusy = ref(false)
async function uploadInventory({ file }) {
  if (inventoryImportBusy.value) return
  await proxy.$modal.confirm(tr('确认按模板数量新增入库？重复导入会增加库存。'))
  inventoryImportBusy.value = true
  try {
    const result = await importInventoryFile(file)
    proxy.$modal.msgSuccess(tr('库存导入成功') + ' / ' + (result.data || []).length + tr('张入库单'))
    inventoryImportVisible.value = false
    handleQuery()
  } finally { inventoryImportBusy.value = false }
}
const inventoryList = ref([])
const loading = ref(true)
const exportLoading = ref(false)
const batchExportExcelLoading = ref(false)
const batchExportPdfLoading = ref(false)
const exportTaskDialogVisible = ref(false)
const exportTaskListLoading = ref(false)
const exportTaskList = ref([])
const deletingExportTaskId = ref(null)
const selectedRows = ref([])
const selectedRowMap = ref(new Map())
const selectAllLoading = ref(false)
const total = ref(0)
const isAllFilteredSelected = computed(() => total.value > 0 && selectedRows.value.length >= total.value)
const tableRef = ref(null)
let suppressInventorySelectionChange = false
const rowSpanArray = ref(['itemGroupKey', 'skuGroupKey', 'skuWarehouseGroupKey'])
const warehouseSummaryMap = ref(new Map())
const inventorySkuCount = ref(null)
const inventorySkuCountDisplay = computed(() => inventorySkuCount.value === null
  ? '--'
  : inventorySkuCount.value.toLocaleString('en-US'))
const inventorySummaryQuantity = ref(null)
const inventorySummaryAmount = ref(null)
const inventorySummaryQuantityDisplay = computed(() => inventorySummaryQuantity.value === null
  ? '--'
  : Number(inventorySummaryQuantity.value).toLocaleString('en-US'))
const inventorySummaryAmountDisplay = computed(() => formatMoney(inventorySummaryAmount.value))
const detailDrawer = ref({
  visible: false,
  loading: false,
  data: null
})
const detailItem = computed(() => detailDrawer.value.data?.item || null)
const detailSku = computed(() => detailDrawer.value.data?.itemSku || null)
const detailImages = computed(() => detailItem.value?.images || detailItem.value?.imageList || [])
const detailImagePreviewList = computed(() => detailImages.value.map(img => img.url || img.thumbUrl).filter(Boolean))
const previewImageContext = ref({
  images: [],
  index: 0,
  title: ''
})
const accessoryList = computed(() => splitTextList(detailItem.value?.accessories))
const maskDetail = (key, value) => (inventoryView.state.restricted && !showField(key) ? '--' : value)
const detailFieldList = computed(() => {
  const item = detailItem.value || {}
  const sku = detailSku.value || {}
  const fields = [
    { label: tr('商品分类'), value: maskDetail('category', displayValue(getCategoryName(item))) },
    { label: tr('商品品牌'), value: maskDetail('brand', displayValue(getBrandName(item))) },
    { label: tr('供应商'), value: maskDetail('supplier', formatSupplierName(item)) },
    { label: tr('年份'), value: maskDetail('year', displayValue(item.year)) },
    { label: tr('成色'), value: maskDetail('condition', displayValue(item.itemCondition)) },
    { label: tr('包型'), value: maskDetail('model', displayValue(item.modelName)) },
    { label: tr('材质'), value: maskDetail('material', displayValue(item.materialName || item.material)) },
    { label: tr('外观材质'), value: maskDetail('exteriorMaterial', displayValue(item.exteriorMaterial)) },
    { label: tr('产地'), value: maskDetail('origin', displayValue(item.countryOfOrigin)) }
  ]
  const dimFields = itemDimensionFields(item, { isEn: isEn.value })
  const sizeField = dimFields.find(field => field.key === 'size')
  const bagFields = dimFields.filter(field => field.key !== 'size')
  if (sizeField) {
    fields.push({ ...sizeField, value: maskDetail('size', sizeField.value) })
  }
  if (showCost.value || inventoryView.state.restricted) {
    fields.push({ label: tr('成本价'), value: showCost.value ? formatMoney(sku.costPrice) : '--' })
  }
  if (showSelling.value || inventoryView.state.restricted) {
    fields.push({ label: tr('销售价'), value: showSelling.value ? formatMoney(sku.sellingPrice) : '--' })
  }
  bagFields.forEach((field, index) => {
    const next = { ...field, value: maskDetail('dimensions', field.value) }
    fields.push(index === 0 ? { ...next, breakRow: true } : next)
  })
  const accessoriesHidden = inventoryView.state.restricted && !showField('accessories')
  fields.push(
    { label: tr('数量'), value: maskDetail('quantity', displayValue(item.defaultQty)) },
    { label: tr('是否已护理'), value: maskDetail('cared', formatCared(item.cared)) },
    { label: tr('鉴定机构'), value: maskDetail('authAgency', displayValue(item.authAgency)) },
    { label: tr('采购人'), value: maskDetail('purchaser', displayValue(item.consignInfo)), wide: true },
    { label: tr('瑕疵'), value: maskDetail('defect', displayValue(item.defect)), wide: true },
    accessoriesHidden
      ? { label: tr('配件'), value: '--', wide: true }
      : { label: tr('配件'), value: accessoryList.value.length ? '' : '--', type: 'accessories', wide: true },
    { label: tr('备注'), value: maskDetail('remark', displayValue(item.remark)), wide: true }
  )
  return fields
})

const DEFAULT_INVENTORY_SORT = {
  prop: 'receiptTime',
  order: 'descending'
}

const getLosAngelesToday = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
}).format(new Date())

const snapshotDatePlaceholder = (() => {
  const [year, month, day] = getLosAngelesToday().split('-')
  return `${month}/${day}/${year}`
})()

const supplierOptions = ref([])
const isSupplierUser = ref(false)
const filterable = ref(true)
const filterNonZero = ref(false)
const batchMode = ref(false)
const publishDialogRef = ref(null)
const queryType = ref('item')
const createDefaultQueryParams = () => ({
  pageNum: 1,
  pageSize: 10,
  skuId: undefined,
  warehouseId: undefined,
  itemName: undefined,
  skuCode: undefined,
  itemCategory: [],
  supplierId: [],
  itemBrand: [],
  itemCondition: [],
  year: undefined,
  cared: undefined,
  defaultQty: undefined,
  authAgency: [],
  consignInfo: undefined,
  createTimeRange: [],
  firstActualReceiptTimeRange: [],
  receiptTimeRange: [],
  snapshotDate: undefined,
  costPriceMin: undefined,
  costPriceMax: undefined,
  sellingPriceMin: undefined,
  sellingPriceMax: undefined,
  turnoverDaysMin: undefined,
  minQuantity: undefined,
  maxQuantity: undefined,
  orderByColumn: DEFAULT_INVENTORY_SORT.prop,
  isAsc: DEFAULT_INVENTORY_SORT.order
})
const queryParams = ref(createDefaultQueryParams())

// 与商品管理一致：同名品牌合并显示，保留不同分类下的全部品牌 ID。
const brandGroups = computed(() => {
  const groups = new Map()
  for (const brand of useWmsStore().itemBrandList || []) {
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
    // 列表、仓库汇总和导出均使用这份完整的品牌筛选范围。
    queryParams.value.itemBrand = brandGroups.value
      .filter(group => selectedGroups.has(group.id))
      .flatMap(group => group.brandIds)
  }
})

const appliedRouteFilterKey = ref('')

function applyRouteSkuFilter() {
  const skuCode = String(route.query.skuCode || '').trim()
  const inStockOnly = String(route.query.inStock || '') === '1'
  const fromPlatformOrder = String(route.query.fromPlatformOrder || '') === '1'
  const filterKey = `${skuCode}|${inStockOnly}|${fromPlatformOrder}`
  if (skuCode && fromPlatformOrder) {
    const skuQuery = { ...createDefaultQueryParams(), skuCode, pageSize: queryParams.value.pageSize }
    const hasOtherFilters = Object.keys(skuQuery).some(key =>
      !['pageNum', 'pageSize', 'orderByColumn', 'isAsc'].includes(key)
        && JSON.stringify(queryParams.value[key]) !== JSON.stringify(skuQuery[key]))
    if (filterKey === appliedRouteFilterKey.value && !hasOtherFilters
      && !filterable.value && !filterNonZero.value && queryType.value === 'item') return false
    // 订单中的匹配商品可能已售罄；清除缓存筛选和历史快照，按当前 SKU 展示全部库存。
    clearInventorySelection()
    queryParams.value = skuQuery
    filterable.value = false
    filterNonZero.value = false
    queryType.value = 'item'
    rowSpanArray.value = ['itemGroupKey', 'skuGroupKey', 'skuWarehouseGroupKey']
    appliedRouteFilterKey.value = filterKey
    return true
  }
  if (!skuCode || (filterKey === appliedRouteFilterKey.value && queryParams.value.skuCode === skuCode && (!inStockOnly || filterable.value))) return false
  queryParams.value.skuCode = skuCode
  if (inStockOnly) {
    filterable.value = true
    filterNonZero.value = false
  }
  queryParams.value.pageNum = 1
  appliedRouteFilterKey.value = filterKey
  return true
}

// ───────────── 格式化工具函数 ─────────────

/**
 * 金额格式化：null/undefined → '--'，否则显示 $ + 千分位 + 两位小数
 */
function formatMoney(v) {
  if (v === null || v === undefined) return '--'
  const n = Number(v)
  if (!Number.isFinite(n)) return '--'
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function displayValue(value) {
  return value === null || value === undefined || value === '' ? '--' : value
}

function splitTextList(value) {
  if (!value) return []
  return String(value)
    .split(/[,，、\n]/)
    .map(it => it.trim())
    .filter(Boolean)
}

function formatCared(value) {
  if (value === null || value === undefined) return '--'
  return value ? 'Cared' : 'Not Cared'
}

function safeFileName(value, fallback = 'file') {
  const name = String(value || fallback)
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
  return name || fallback
}

function getImageUrl(img) {
  return img?.url || img?.thumbUrl || ''
}

function normalizePreviewImage(img) {
  return typeof img === 'string' ? { url: img } : (img || {})
}

function setPreviewImageContext(images = [], index = 0, title = '') {
  const normalizedImages = Array.from(images || []).map(normalizePreviewImage)
  previewImageContext.value = {
    images: normalizedImages,
    index,
    title
  }
}

function setPreviewImageIndex(index) {
  previewImageContext.value.index = index
}

function getCurrentPreviewImage() {
  return previewImageContext.value.images[previewImageContext.value.index] || null
}

function getPreviewImageBaseName() {
  const title = previewImageContext.value.title || detailSku.value?.skuCode || detailItem.value?.itemName || 'item-image'
  return safeFileName(`${title}-${previewImageContext.value.index + 1}`, 'item-image')
}

function getPreviewImageTitle(row) {
  return [getSkuCode(row), getItemName(row)].filter(Boolean).join('-') || 'item-image'
}

function getDetailPreviewImageTitle() {
  return [detailSku.value?.skuCode, detailItem.value?.itemName].filter(Boolean).join('-') || 'item-image'
}

async function downloadCurrentPreviewImage() {
  const img = getCurrentPreviewImage()
  if (!img) {
    proxy.$modal.msgError(tr('下载失败'))
    return
  }
  await downloadDetailImage(img, previewImageContext.value.index)
}

function printCurrentPreviewImage() {
  const img = getCurrentPreviewImage()
  const url = getImageUrl(img)
  if (!url) {
    proxy.$modal.msgError(tr('打印失败'))
    return
  }
  const title = getPreviewImageBaseName()
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    proxy.$modal.msgError(tr('打印失败'))
    return
  }
  printWindow.document.write(`
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; min-height: 100%; }
    body { display: flex; align-items: center; justify-content: center; padding: 18mm; font-family: Arial, "Microsoft YaHei", sans-serif; }
    img { max-width: 100%; max-height: calc(100vh - 36mm); object-fit: contain; }
    @media print {
      body { min-height: 100vh; padding: 12mm; }
      img { max-height: calc(100vh - 24mm); }
    }
  </style>
</head>
<body>
  <img src="${escapeHtml(url)}" alt="${escapeHtml(title)}" />
  <script>
    var image = document.querySelector('img');
    function startPrint() {
      setTimeout(function () {
        window.print();
      }, 150);
    }
    if (image.complete) {
      startPrint();
    } else {
      image.onload = startPrint;
      image.onerror = startPrint;
    }
  <\/script>
</body>
</html>
  `)
  printWindow.document.close()
}

async function downloadDetailImage(img, index) {
  const baseName = previewImageContext.value.title
    ? getPreviewImageBaseName()
    : safeFileName(`${detailSku.value?.skuCode || detailItem.value?.itemName || 'item'}-${index + 1}`, 'item-image')
  const imageId = img?.imageId || img?.id
  if (imageId) {
    try {
      const blobData = await downloadItemImage(imageId)
      const isBlob = blobValidate(blobData)
      if (!isBlob) {
        const resText = await blobData.text()
        const rspObj = JSON.parse(resText)
        throw new Error(rspObj?.msg || tr('下载失败'))
      }
      const blob = new Blob([blobData], { type: blobData.type || 'application/octet-stream' })
      const headerName = blobData?.headers?.['download-filename']
      triggerDownload(window.URL.createObjectURL(blob), headerName ? decodeURIComponent(headerName) : `${baseName}.jpg`)
      return
    } catch (e) {
      proxy.$modal.msgError(e?.message || tr('下载失败'))
      return
    }
  }
  const url = getImageUrl(img)
  if (!url) return
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error('download failed')
    const blob = await response.blob()
    const objectUrl = window.URL.createObjectURL(blob)
    const suffix = blob.type?.includes('png') ? 'png' : blob.type?.includes('webp') ? 'webp' : 'jpg'
    triggerDownload(objectUrl, `${baseName}.${suffix}`)
    window.URL.revokeObjectURL(objectUrl)
  } catch (e) {
    triggerDownload(url, `${baseName}.jpg`)
  }
}

function triggerDownload(url, filename) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.target = '_blank'
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function exportDetailPdf() {
  const item = detailItem.value || {}
  const sku = detailSku.value || {}
  const title = displayValue(item.itemName)
  const caredLabel = tr('是否已护理')
  const rows = detailFieldList.value.map(field => {
    const label = field.label
    const value = field.type === 'accessories' && accessoryList.value.length
      ? accessoryList.value.join(', ')
      : label === caredLabel && detailItem.value?.cared !== null && detailItem.value?.cared !== undefined
        ? (detailItem.value.cared ? tr('已护理') : tr('未护理'))
        : field.value
    return `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`
  }).join('')
  const images = detailImages.value
    .map((img, idx) => {
      const url = getImageUrl(img)
      if (!url) return ''
      return `<figure><img src="${escapeHtml(url)}" alt="image-${idx + 1}" /><figcaption>${escapeHtml(tr('商品图片'))} ${idx + 1}</figcaption></figure>`
    })
    .join('')
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    proxy.$modal.msgError(tr('导出失败'))
    return
  }
  const detailTitleFallback = tr('商品详情')
  printWindow.document.write(`
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(safeFileName(`${sku.skuCode || ''}-${item.itemName || detailTitleFallback}`, detailTitleFallback))}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 28px; font-family: Arial, "Microsoft YaHei", sans-serif; color: #1f2329; }
    h1 { margin: 0 0 8px; font-size: 26px; line-height: 1.3; }
    .subtitle { margin-bottom: 22px; color: #667085; }
    table { width: 100%; border-collapse: collapse; margin: 18px 0 24px; }
    th, td { border: 1px solid #dfe3eb; padding: 10px 12px; text-align: left; vertical-align: top; }
    th { width: 170px; background: #f5f7fa; color: #4b5563; }
    .images { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    figure { margin: 0; break-inside: avoid; }
    img { width: 100%; max-height: 360px; object-fit: contain; border: 1px solid #e5e7eb; border-radius: 6px; }
    figcaption { margin-top: 6px; color: #667085; font-size: 12px; }
    @media print { body { padding: 18mm; } .images { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <div class="subtitle">SKU ${escapeHtml(displayValue(sku.skuCode))}${getBrandName(item) ? ' · ' + escapeHtml(getBrandName(item)) : ''}</div>
  <table>${rows}</table>
  <h2>${escapeHtml('\u5546\u54c1\u56fe\u7247')} (${detailImages.value.length})</h2>
  <div class="images">${images || escapeHtml('\u6682\u65e0\u56fe\u7247')}</div>
  <script>
    window.onload = function () {
      setTimeout(function () {
        window.print();
      }, 300);
    };
  <\/script>
</body>
</html>
  `)
  printWindow.document.close()
}

function getBrandName(item) {
  if (item?.brandNames) return item.brandNames
  if (item?.brandName) return item.brandName
  const store = useWmsStore()
  return formatBrandNames(item, store.itemBrandMap, store.itemBrandList)
}

function getCategoryName(item) {
  if (item?.categoryName) return item.categoryName
  if (item?.itemCategoryInfo?.categoryName) return item.itemCategoryInfo.categoryName
  if (!item?.itemCategory) return ''
  const key = Number(item.itemCategory)
  return useWmsStore().itemCategoryMap.get(key)?.categoryName || ''
}

/**
 * 利润格式化：null → '--'，0 → '$0.00'，其余显示 $ + 千分位 + 两位小数
 * totalProfit 无出库时后端返回 0，不应显示 '--'
 */
function formatProfit(v) {
  if (v === null || v === undefined) return '--'
  const n = Number(v)
  if (!Number.isFinite(n)) return '--'
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** 周转天数 ≥ 30 高亮 */
function isTurnoverDaysAlert(days) {
  const n = Number(days)
  return Number.isFinite(n) && n >= 30
}

/**
 * 利润率 = (平均销售价 - 平均成本价) / 平均成本价
 * 高于 40% 时高亮利润列
 */
function isHighProfitMargin(row) {
  const cost = Number(row?.avgReceiptCost)
  const sell = Number(row?.avgShipmentPrice)
  if (!Number.isFinite(cost) || cost <= 0 || !Number.isFinite(sell)) return false
  return (sell - cost) / cost > 0.4
}

/**
 * 从汇总接口结果构建 Map：优先按 warehouseId 索引，并辅以 warehouseName 便于兜底对齐
 */
function buildWarehouseSummaryMap(items = []) {
  const map = new Map()
  for (const it of items) {
    const quantity = Number(it.totalQuantity) || 0
    const amt = Number(it.totalAmount)
    const amount = Number.isFinite(amt) ? amt : null
    const entry = { quantity, amount }
    if (it.warehouseId != null && it.warehouseId !== '') {
      map.set(String(it.warehouseId), entry)
    }
    if (it.warehouseName) {
      map.set(String(it.warehouseName), entry)
    }
  }
  return map
}

function getWarehouseSummaryEntry(row) {
  const rootId = row?.rootWarehouseId ?? row?.warehouseId
  if (rootId != null && rootId !== '') {
    const byId = warehouseSummaryMap.value.get(String(rootId))
    if (byId) return byId
  }
  const name = String(row?.warehouseName ?? '')
  if (name) {
    return warehouseSummaryMap.value.get(name)
  }
  return undefined
}

/**
 * 获取仓库聚合后的总数量（后端汇总接口）
 */
function getWarehouseSummaryQuantity(row) {
  return getWarehouseSummaryEntry(row)?.quantity ?? 0
}

/**
 * 获取仓库聚合后的总价（后端汇总接口）
 */
function getWarehouseSummaryAmount(row) {
  return getWarehouseSummaryEntry(row)?.amount ?? null
}

function getWarehouseGroupKey(row) {
  if (row?.warehouseId != null && row.warehouseId !== '') {
    return String(row.warehouseId)
  }
  return String(row?.warehouseName ?? '')
}

function getWarehouseName(row) {
  return row?.warehouseName || '-'
}

function warehouseNameParts(row) {
  const room = String(row?.roomName || '').trim()
  const root = String(row?.rootWarehouseName || '').trim()
  const full = String(row?.warehouseName || row?.locationName || '').trim()
  if (room && root) return { room, rest: ` / ${root}` }
  const sep = ' / '
  const at = full.indexOf(sep)
  if (at > 0) return { room: full.slice(0, at), rest: full.slice(at) }
  return { room: '', rest: full || '-' }
}

function warehouseRoomLabel(row) {
  return warehouseNameParts(row).room
}

function warehouseNameRest(row) {
  return warehouseNameParts(row).rest
}

function getItemName(row) {
  return row?.itemName || '-'
}

function getItemImage(row) {
  return row?.itemImage || ''
}

function getSkuCode(row) {
  const skuCode = String(row?.skuCode ?? '').trim()
  return skuCode || '-'
}

function formatSupplierName(row) {
  return row?.supplierName || tr('Luxeaf 自有')
}

function canCopyText(value) {
  return value !== undefined && value !== null && value !== ''
}

function copyTextSuccess() {
  proxy.$modal.msgSuccess(tr('复制成功'))
}

/**
 * 时间格式化：null/undefined → '--'，否则格式化为 yyyy-MM-dd HH:mm:ss
 * shipmentTime 为 null 可能是"有出库历史但库存未清零"的业务规则，统一显示 '--'
 */
function formatTime(t) {
  if (t === null || t === undefined) return '--'
  const result = proxy.parseTime(t)
  return result || '--'
}

// ───────────── 数据获取 ─────────────

const getCurrentQuery = () => {
  const query = { ...queryParams.value }
  query.skuCode = String(query.skuCode ?? '').trim() || undefined
  queryParams.value.skuCode = query.skuCode
  if (isSupplierUser.value) {
    delete query.supplierId
  }
  // 从平台订单定位时精确匹配 SKU；手动搜索其他 SKU 仍使用原有模糊查询。
  query.skuCodeExact = String(route.query.fromPlatformOrder || '') === '1'
    && String(route.query.skuCode || '').trim() === String(query.skuCode || '').trim() || undefined
  if (!showCost.value) {
    delete query.costPriceMin
    delete query.costPriceMax
  }
  if (!showSelling.value) {
    delete query.sellingPriceMin
    delete query.sellingPriceMax
  }
  if (query.createTimeRange && query.createTimeRange.length === 2) {
    query.startTime = formatDateTimeForQuery(query.createTimeRange[0])
    query.endTime = formatDateTimeForQuery(query.createTimeRange[1])
  }
  delete query.createTimeRange
  if (query.firstActualReceiptTimeRange && query.firstActualReceiptTimeRange.length === 2) {
    query.firstActualReceiptStartTime = formatDateTimeForQuery(query.firstActualReceiptTimeRange[0])
    query.firstActualReceiptEndTime = formatDateTimeForQuery(query.firstActualReceiptTimeRange[1])
  }
  delete query.firstActualReceiptTimeRange
  if (query.receiptTimeRange && query.receiptTimeRange.length === 2) {
    query.receiptStartTime = formatDateTimeForQuery(query.receiptTimeRange[0])
    query.receiptEndTime = formatDateTimeForQuery(query.receiptTimeRange[1])
  }
  delete query.receiptTimeRange
  if (filterNonZero.value) {
    query.minQuantity = 0
    query.maxQuantity = 0
  } else if (filterable.value) {
    query.minQuantity = 1
    query.maxQuantity = undefined
  } else {
    query.minQuantity = undefined
    query.maxQuantity = undefined
  }
  return query
}

const disableFutureSnapshotDate = (date) => {
  return formatDateForQuery(date) > getLosAngelesToday()
}

const getExportLanguagePayload = () => {
  const language = isEn.value ? 'en' : 'zh-cn'
  const contentLanguage = isEn.value ? 'en_US' : 'zh_CN'
  return {
    language,
    lang: language,
    locale: language,
    contentLanguage
  }
}

const INVENTORY_EXPORT_HEADER_MAP = {
  商品名称: 'Item Name',
  SKU编号: 'SKU Code',
  仓库: 'Warehouse',
  库存数量: 'Stock Qty',
  首次入库时间: 'First Inbound Time',
  本库位首次入库时间: 'First Inbound at This Location',
  本库位最后出库时间: 'Last Outbound at This Location',
  出库平台: 'Outbound Platform',
  周转天数: 'Turnover Days',
  平均成本价: 'Avg Cost Price',
  平均销售价: 'Avg Selling Price',
  利润: 'Profit',
  商品图片: 'Item Image'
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
    throw new Error(tr('导出失败'))
  }
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function getZipEntryContent(zipData, entry) {
  const compressed = zipData.slice(entry.dataOffset, entry.dataOffset + entry.compressedSize)
  if (entry.method === 0) return compressed
  if (entry.method === 8) return inflateRaw(compressed)
  throw new Error(tr('导出失败'))
}

function replaceInventoryHeaderText(xmlText) {
  let next = xmlText
  Object.entries(INVENTORY_EXPORT_HEADER_MAP).forEach(([zh, en]) => {
    next = next.split(zh).join(en)
  })
  return next
}

function parseZipEntries(zipData) {
  const decoder = new TextDecoder()
  const endOffset = findEndOfCentralDirectory(zipData)
  if (endOffset < 0) throw new Error(tr('导出失败'))

  const entryCount = readUInt16(zipData, endOffset + 10)
  let centralOffset = readUInt32(zipData, endOffset + 16)
  const entries = []

  for (let i = 0; i < entryCount; i++) {
    if (readUInt32(zipData, centralOffset) !== 0x02014b50) throw new Error(tr('导出失败'))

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

    if (readUInt32(zipData, localHeaderOffset) !== 0x04034b50) throw new Error(tr('导出失败'))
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

async function translateInventoryExportXlsx(blobData) {
  const zipData = new Uint8Array(await blobData.arrayBuffer())
  const encoder = new TextEncoder()
  const decoder = new TextDecoder()
  const entries = parseZipEntries(zipData)

  const translatedEntries = await Promise.all(entries.map(async entry => {
    const shouldTranslate = /^xl\/(sharedStrings|worksheets\/.*)\.xml$/i.test(entry.name)
    if (!shouldTranslate) {
      return {
        ...entry,
        compressedData: zipData.slice(entry.dataOffset, entry.dataOffset + entry.compressedSize)
      }
    }

    const content = await getZipEntryContent(zipData, entry)
    const xmlText = decoder.decode(content)
    const translatedText = replaceInventoryHeaderText(xmlText)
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

/** 与列表筛选项一致，不传分页、排序（汇总无分页） */
const getWarehouseSummaryQuery = (full = getCurrentQuery()) => {
  const { pageNum, pageSize, orderByColumn, isAsc, ...rest } = full
  return rest
}

const getInventorySkuCountQuery = (full) => {
  const { pageNum, pageSize, orderByColumn, isAsc, ...rest } = full
  return rest
}

const buildDetailDataFromRow = (row, images) => ({
  item: {
    id: row.itemId,
    itemName: row.itemName,
    itemCategory: row.itemCategory,
    categoryName: row.categoryName,
    itemBrand: row.itemBrand,
    brandName: row.brandName,
    itemCondition: row.itemCondition,
    year: row.year,
    material: row.material,
    modelName: row.modelName,
    size: row.size,
    bagWidth: row.bagWidth,
    bagDepth: row.bagDepth,
    bagHeight: row.bagHeight,
    exteriorMaterial: row.exteriorMaterial,
    countryOfOrigin: row.countryOfOrigin,
    supplierId: row.supplierId,
    supplierName: row.supplierName,
    defect: row.defect,
    accessories: row.accessories,
    cared: row.cared,
    authAgency: row.authAgency,
    consignInfo: row.consignInfo,
    defaultQty: row.defaultQty,
    remark: row.itemRemark,
    mainThumbUrl: row.itemImage,
    images: images || (row.itemImage ? [{ url: row.itemImage, thumbUrl: row.itemImage, isMain: true }] : [])
  },
  itemSku: {
    id: row.skuId,
    skuCode: row.skuCode,
    costPrice: row.costPrice,
    sellingPrice: row.sellingPrice
  }
})

const queryDetailBySku = async (row) => {
  let images
  if (row.itemId) {
    try {
      const imageRes = await getItemImages(row.itemId)
      images = imageRes.data || []
    } catch (e) {
      images = undefined
    }
  }
  return buildDetailDataFromRow(row, images)
}

const openDetailDrawer = async (row) => {
  if (!row?.skuId) return
  detailDrawer.value.visible = true
  detailDrawer.value.loading = true
  detailDrawer.value.data = buildDetailDataFromRow(row)
  try {
    detailDrawer.value.data = await queryDetailBySku(row)
  } catch (e) {
    proxy.$modal.msgError(e?.message || tr('获取详情失败'))
  } finally {
    detailDrawer.value.loading = false
  }
}

const SELECT_ALL_PAGE_SIZE = 500

function filterInventoryBoardRows(rows) {
  if (filterNonZero.value) return rows.filter(it => Number(it.quantity) === 0)
  if (filterable.value) return rows.filter(it => Number(it.quantity) !== 0)
  return rows
}

function normalizeInventoryBoardRows(rows) {
  rows.forEach(it => {
    const warehouseKey = getWarehouseGroupKey(it)
    const itemKey = String(it.itemName ?? '')
    const skuKey = String(it.skuCode ?? '')

    it.warehouseGroupKey = warehouseKey
    it.itemGroupKey = itemKey
    it.skuGroupKey = skuKey
    it.warehouseItemGroupKey = `${warehouseKey}-${itemKey}`
    it.skuWarehouseGroupKey = `${skuKey}-${warehouseKey}`
  })
  return rows
}

async function fetchAllInventoryBoardRows() {
  const baseQuery = getCurrentQuery()
  const allRows = []
  let pageNum = 1
  let totalCount = 0

  while (true) {
    const res = await listInventoryBoard(
      { ...baseQuery, pageNum, pageSize: SELECT_ALL_PAGE_SIZE },
      queryType.value
    )
    const rows = normalizeInventoryBoardRows(filterInventoryBoardRows(res.rows || []))
    allRows.push(...rows)
    totalCount = res.total ?? allRows.length
    if (rows.length === 0 || allRows.length >= totalCount) break
    pageNum += 1
  }
  return allRows
}

let listRequestId = 0
const getList = async () => {
  const requestId = ++listRequestId
  const query = getCurrentQuery()
  loading.value = true
  inventorySkuCount.value = null
  inventorySummaryQuantity.value = null
  inventorySummaryAmount.value = null
  warehouseSummaryMap.value = new Map()
  try {
    const [listResult, summaryResult, skuCountResult] = await Promise.allSettled([
      listInventoryBoard(query, queryType.value),
      listInventoryBoardWarehouseSummary(getWarehouseSummaryQuery(query)),
      getInventoryBoardSkuCount(getInventorySkuCountQuery(query))
    ])
    if (requestId !== listRequestId) return
    if (listResult.status === 'rejected') throw listResult.reason
    const res = listResult.value
    if (skuCountResult.status === 'fulfilled' && skuCountResult.value?.data != null) {
      const count = Number(skuCountResult.value.data)
      if (Number.isSafeInteger(count) && count >= 0) inventorySkuCount.value = count
    }
    if (summaryResult.status === 'fulfilled' && Array.isArray(summaryResult.value?.data?.warehouses)) {
      const { warehouses, totalQuantity, totalAmount } = summaryResult.value.data
      const quantity = Number(totalQuantity)
      if (Number.isFinite(quantity)) inventorySummaryQuantity.value = quantity
      if (totalAmount !== null && totalAmount !== undefined) {
        const amount = Number(totalAmount)
        if (Number.isFinite(amount)) inventorySummaryAmount.value = amount
      }
      if (queryType.value === 'warehouse') {
        warehouseSummaryMap.value = buildWarehouseSummaryMap(warehouses)
      }
    }
    const rows = normalizeInventoryBoardRows(filterInventoryBoardRows(res.rows || []))

    suppressInventorySelectionChange = true
    inventoryList.value = rows
    total.value = res.total ?? 0
    await restoreInventorySelection()
  } finally {
    if (requestId === listRequestId) loading.value = false
  }
}

const itemExportDialogVisible = ref(false)
const itemExportCatalogColumns = computed(() =>
  visibleItemExportColumns(
    ITEM_CATALOG_EXPORT_COLUMNS,
    showCost.value,
    showSelling.value,
    exportFieldVisible(showField, isSupplierUser.value)
  )
)
const itemExportExtraColumns = computed(() =>
  visibleItemExportColumns(
    INVENTORY_EXTRA_EXPORT_COLUMNS,
    showCost.value,
    showSelling.value,
    exportFieldVisible(showField, isSupplierUser.value)
  )
)
const itemExportDefaultFileName = computed(() =>
  isEn.value ? 'LuxeAFWMS-Inventory Statistics.xlsx' : 'LuxeAFWMS-库存统计.xlsx'
)

const handleExportExcel = () => {
  itemExportDialogVisible.value = true
}

let itemExportAbortController = null

const abortItemExport = () => {
  itemExportAbortController?.abort()
}

const confirmItemExport = async ({ exportColumns, includeImages, fileName }) => {
  itemExportAbortController?.abort()
  itemExportAbortController = new AbortController()
  const { signal } = itemExportAbortController
  try {
    exportLoading.value = true
    const exportLanguage = getExportLanguagePayload()
    const response = await submitInventoryBoardExportTask(
      {
        ...getCurrentQuery(),
        ...exportLanguage,
        exportColumns,
        includeImages: includeImages && showField('image')
      },
      {
        signal,
        silentError: true,
        headers: {
          'Content-Language': exportLanguage.contentLanguage,
          'Accept-Language': isEn.value ? 'en-US,en;q=0.9' : 'zh-CN,zh;q=0.9'
        }
      }
    )
    if (signal.aborted) return
    await waitForInventoryExportTask(
      response.data,
      fileName || itemExportDefaultFileName.value,
      signal
    )
    if (signal.aborted) return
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

const EXPORT_TASK_STATUS_SUCCESS = 2
const EXPORT_TASK_STATUS_FAILED = 3
const EXPORT_TASK_STATUS_EXPIRED = 4
const EXPORT_TASK_POLL_INTERVAL = 2000
const EXPORT_TASK_MAX_WAIT = 30 * 60 * 1000

const delay = (milliseconds, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) {
    reject(Object.assign(new Error('canceled'), { name: 'AbortError', code: 'ERR_CANCELED' }))
    return
  }
  const timer = window.setTimeout(resolve, milliseconds)
  const onAbort = () => {
    window.clearTimeout(timer)
    reject(Object.assign(new Error('canceled'), { name: 'AbortError', code: 'ERR_CANCELED' }))
  }
  signal?.addEventListener('abort', onAbort, { once: true })
})

async function waitForInventoryExportTask(taskId, fallbackFileName, signal) {
  const startedAt = Date.now()
  while (Date.now() - startedAt < EXPORT_TASK_MAX_WAIT) {
    if (signal?.aborted) {
      throw Object.assign(new Error('canceled'), { name: 'AbortError', code: 'ERR_CANCELED' })
    }
    const response = await getInventoryExportTask(taskId, { silentError: true, signal })
    const task = response.data || {}
    if (task.status === EXPORT_TASK_STATUS_SUCCESS) {
      await downloadInventoryTaskFile(taskId, task.fileName || fallbackFileName, signal)
      return
    }
    if (task.status === EXPORT_TASK_STATUS_FAILED) {
      throw new Error(task.errorMsg || tr('导出失败'))
    }
    if (task.status === EXPORT_TASK_STATUS_EXPIRED) {
      throw new Error(tr('导出文件已过期，请重新导出'))
    }
    await delay(EXPORT_TASK_POLL_INTERVAL, signal)
  }
  throw new Error(tr('导出任务仍在后台生成，请稍后重试'))
}

async function downloadInventoryTaskFile(taskId, fileName, signal) {
  const blobData = await downloadInventoryExportTask(taskId, { silentError: true, signal })
  if (!blobValidate(blobData)) {
    const responseText = await blobData.text()
    const responseBody = JSON.parse(responseText)
    throw new Error(responseBody?.msg || tr('导出失败'))
  }
  const blob = new Blob([blobData], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const url = window.URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName || 'inventory-export.xlsx'
  anchor.click()
  window.URL.revokeObjectURL(url)
}

function exportTaskStatusText(status) {
  return {
    0: tr('待处理'),
    1: tr('生成中'),
    2: tr('已完成'),
    3: tr('失败'),
    4: tr('已过期')
  }[status] || '--'
}

function exportTaskStatusType(status) {
  return {
    0: 'info',
    1: 'warning',
    2: 'success',
    3: 'danger',
    4: 'info'
  }[status] || 'info'
}

async function loadExportTaskList() {
  try {
    exportTaskListLoading.value = true
    const response = await listInventoryExportTasks({ pageNum: 1, pageSize: 20 }, { silentError: true })
    exportTaskList.value = response.rows || []
  } catch (error) {
    proxy.$modal.msgError(error?.message || tr('查询导出记录失败'))
  } finally {
    exportTaskListLoading.value = false
  }
}

function openExportTaskDialog() {
  exportTaskDialogVisible.value = true
  loadExportTaskList()
}

async function downloadCompletedExportTask(task) {
  try {
    await downloadInventoryTaskFile(task.id, task.fileName)
  } catch (error) {
    proxy.$modal.msgError(error?.message || tr('导出失败'))
    await loadExportTaskList()
  }
}

async function deleteExportTaskRecord(task) {
  try {
    await proxy.$modal.confirm(tr('确认删除该导出记录吗？删除后文件将无法恢复。'))
  } catch {
    return
  }
  try {
    deletingExportTaskId.value = task.id
    await deleteInventoryExportTask(task.id, { silentError: true })
    proxy.$modal.msgSuccess(tr('删除成功'))
    await loadExportTaskList()
  } catch (error) {
    proxy.$modal.msgError(error?.message || tr('删除失败'))
  } finally {
    deletingExportTaskId.value = null
  }
}

const getInventorySelectionKey = (row) => row?.skuId && row?.warehouseId ? `${row.skuId}_${row.warehouseId}` : ''

function syncSelectedRows() {
  selectedRows.value = Array.from(selectedRowMap.value.values())
}

async function restoreInventorySelection() {
  await nextTick()
  tableRef.value?.clearSelection()
  if (batchMode.value) {
    inventoryList.value.forEach(row => {
      const key = getInventorySelectionKey(row)
      if (key && selectedRowMap.value.has(key)) {
        tableRef.value?.toggleRowSelection(row, true)
      }
    })
  }
  await nextTick()
  suppressInventorySelectionChange = false
}

function clearInventorySelection() {
  selectedRowMap.value.clear()
  selectedRows.value = []
  tableRef.value?.clearSelection()
}

function clearInventorySelectionWhenNotBatching() {
  if (!batchMode.value) {
    clearInventorySelection()
  }
}

function handleSelectionChange(selection) {
  if (suppressInventorySelectionChange) return
  const selectedKeySet = new Set(selection.map(getInventorySelectionKey))
  inventoryList.value.forEach(row => {
    const key = getInventorySelectionKey(row)
    if (!key) return
    if (selectedKeySet.has(key)) {
      selectedRowMap.value.set(key, row)
    } else {
      selectedRowMap.value.delete(key)
    }
  })
  syncSelectedRows()
}

async function handleSelectAllFiltered() {
  if (total.value === 0 || isAllFilteredSelected.value) return
  try {
    selectAllLoading.value = true
    suppressInventorySelectionChange = true
    const allRows = await fetchAllInventoryBoardRows()
    selectedRowMap.value.clear()
    allRows.forEach(row => {
      const key = getInventorySelectionKey(row)
      if (key) selectedRowMap.value.set(key, row)
    })
    syncSelectedRows()
    await restoreInventorySelection()
    if (selectedRows.value.length === 0) {
      proxy.$modal.msgWarning(tr('没有可选择的库存记录'))
    }
  } catch (e) {
    proxy.$modal.msgError(e?.message || tr('全选失败'))
  } finally {
    selectAllLoading.value = false
  }
}

async function handleBatchExportExcel() {
  if (selectedRows.value.length === 0) {
    proxy.$modal.msgWarning(tr('请至少选择一条库存记录'))
    return
  }
  try {
    batchExportExcelLoading.value = true
    const rows = selectedRows.value.map(row => ({
      skuId: row.skuId,
      warehouseId: row.warehouseId
    }))
    const exportLanguage = getExportLanguagePayload()
    const response = await submitInventoryBoardBatchExportTask(
      { rows, snapshotDate: queryParams.value.snapshotDate },
      {
        headers: {
          'Content-Language': exportLanguage.contentLanguage,
          'Accept-Language': isEn.value ? 'en-US,en;q=0.9' : 'zh-CN,zh;q=0.9'
        }
      }
    )
    proxy.$modal.msgSuccess(tr('导出任务已提交，文件正在后台生成'))
    await waitForInventoryExportTask(
      response.data,
      isEn.value ? 'LuxeAFWMS-Inventory Batch Export.xlsx' : 'LuxeAFWMS-库存统计批量导出.xlsx'
    )
    proxy.$modal.msgSuccess(tr('批量导出成功'))
  } catch (e) {
    proxy.$modal.msgError(e?.message || tr('批量导出失败'))
  } finally {
    batchExportExcelLoading.value = false
  }
}

/**
 * 批量导出 PDF：前端构建可配置的打印页面。
 * 用户可在打印页面调整平均成本价系数、隐藏任意列，再手动触发打印。
 */
function handleBatchExportPdf() {
  if (selectedRows.value.length === 0) {
    proxy.$modal.msgWarning(tr('请至少选择一条库存记录'))
    return
  }
  try {
    batchExportPdfLoading.value = true
    const canViewCost = showCost.value
    const canViewSelling = showSelling.value
    const allowPrintCoefficient = canViewCost && !inventoryView.state.restricted

    // 列定义同时驱动表头、数据单元格和显隐设置，隐藏后不会占据表格空间。
    const columns = [
      {
        key: 'image',
        label: tr('商品图片'),
        className: 'image-cell',
        render: row => {
          const imgUrl = row.itemImage || ''
          return imgUrl
            ? `<img src="${escapeHtml(imgUrl)}" alt="" />`
            : escapeHtml(tr('暂无图片'))
        }
      },
      { key: 'itemName', label: tr('商品名称'), render: row => escapeHtml(row.itemName || '--') },
      { key: 'skuCode', label: tr('SKU编号'), render: row => escapeHtml(row.skuCode || '--') },
      { key: 'supplier', label: tr('供应商'), render: row => escapeHtml(formatSupplierName(row)) },
      {
        key: 'warehouse',
        label: tr('仓库'),
        render: row => {
          const parts = warehouseNameParts(row)
          if (!parts.room && parts.rest === '-') return escapeHtml('--')
          return parts.room
            ? `<strong>${escapeHtml(parts.room)}</strong>${escapeHtml(parts.rest)}`
            : escapeHtml(parts.rest)
        }
      },
      { key: 'quantity', label: tr('库存数量'), className: 'number-cell', render: row => row.quantity != null ? escapeHtml(row.quantity) : '--' },
      { key: 'firstActualReceiptTime', label: tr('首次入库时间'), render: row => escapeHtml(formatTime(row.firstActualReceiptTime)) },
      { key: 'receiptTime', label: tr('本库位首次入库时间'), render: row => escapeHtml(formatTime(row.receiptTime)) },
      { key: 'shipmentTime', label: tr('本库位最后出库时间'), render: row => escapeHtml(formatTime(row.shipmentTime)) },
      { key: 'platform', label: tr('出库平台'), render: row => escapeHtml(row.outboundPlatform || '--') },
      { key: 'turnoverDays', label: tr('周转天数'), className: 'turnover-cell', render: row => escapeHtml(formatTurnoverDays(row, tr)) }
    ]
    if (canViewCost) {
      columns.push({
        key: 'avgCost',
        label: tr('平均成本价'),
        className: 'number-cell',
        render: row => {
          const rawCost = Number(row.avgReceiptCost)
          const rawValue = row.avgReceiptCost !== null && row.avgReceiptCost !== undefined && Number.isFinite(rawCost)
            ? String(rawCost)
            : ''
          return `<span data-cost-value="${escapeHtml(rawValue)}">${escapeHtml(formatMoney(row.avgReceiptCost))}</span>`
        }
      })
    }
    if (canViewSelling) {
      columns.push({ key: 'avgSelling', label: tr('平均销售价'), className: 'number-cell', render: row => escapeHtml(formatMoney(row.avgShipmentPrice)) })
    }
    if (showProfit.value) {
      columns.push({ key: 'profit', label: tr('利润'), className: 'number-cell', render: row => escapeHtml(formatProfit(row.totalProfit)) })
    }
    columns.push(
      { key: 'condition', label: tr('成色'), render: row => escapeHtml(row.itemCondition || '--') },
      { key: 'exteriorMaterial', label: tr('外观材质'), render: row => escapeHtml(row.exteriorMaterial || '--') },
      { key: 'countryOfOrigin', label: tr('产地'), render: row => escapeHtml(row.countryOfOrigin || '--') },
      { key: 'defect', label: tr('瑕疵'), render: row => escapeHtml(row.defect || '--') }
    )
    const pdfField = {
      image: 'image', supplier: 'supplier', quantity: 'stockQuantity', firstActualReceiptTime: 'receipt', receiptTime: 'receipt',
      shipmentTime: 'shipment', platform: 'outboundPlatform', turnoverDays: 'turnoverDays',
      avgCost: 'cost', avgSelling: 'selling', profit: 'profit', condition: 'condition',
      exteriorMaterial: 'exteriorMaterial', countryOfOrigin: 'origin', defect: 'defect'
    }
    const visibleColumns = columns.filter(column => !pdfField[column.key] || showField(pdfField[column.key]))

    const headerHtml = visibleColumns
      .map(column => `<th data-column="${column.key}" class="${column.className || ''}">${escapeHtml(column.label)}</th>`)
      .join('')
    const rowsHtml = selectedRows.value.map(row => {
      const cells = visibleColumns.map(column => (
        `<td data-column="${column.key}" class="${column.className || ''}">${column.render(row)}</td>`
      )).join('')
      return `<tr>${cells}</tr>`
    }).join('')
    const columnOptionsHtml = visibleColumns.map(column => `
      <label class="column-option">
        <input type="checkbox" data-column-toggle value="${column.key}" checked />
        <span>${escapeHtml(column.label)}</span>
      </label>
    `).join('')

    // ── 报表标题与导出时间 ──
    const title = tr('库存统计报表')
    const now = new Date()
    const nowStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
    const count = selectedRows.value.length
    const metaText = isEn.value
      ? `${nowStr} | ${count} records`
      : `${nowStr} | 共 ${count} 条记录`
    const pageText = isEn.value
      ? {
          settings: 'PDF settings',
          costCoefficient: 'Avg cost coefficient',
          costHint: 'The average cost price in the report will be multiplied by this coefficient.',
          visibleColumns: 'Visible columns',
          print: 'Print',
          invalidCoefficient: 'Please enter a valid coefficient.',
          emptyColumns: 'Please keep at least one column visible.'
        }
      : {
          settings: 'PDF 设置',
          costCoefficient: '平均成本价系数',
          costHint: '报表中的平均成本价将乘以此系数。',
          visibleColumns: '显示的表头',
          print: '打印',
          invalidCoefficient: '请输入有效的系数。',
          emptyColumns: '请至少保留一个显示字段。'
        }
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      proxy.$modal.msgError(tr('批量导出失败'))
      batchExportPdfLoading.value = false
      return
    }
    printWindow.document.write(`
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(safeFileName(title, title))}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, "Microsoft YaHei", sans-serif; padding: 20px; color: #1f2329; background: #f5f7fa; }
    button, input { font: inherit; }
    .settings-panel { max-width: 1480px; margin: 0 auto 16px; padding: 16px 18px; border: 1px solid #dfe3eb; border-radius: 8px; background: #fff; box-shadow: 0 2px 8px rgba(31, 35, 41, .06); }
    .settings-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 14px; }
    .settings-title { font-size: 17px; font-weight: 700; }
    .print-button { min-width: 92px; padding: 8px 18px; border: 1px solid #409eff; border-radius: 5px; color: #fff; background: #409eff; cursor: pointer; }
    .print-button:hover { background: #337ecc; border-color: #337ecc; }
    .setting-row { display: flex; align-items: flex-start; gap: 14px; padding-top: 12px; border-top: 1px solid #edf0f5; }
    .setting-row + .setting-row { margin-top: 12px; }
    .setting-label { flex: 0 0 150px; padding-top: 5px; color: #4b5563; font-weight: 600; }
    .setting-content { flex: 1; min-width: 0; }
    .coefficient-input { width: 180px; height: 32px; padding: 0 10px; border: 1px solid #cfd5df; border-radius: 4px; outline: none; }
    .coefficient-input:focus { border-color: #409eff; box-shadow: 0 0 0 2px rgba(64, 158, 255, .15); }
    .setting-hint { margin-top: 6px; color: #7b8494; font-size: 12px; }
    .column-options { display: flex; flex-wrap: wrap; gap: 8px 18px; }
    .column-option { display: inline-flex; align-items: center; gap: 6px; min-width: 112px; line-height: 28px; cursor: pointer; user-select: none; }
    .column-option input { width: 16px; height: 16px; accent-color: #409eff; }
    .report-content { max-width: 1480px; margin: 0 auto; padding: 20px; background: #fff; }
    h1 { font-size: 18px; margin-bottom: 4px; }
    .meta { color: #667085; font-size: 11px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; table-layout: auto; }
    th, td { border: 1px solid #dfe3eb; padding: 4px 6px; text-align: left; vertical-align: middle; overflow-wrap: break-word; }
    th { background: #f5f7fa; color: #4b5563; font-weight: 600; white-space: nowrap; }
    tr:nth-child(even) td { background: #fafbfc; }
    th[hidden], td[hidden] { display: none; }
    .image-cell { width: 80px; text-align: center; }
    td.image-cell img { width: 72px; height: 72px; object-fit: cover; border-radius: 4px; display: block; margin: 0 auto; }
    .number-cell { text-align: right; white-space: nowrap; }
    .turnover-cell { text-align: center; white-space: normal; overflow-wrap: anywhere; }
    @page { size: landscape; margin: 6mm; }
    @media print {
      body { padding: 0; background: #fff; }
      .no-print { display: none !important; }
      .report-content { max-width: none; margin: 0; padding: 0; }
      table { font-size: 8px; }
      th, td { padding: 2px 3px; }
      th { white-space: normal; }
      .image-cell { width: 56px; }
      td.image-cell img { width: 48px; height: 48px; }
      h1 { font-size: 14px; }
      .meta { font-size: 8px; margin-bottom: 8px; }
    }
  </style>
</head>
<body>
  <section class="settings-panel no-print">
    <div class="settings-header">
      <div class="settings-title">${escapeHtml(pageText.settings)}</div>
      <button id="print-button" class="print-button" type="button">${escapeHtml(pageText.print)}</button>
    </div>
    ${allowPrintCoefficient ? `
    <div class="setting-row">
      <div class="setting-label">${escapeHtml(pageText.costCoefficient)}</div>
      <div class="setting-content">
        <input id="cost-coefficient" class="coefficient-input" type="number" value="1" step="0.01" />
        <div class="setting-hint">${escapeHtml(pageText.costHint)}</div>
      </div>
    </div>` : ''}
    <div class="setting-row">
      <div class="setting-label">${escapeHtml(pageText.visibleColumns)}</div>
      <div class="setting-content column-options">${columnOptionsHtml}</div>
    </div>
  </section>
  <main class="report-content">
    <h1>${escapeHtml(title)}</h1>
    <div class="meta">${escapeHtml(metaText)}</div>
    <table><thead><tr>${headerHtml}</tr></thead><tbody>${rowsHtml}</tbody></table>
  </main>
  <script>
    (function () {
      var toggles = Array.prototype.slice.call(document.querySelectorAll('[data-column-toggle]'));
      var coefficientInput = document.getElementById('cost-coefficient');
      var printButton = document.getElementById('print-button');

      function syncColumns() {
        toggles.forEach(function (toggle) {
          var cells = document.querySelectorAll('[data-column="' + toggle.value + '"]');
          Array.prototype.forEach.call(cells, function (cell) {
            cell.hidden = !toggle.checked;
          });
        });
      }

      function syncCostValues() {
        if (!coefficientInput) return;
        var coefficient = Number(coefficientInput.value);
        var isValid = coefficientInput.value.trim() !== '' && Number.isFinite(coefficient);
        var formatter = new Intl.NumberFormat('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
        var values = document.querySelectorAll('[data-cost-value]');
        Array.prototype.forEach.call(values, function (valueElement) {
          var rawValue = valueElement.getAttribute('data-cost-value');
          var cost = Number(rawValue);
          valueElement.textContent = isValid && rawValue !== '' && Number.isFinite(cost)
            ? '$' + formatter.format(cost * coefficient)
            : '--';
        });
      }

      toggles.forEach(function (toggle) {
        toggle.addEventListener('change', syncColumns);
      });
      if (coefficientInput) coefficientInput.addEventListener('input', syncCostValues);
      printButton.addEventListener('click', function () {
        if (!toggles.some(function (toggle) { return toggle.checked; })) {
          window.alert('${escapeHtml(pageText.emptyColumns)}');
          return;
        }
        if (coefficientInput && (coefficientInput.value.trim() === '' || !Number.isFinite(Number(coefficientInput.value)))) {
          window.alert('${escapeHtml(pageText.invalidCoefficient)}');
          coefficientInput.focus();
          return;
        }
        window.print();
      });

      syncColumns();
      syncCostValues();
    })();
  <\/script>
</body>
</html>
    `)
    printWindow.document.close()
    proxy.$modal.msgSuccess(tr('批量导出成功'))
  } catch (e) {
    proxy.$modal.msgError(e?.message || tr('批量导出失败'))
  } finally {
    batchExportPdfLoading.value = false
  }
}

const handleQuery = () => {
  clearInventorySelectionWhenNotBatching()
  queryParams.value.pageNum = 1
  getList()
}

const handleSnapshotDateChange = () => {
  clearInventorySelection()
  queryParams.value.pageNum = 1
  getList()
}

let suppressSortChangeQuery = false

const applyDefaultInventorySort = () => {
  queryParams.value.orderByColumn = DEFAULT_INVENTORY_SORT.prop
  queryParams.value.isAsc = DEFAULT_INVENTORY_SORT.order
}

const resetQuery = () => {
  clearInventorySelectionWhenNotBatching()
  filterable.value = true
  filterNonZero.value = false
  proxy.resetForm('queryRef')
  applyDefaultInventorySort()
  queryParams.value.pageNum = 1
  nextTick(() => {
    suppressSortChangeQuery = true
    tableRef.value?.sort?.(DEFAULT_INVENTORY_SORT.prop, DEFAULT_INVENTORY_SORT.order)
    suppressSortChangeQuery = false
    getList()
  })
}

const handleColumnSortChange = ({ prop, order }) => {
  queryParams.value.orderByColumn = prop || undefined
  queryParams.value.isAsc = order === 'ascending' ? 'ascending' : order === 'descending' ? 'descending' : undefined
  if (suppressSortChangeQuery) return
  clearInventorySelectionWhenNotBatching()
  queryParams.value.pageNum = 1
  getList()
}

const handleSortTypeChange = (e) => {
  if (e === 'warehouse') {
    rowSpanArray.value = ['warehouseGroupKey', 'warehouseItemGroupKey']
  } else if (e === 'item') {
    rowSpanArray.value = ['itemGroupKey', 'skuGroupKey', 'skuWarehouseGroupKey']
  }
  clearInventorySelectionWhenNotBatching()
  queryParams.value.pageNum = 1
  getList()
}

const refreshInventoryFilter = () => {
  clearInventorySelectionWhenNotBatching()
  queryParams.value.pageNum = 1
  getList()
}

const handleChangeFilterNonZero = (checked) => {
  if (checked) filterable.value = false
  refreshInventoryFilter()
}

const handleChangeFilterZero = (checked) => {
  if (checked) filterNonZero.value = false
  refreshInventoryFilter()
}

const toggleBatchMode = () => {
  batchMode.value = !batchMode.value
  if (!batchMode.value) {
    clearInventorySelection()
  } else {
    suppressInventorySelectionChange = true
    restoreInventorySelection()
  }
}

const handleBatchPublish = () => {
  if (selectedRows.value.length === 0) {
    proxy.$modal.msgWarning(tr('请先勾选商品'))
    return
  }
  const publishableRows = selectedRows.value.filter(row => getItemImage(row))
  const noImageCount = selectedRows.value.length - publishableRows.length
  if (noImageCount > 0) {
    proxy.$modal.msgWarning(tr('{count} 个商品没有图片，无法上架').replace('{count}', noImageCount))
  }
  const skuIds = [...new Set(publishableRows.map(r => r.skuId).filter(Boolean))]
  if (skuIds.length === 0) {
    proxy.$modal.msgWarning(tr('勾选的商品都没有图片，无法上架'))
    return
  }
  publishDialogRef.value?.openWithSkus(skuIds)
}

const tr = (text) => translateByMap(text, settingsStore.language || 'zh-cn')

async function initSupplierData() {
  try {
    const res = await getCurrentSupplier()
    isSupplierUser.value = !!(res.data && res.data.isSupplier)
  } catch (_) {
    isSupplierUser.value = false
  }
  if (!isSupplierUser.value) {
    try {
      const res = await listSupplierNoPage({ status: 0 })
      supplierOptions.value = res.data || []
    } catch (_) {
      supplierOptions.value = []
    }
  }
}

onMounted(async () => {
  await inventoryView.load()
  useWmsStore().getWarehouseList()
  useWmsStore().getItemBrandList()
  useWmsStore().getItemCategoryList()
  useWmsStore().getItemCategoryTreeList()
  initSupplierData()
  applyRouteSkuFilter()
  getList()
})

onActivated(() => {
  if (applyRouteSkuFilter()) getList()
})

</script>
<style scoped lang="scss">
.inventory-price-header {
  display: inline-flex;
  align-items: center;
}

.inventory-price-info {
  margin-left: 4px;
  color: var(--el-text-color-placeholder, #a8abb2);
  font-size: 14px;
  cursor: help;
}
.page-title {
  font-size: large;
}

.warehouse-location__room {
  font-weight: 700;
}

.sku-count-label {
  color: var(--el-text-color-regular, #606266);
  font-size: 14px;
  white-space: nowrap;
}

.mt12 {
  margin-top: 12px;
}

.statistic-query-form :deep(.el-form-item) {
  margin-bottom: 18px;
}
.statistic-query-form :deep(.purchaser-search) {
  width: 100%;
}
.statistic-query-form :deep(.purchaser-search .el-input__inner),
.statistic-query-form :deep(.purchaser-search .el-input__wrapper) {
  cursor: text;
}

.inventory-statistic-page.is-en .statistic-query-form :deep(.el-form-item__label) {
  white-space: nowrap;
  flex-wrap: nowrap;
  line-height: 32px;
  justify-content: flex-end;
  word-break: keep-all;
  overflow-wrap: normal;
}

.inventory-statistic-page.is-en .statistic-query-form :deep(.el-form-item__content) {
  min-width: 0;
}

.inventory-statistic-page .action-btn {
  min-width: 88px;
}

.inventory-statistic-page.is-en .action-btn {
  min-width: 108px;
}

.query-price-range {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
}

.query-price-range-item {
  flex: 1;
  margin-bottom: 0 !important;
}

.query-price-range-separator {
  flex: 0 0 auto;
  color: var(--el-text-color-secondary, #909399);
}

.table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
}

.toolbar-filters-summary {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px 12px;
  min-width: 0;
}

.inventory-summary {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  line-height: 32px;
}

.inventory-summary-label {
  color: var(--el-text-color-regular, #606266);
}

.inventory-summary-value {
  font-size: 18px;
  font-weight: 600;
  color: var(--el-color-primary);
}

.inventory-summary-separator {
  margin: 0 12px;
  color: var(--el-border-color-darker, #d4d7de);
}

.inventory-summary-info {
  margin-left: 8px;
  color: var(--el-text-color-placeholder, #a8abb2);
  cursor: help;
}

.toolbar-left {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
}

.toolbar-right {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  flex: 1 1 760px;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}

@media (max-width: 768px) {
  .toolbar-right,
  .toolbar-filters-summary,
  .inventory-summary {
    justify-content: flex-start;
  }
}

.toolbar-right :deep(.el-checkbox) {
  margin-right: 0;
  height: auto;
  white-space: nowrap;
}

.toolbar-right :deep(.el-checkbox__label) {
  padding-left: 6px;
  white-space: nowrap;
}

.is-en .toolbar-right :deep(.el-button) {
  padding: 8px 12px;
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
  white-space: nowrap;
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

.statistic-table {
  width: 100%;
}

.inventory-statistic-page.is-en .statistic-table :deep(.cell) {
  word-break: normal;
}

:deep(.vertical-top-cell) {
  vertical-align: top;
}

.copyable-cell {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.copyable-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.copy-btn {
  flex: 0 0 auto;
  padding: 0;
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

.detail-drawer-body {
  min-height: 320px;
}

.detail-drawer-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-right: 36px;
}

.detail-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 18px;
  margin-bottom: 18px;
  border-bottom: 1px solid var(--el-border-color-lighter, #ebeef5);
}

.detail-title {
  margin: 0 0 8px;
  font-size: 24px;
  line-height: 1.3;
  font-weight: 700;
  color: var(--el-text-color-primary, #303133);
}

.detail-subtitle {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--el-text-color-secondary, #909399);
}

.condition-mark {
  min-width: 88px;
  text-align: right;
  color: var(--el-text-color-secondary, #909399);
}

.condition-mark strong {
  display: block;
  margin-top: 4px;
  font-size: 36px;
  line-height: 1;
  color: var(--el-text-color-primary, #303133);
}

.detail-field-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--el-border-color-lighter, #ebeef5);
  border-left: 1px solid var(--el-border-color-lighter, #ebeef5);
  margin-bottom: 24px;
}

.detail-field {
  min-width: 0;
  display: grid;
  grid-template-columns: 140px minmax(0, 1fr);
  border-right: 1px solid var(--el-border-color-lighter, #ebeef5);
  border-bottom: 1px solid var(--el-border-color-lighter, #ebeef5);
}

.is-en .detail-field {
  grid-template-columns: 168px minmax(0, 1fr);
}

.is-en .detail-field-label {
  white-space: nowrap;
}

.is-en .detail-drawer-header :deep(.el-button) {
  white-space: nowrap;
}

.detail-field.is-wide {
  grid-column: 1 / -1;
}

.detail-field.is-break {
  grid-column-start: 1;
}

.detail-field-label {
  display: flex;
  align-items: center;
  padding: 14px 16px 14px 20px;
  background: var(--el-fill-color-light, #f5f7fa);
  color: var(--el-text-color-regular, #606266);
  font-weight: 600;
  line-height: 1.5;
}

.detail-field-value {
  min-width: 0;
  display: flex;
  align-items: center;
  padding: 14px 20px 14px 16px;
  color: var(--el-text-color-primary, #303133);
  line-height: 1.5;
  word-break: break-word;
}

.accessory-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.detail-image-section {
  margin-top: 8px;
}

.detail-section-title {
  margin-bottom: 12px;
  color: var(--el-text-color-secondary, #909399);
}

.detail-image-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 14px;
}

.turnover-days-alert {
  color: #f56c6c;
  font-weight: 700;
}

.profit-margin-alert {
  color: #e6a23c;
  font-weight: 700;
}

:global(.el-image-viewer__actions) {
  width: 374px;
  padding-right: 112px;
}

.inventory-preview-actions {
  position: absolute;
  z-index: 2;
  left: calc(50% + 92px);
  bottom: 30px;
  height: 44px;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0;
}

.inventory-preview-action {
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  color: #fff;
  background: transparent;
  font-size: 22px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.inventory-preview-action:hover {
  opacity: 0.72;
}

.detail-image {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 6px;
  background: var(--el-fill-color-light, #f5f7fa);
}

.detail-image-card {
  position: relative;
  min-width: 0;
}

.detail-empty {
  min-height: 96px;
  border: 1px dashed var(--el-border-color, #dcdfe6);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary, #909399);
}

</style>
