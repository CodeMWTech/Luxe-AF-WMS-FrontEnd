<template>
  <div class="app-container supplier-settlement-page">
    <el-alert
      :title="text('智能结算只按弹窗中选择的供货商生成明细。确认后保存结算单和明细，并更新 SKU 累计已结算金额；当前不调用外部付款。', 'Smart settlement uses only the supplier selected in its dialog. Confirmation saves the order and details and updates each SKU settled total; no external payment is made.')"
      type="info"
      show-icon
      :closable="false"
      class="page-alert"
    />

    <el-form
      v-if="identityResolved"
      ref="queryRef"
      :model="queryParams"
      :inline="true"
      label-width="92px"
      class="query-form"
    >
      <div class="query-form__row">
        <el-form-item :label="text('商品名称', 'Item')" prop="itemName">
          <el-input v-model="queryParams.itemName" :placeholder="text('请输入商品名称', 'Enter item name')" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="SKU" prop="skuCode">
          <el-input v-model="queryParams.skuCode" placeholder="SKU" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item v-if="identityResolved && !isSupplierUser" :label="text('供货商', 'Supplier')" prop="supplierId">
          <el-select v-model="queryParams.supplierId" :placeholder="text('全部供货商', 'All suppliers')" clearable filterable>
            <el-option v-for="supplier in supplierOptions" :key="supplier.id" :label="supplierDisplayName(supplier)" :title="supplier.supplierName" :value="supplier.id" />
          </el-select>
        </el-form-item>
        <el-form-item :label="text('统计状态', 'Status')" prop="quantityStatus">
          <el-select
            v-model="queryParams.quantityStatus"
            :placeholder="text('全部状态', 'All statuses')"
            clearable
            class="status-filter"
            popper-class="status-filter-popper"
          >
            <el-option v-for="option in statusOptions" :key="option.value" :label="option.label" :value="option.value">
              <span>{{ option.label }}</span>
              <el-tooltip :content="option.tip" placement="right" :show-after="200">
                <el-icon class="status-option__info" @click.stop><InfoFilled /></el-icon>
              </el-tooltip>
            </el-option>
          </el-select>
        </el-form-item>
      </div>
      <div class="query-form__row">
        <el-form-item :label="text('商品上架时间', 'Item listed at')" label-width="118px" class="listed-time-filter">
          <el-date-picker
            class="listed-time-picker"
            v-model="createdTimeRange"
            type="datetimerange"
            value-format="YYYY-MM-DD HH:mm:ss"
            :range-separator="text('至', 'to')"
            :start-placeholder="text('开始时间', 'Start time')"
            :end-placeholder="text('结束时间', 'End time')"
            clearable
          />
        </el-form-item>
        <el-form-item :label="text('售卖时间', 'Sold at')" class="listed-time-filter">
          <el-date-picker
            class="listed-time-picker"
            v-model="soldTimeRange"
            type="datetimerange"
            value-format="YYYY-MM-DD HH:mm:ss"
            :range-separator="text('至', 'to')"
            :start-placeholder="text('开始时间', 'Start time')"
            :end-placeholder="text('结束时间', 'End time')"
            clearable
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="handleQuery">{{ text('查询', 'Search') }}</el-button>
          <el-button icon="Refresh" @click="resetQuery">{{ text('重置', 'Reset') }}</el-button>
          <el-button
            type="info"
            icon="Download"
            :loading="exportLoading"
            :disabled="loading || total === 0"
            @click="handleExport"
            v-hasPermi="['wms:vendor:list']"
          >{{ text('\u5bfc\u51fa\u5168\u90e8', 'Export all') }}</el-button>
          <el-button
            v-if="canPreviewSettlement"
            type="success"
            icon="Money"
            :loading="previewLoading && settlementEntryMode === 'smart'"
            @click="openSettlementPreview"
          >{{ text('智能结算', 'Smart settlement') }}</el-button>
          <el-button
            v-if="canPreviewSettlement"
            type="warning"
            icon="Plus"
            :loading="previewLoading && settlementEntryMode === 'manual'"
            @click="openManualSettlement"
          >{{ text('手动结算', 'Manual settlement') }}</el-button>
        </el-form-item>
      </div>
    </el-form>

    <div
      v-loading="loading"
      element-loading-custom-class="purchased-loading-mask"
      class="purchased-data-section"
    >
      <div class="summary-grid is-stock">
        <div v-for="card in stockCards" :key="card.key" class="summary-card" :class="card.className">
          <div class="summary-card-label">
            <span>{{ card.label }}</span>
            <el-tooltip v-if="card.tip" :content="card.tip" placement="top">
              <el-icon class="summary-card-info" tabindex="0" :aria-label="card.tip"><InfoFilled /></el-icon>
            </el-tooltip>
          </div>
          <strong>{{ quantity(card.value) }}</strong>
        </div>
      </div>
      <div v-if="salesCards.length" class="summary-grid is-sales">
        <div v-for="card in salesCards" :key="card.key" class="summary-card" :class="card.className">
          <div class="summary-card-label">
            <span>{{ card.label }}</span>
            <el-tooltip v-if="card.tip" :content="card.tip" placement="top">
              <el-icon class="summary-card-info" tabindex="0" :aria-label="card.tip"><InfoFilled /></el-icon>
            </el-tooltip>
          </div>
          <strong>{{ quantity(card.value) }}</strong>
        </div>
      </div>
      <div class="summary-grid is-money">
        <div
          v-for="card in moneyCards"
          :key="card.key"
          class="summary-card is-clickable"
          :class="[card.className, { 'is-on': expandedMoneyKey === card.key }]"
          role="button"
          tabindex="0"
          @click="onMoneyCardClick(card)"
          @keyup.enter="onMoneyCardClick(card)"
        >
          <div class="summary-card-label">
            <span>{{ card.label }}</span>
            <el-tooltip v-if="card.tip" :content="card.tip" placement="top">
              <el-icon class="summary-card-info" tabindex="0" :aria-label="card.tip" @click.stop><InfoFilled /></el-icon>
            </el-tooltip>
          </div>
          <strong>{{ money(card.value) }}</strong>
        </div>
      </div>
      <div v-if="activeMoneyCard" class="summary-explain" :class="{ 'is-pending': activeMoneyCard.breakdown }">
        <div class="summary-explain__head">
          <b>{{ activeMoneyCard.label }}</b>
          <el-button size="small" @click.stop="expandedMoneyKey = ''">{{ text('收起说明', 'Hide') }}</el-button>
        </div>

        <!-- 待结算/抵扣：先用四张来源卡给出结论，细节说明折叠在后面 -->
        <template v-if="activeMoneyCard.breakdown">
          <div class="pending-total">
            <div class="pending-total__main">
              <span>{{ text('按出库口径的应付 / 应抵扣余额', 'Payable or deductible balance by outbound basis') }}</span>
              <strong :class="pendingTotalSign">{{ money(activeMoneyCard.value) }}</strong>
            </div>
            <div class="pending-total__bar">
              <span
                v-for="row in activeMoneyCard.breakdown.rows"
                v-show="pendingShare(row.amount) > 0"
                :key="'bar-' + row.case"
                class="pending-total__seg"
                :class="row.sign"
                :style="{ width: pendingShare(row.amount) + '%' }"
                :title="`${row.case} ${money(row.amount)}`"
              />
            </div>
            <p class="pending-total__legend">
              <span v-for="row in activeMoneyCard.breakdown.rows" :key="'lg-' + row.case" class="pending-total__legend-item" :class="row.sign">
                <i />{{ money(row.amount) }}
              </span>
            </p>
          </div>

          <div class="pending-source-grid">
            <div
              v-for="(row, index) in activeMoneyCard.breakdown.rows"
              :key="row.case"
              class="pending-source-card"
              :class="row.sign"
            >
              <header class="pending-source-card__head">
                <span class="pending-source-card__badge">{{ index + 1 }}</span>
                <el-icon class="pending-source-card__icon" :size="16">
                  <component :is="pendingSourceIcon(row.sign, index)" />
                </el-icon>
              </header>
              <span class="pending-source-card__label">{{ row.case }}</span>
              <strong class="pending-source-card__amount">{{ money(row.amount) }}</strong>
              <div class="pending-source-card__meta">
                <span class="pending-source-card__share">{{ pendingShare(row.amount) }}%</span>
                <span class="pending-source-card__basis">{{ row.basis }}</span>
              </div>
            </div>
          </div>
          <p class="summary-explain__note">{{ activeMoneyCard.breakdown.note }}</p>

          <!-- 算法说明：和四张卡一一对应，编号一致，不折叠 -->
          <div class="pending-source-detail">
            <p class="pending-source-detail__title">{{ text('每一类是怎么算的', 'How each source is calculated') }}</p>
            <ol>
              <li v-for="(row, index) in activeMoneyCard.breakdown.rows" :key="'detail-' + row.case" :class="row.sign">
                <span class="pending-source-detail__badge">{{ index + 1 }}</span>
                <div>
                  <b>{{ row.case }}</b>
                  <p>{{ row.basis }}</p>
                </div>
              </li>
            </ol>
          </div>
        </template>

        <!-- 本项整体口径：金额含义、公式、为什么这样算，始终显示 -->
        <div class="summary-explain__body">
          <p class="summary-explain__lead">{{ activeMoneyCard.meaning }}</p>
          <p class="summary-explain__formula">{{ activeMoneyCard.formula }}</p>
          <p class="summary-explain__why">{{ activeMoneyCard.why }}</p>
        </div>

        <table v-if="activeMoneyCard.example" class="summary-explain__example">
          <thead>
            <tr>
              <th>{{ text('情形', 'Case') }}</th>
              <th>{{ text('计算要点', 'Basis') }}</th>
              <th>{{ text('本项结果', 'Result') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in activeMoneyCard.example.rows" :key="row.case">
              <td>{{ row.case }}</td>
              <td>{{ row.basis }}</td>
              <td :class="row.sign">{{ row.result }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="activeMoneyCard.example" class="summary-explain__note">{{ activeMoneyCard.example.note }}</p>
      </div>

      <el-table :data="rows" border stripe class="overview-table">
      <el-table-column :label="text('商品', 'Item')" min-width="260" fixed="left">
        <template #default="{ row }">
          <div class="item-cell">
            <el-image
              class="item-image"
              :src="row.mainThumbUrl || row.mainImageUrl"
              :preview-src-list="row.mainImageUrl ? [row.mainImageUrl] : []"
              preview-teleported
              fit="cover"
            >
              <template #error><div class="image-empty">-</div></template>
            </el-image>
            <div class="item-meta">
              <strong>{{ row.itemName || '-' }}</strong>
              <span>{{ row.brandName || '-' }}<template v-if="row.categoryName"> · {{ row.categoryName }}</template></span>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column :label="text('供货商', 'Supplier')" prop="supplierName" :formatter="supplierDisplayName" min-width="150" show-overflow-tooltip />
      <el-table-column label="SKU" prop="skuCode" min-width="145" show-overflow-tooltip />
      <el-table-column :label="text('商品个数', 'Added')" align="right" min-width="105">
        <template #default="{ row }">
          <el-link v-if="canOpenSkuPage('product', row)" type="primary" :underline="false" class="sku-metric-link" @click.stop="openSkuPage('product', row)">
            {{ quantity(row.productQuantity) }}
          </el-link>
          <span v-else>{{ quantity(row.productQuantity) }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="text('在途中', 'In transit')" align="right" min-width="105">
        <template #default="{ row }"><span class="warning-text">{{ quantity(row.unreceivedQuantity) }}</span></template>
      </el-table-column>
      <el-table-column :label="text('已入库', 'Inbound')" align="right" min-width="100">
        <template #default="{ row }">
          <el-link v-if="canOpenSkuPage('received', row)" type="primary" :underline="false" class="sku-metric-link" @click.stop="openSkuPage('received', row)">
            {{ quantity(row.receivedQuantity) }}
          </el-link>
          <span v-else>{{ quantity(row.receivedQuantity) }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="text('商品上架时间', 'Item listed at')" align="center" min-width="170">
        <template #default="{ row }">{{ displayTime(row.createdTime) }}</template>
      </el-table-column>
      <el-table-column :label="text('入库时间', 'Inbound time')" align="center" min-width="170">
        <template #default="{ row }">{{ displayTime(row.firstReceiptTime) }}</template>
      </el-table-column>
      <el-table-column :label="text('在仓', 'In stock')" align="right" min-width="90">
        <template #default="{ row }">
          <el-link v-if="canOpenSkuPage('inventory', row)" type="primary" :underline="false" class="sku-metric-link" @click.stop="openSkuPage('inventory', row)">
            {{ quantity(row.inventoryQuantity) }}
          </el-link>
          <span v-else>{{ quantity(row.inventoryQuantity) }}</span>
        </template>
      </el-table-column>
      <el-table-column v-if="identityResolved && !isSupplierUser" :label="text('平台已售', 'Platform sold')" align="right" min-width="115">
        <template #default="{ row }">
          <el-link v-if="canOpenSkuPage('platformSold', row)" type="primary" :underline="false" class="sku-metric-link" @click.stop="openSkuPage('platformSold', row)">
            {{ quantity(row.platformSoldQuantity) }}
          </el-link>
          <span v-else>{{ quantity(row.platformSoldQuantity) }}</span>
        </template>
      </el-table-column>
      <el-table-column v-if="identityResolved && !isSupplierUser" :label="text('平台外已售', 'Off-platform sold')" align="right" min-width="135">
        <template #default="{ row }">
          <el-link v-if="canOpenSkuPage('offPlatformSold', row)" type="primary" :underline="false" class="sku-metric-link" @click.stop="openSkuPage('offPlatformSold', row)">
            {{ quantity(row.offPlatformSoldQuantity) }}
          </el-link>
          <span v-else>{{ quantity(row.offPlatformSoldQuantity) }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="isSupplierUser ? text('已售', 'Sold') : text('已售合计', 'Total sold')" align="right" min-width="105">
        <template #default="{ row }">
          <span>{{ quantity(row.soldQuantity) }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="text('最后售卖时间', 'Last sold at')" align="center" min-width="170">
        <template #default="{ row }">{{ displayTime(row.lastSoldTime) }}</template>
      </el-table-column>
      <el-table-column :label="text('退货', 'Returned')" align="right" min-width="90">
        <template #default="{ row }">
          <el-link v-if="canOpenSkuPage('returned', row)" type="danger" :underline="false" class="sku-metric-link" @click.stop="openSkuPage('returned', row)">
            {{ quantity(row.returnedQuantity) }}
          </el-link>
          <span v-else :class="{ 'danger-text': Number(row.returnedQuantity) > 0 }">{{ quantity(row.returnedQuantity) }}</span>
        </template>
      </el-table-column>
      <el-table-column :label="text('结算单价', 'Unit cost')" align="right" min-width="110">
        <template #default="{ row }">{{ money(row.unitCost) }}</template>
      </el-table-column>
      <el-table-column :label="text('已结算价格', 'Settled')" align="right" min-width="125">
        <template #default="{ row }">{{ money(row.settledAmount) }}</template>
      </el-table-column>
      <el-table-column :label="text('总结算价格', 'Total payable')" align="right" min-width="145">
        <template #default="{ row }">{{ money(row.totalSettlementAmount) }}</template>
      </el-table-column>
      <el-table-column :label="text('待结算/抵扣', 'Pending / deduction')" align="right" min-width="160" fixed="right">
        <template #default="{ row }">
          <el-tag :type="settlementTagType(row.pendingSettlementAmount)" effect="plain">
            {{ money(row.pendingSettlementAmount) }}
          </el-tag>
        </template>
      </el-table-column>
      </el-table>

      <div v-show="total > 0" class="supplier-pagination">
        <pagination
          :total="total"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          @pagination="loadData"
        />
      </div>
    </div>

    <el-dialog
      v-model="supplierSelectVisible"
      :title="settlementEntryMode === 'manual'
        ? text('选择手动结算供货商', 'Select supplier for manual settlement')
        : text('选择结算供货商', 'Select settlement supplier')"
      width="480px"
      append-to-body
      destroy-on-close
    >
      <el-alert
        :title="settlementEntryMode === 'manual'
          ? text('手动结算不会加载该供货商全部智能结算明细，进入后直接搜索并勾选要强制结算的 SKU。', 'Manual settlement skips the full smart-settlement list and opens SKU search for forced settlement.')
          : text('智能结算不会使用当前列表的商品、SKU、状态或时间筛选，只结算这里选择的供货商。', 'Smart settlement ignores the current item, SKU, status and date filters, and uses only the supplier selected here.')"
        type="info"
        show-icon
        :closable="false"
        class="preview-alert"
      />
      <el-form ref="supplierSelectRef" :model="settlementSelection" :rules="settlementSelectionRules" label-width="90px">
        <el-form-item :label="text('供货商', 'Supplier')" prop="supplierId">
          <el-select
            v-model="settlementSelection.supplierId"
            :placeholder="text('请选择供货商', 'Select a supplier')"
            filterable
            style="width: 100%"
          >
            <el-option v-for="supplier in supplierOptions" :key="supplier.id" :label="supplierDisplayName(supplier)" :title="supplier.supplierName" :value="supplier.id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="supplierSelectVisible = false">{{ text('取消', 'Cancel') }}</el-button>
        <el-button type="primary" :loading="previewLoading" @click="loadSettlementPreview">
          {{ settlementEntryMode === 'manual'
            ? text('选择强制结算 SKU', 'Select forced-settlement SKUs')
            : text('生成结算明细', 'Generate details') }}
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="previewVisible"
      :title="settlementEntryMode === 'manual'
        ? text('手动结算预览', 'Manual settlement preview')
        : text('智能结算金额预览', 'Smart settlement preview')"
      width="92%"
      top="4vh"
      append-to-body
      destroy-on-close
    >
      <el-alert
        :title="text('可取消勾选、同步或手工添加 SKU，并编辑本次待结算金额和备注。发起结算只保存为待结算草稿；确认结算后才更新对应 SKU 累计已结算金额。', 'You can select or add SKUs and edit the current amount and remark. Initiating saves a draft; confirming updates SKU settled totals.')"
        type="warning"
        show-icon
        :closable="false"
        class="preview-alert"
      />
      <el-alert
        v-if="isStaleDraft"
        :title="text(`该待结算单使用结算规则 v${settlementPreview.contractVersion || '-'}，当前规则为 v${settlementPreview.latestContractVersion || '-'}。为避免按过期规则结算，不能直接发起或确认；请重新生成结算明细。原待结算单不会被自动删除。`, `This pending settlement uses rule v${settlementPreview.contractVersion || '-'}, while the current rule is v${settlementPreview.latestContractVersion || '-'}. To prevent settlement with an outdated rule, it cannot be initiated or confirmed. Regenerate the settlement details instead; the original draft will not be deleted automatically.`)"
        type="error"
        show-icon
        :closable="false"
        class="preview-alert preview-stale-alert"
      />
      <el-descriptions :column="4" border class="preview-summary">
        <el-descriptions-item :label="text('供货商', 'Supplier')">{{ supplierDisplayName(settlementPreview) || text('多个供货商', 'Multiple suppliers') }}</el-descriptions-item>
        <el-descriptions-item label="SKU">{{ settlementPreview.skuCount || 0 }}</el-descriptions-item>
        <el-descriptions-item :label="text('全部商品数量', 'All product qty')">{{ quantity(settlementPreview.productQuantity) }}</el-descriptions-item>
        <el-descriptions-item :label="text('平台外已售数量', 'Off-platform sold qty')">{{ quantity(settlementPreview.offPlatformSoldQuantity) }}</el-descriptions-item>
        <el-descriptions-item :label="text('平台已售数量', 'Platform sold qty')">{{ quantity(settlementPreview.platformSoldQuantity) }}</el-descriptions-item>
        <el-descriptions-item :label="text('已售总数量', 'Total sold qty')">{{ quantity(settlementPreview.soldQuantity) }}</el-descriptions-item>
        <el-descriptions-item :label="text('退货数量', 'Returned qty')">{{ quantity(settlementPreview.returnedQuantity) }}</el-descriptions-item>
        <el-descriptions-item :label="text('销售成本总额', 'Gross cost')">{{ money(settlementPreview.grossAmount) }}</el-descriptions-item>
        <el-descriptions-item :label="text('退货抵扣', 'Return deduction')">{{ money(settlementPreview.returnDeductionAmount) }}</el-descriptions-item>
        <el-descriptions-item :label="text('总结算价格', 'Total settlement value')">{{ money(settlementPreview.totalSettlementAmount) }}</el-descriptions-item>
        <el-descriptions-item :label="text('累计已结算', 'Settled')">{{ money(settlementPreview.settledAmount) }}</el-descriptions-item>
        <el-descriptions-item :label="text('本次待结算', 'Pending')">
          <strong :class="Number(settlementPreview.pendingSettlementAmount) < 0 ? 'danger-text' : 'success-text'">{{ money(settlementPreview.pendingSettlementAmount) }}</strong>
        </el-descriptions-item>
      </el-descriptions>

      <div class="settlement-dates">
        <div class="settlement-date-field">
          <span>{{ text('执行日期', 'Execution date') }}</span>
          <el-date-picker v-model="settlementExecutionDate" type="date" value-format="YYYY-MM-DD"
            :placeholder="text('选择执行日期', 'Select execution date')" :clearable="false" />
          <small>{{ text('默认是洛杉矶当天，可按实际业务日期修改。', 'Defaults to today in Los Angeles and can be changed.') }}</small>
        </div>
        <div class="settlement-date-field">
          <span>{{ text('付款日期', 'Payment date') }}</span>
          <el-date-picker v-model="settlementPaymentDate" type="date" value-format="YYYY-MM-DD"
            :placeholder="text('尚未付款可留空', 'Leave blank if unpaid')" clearable />
          <small>{{ text('填写银行账单对应的实际付款日期。', 'Enter the actual bank payment date.') }}</small>
        </div>
        <div class="settlement-memo-field">
          <span>{{ text('结算备注', 'Memo') }}</span>
          <el-input
            v-model="settlementMemo"
            type="textarea"
            :rows="2"
            maxlength="500"
            show-word-limit
            :placeholder="text('整单备注，可选，最多 500 字', 'Optional settlement memo, up to 500 characters')"
          />
        </div>
      </div>

      <div class="settlement-target">
        <span class="settlement-target__label">{{ text('本次结算金额', 'Current settlement amount') }}</span>
        <div
          class="settlement-target__input-wrap"
          :class="{ 'is-blocked': !canEnterSettlementTarget }"
          @click="handleSettlementTargetAreaClick"
        >
          <el-input-number
            v-model="settlementTargetAmount"
            :min="canEnterSettlementTarget ? 0.01 : 0"
            :max="settlementTargetInputMax"
            :precision="2"
            :controls="false"
            :disabled="!canEnterSettlementTarget"
            class="settlement-target__input"
            :placeholder="text('输入本次结算总额', 'Enter total amount')"
            @keyup.enter="applySettlementTarget"
          />
        </div>
        <el-button
          type="primary"
          plain
          :disabled="!hasValidSettlementTarget"
          @click="applySettlementTarget()"
        >{{ text('按上架时间分配', 'Allocate by listing time') }}</el-button>
        <span class="settlement-target__tip">
          {{ text('从已勾选商品中按上架时间从早到晚分配，超额时按勾选项可结算上限分配。', 'Allocates selected items from earliest to latest and caps excess amounts at their available limit.') }}
        </span>
      </div>

      <div class="preview-toolbar">
        <el-button type="warning" plain icon="Plus" @click="openForceSkuDialog">
          {{ settlementEntryMode === 'manual'
            ? text('继续添加 SKU', 'Add more SKUs')
            : text('手工添加 SKU 强制结算', 'Add SKU for forced settlement') }}
        </el-button>
        <el-select v-model="previewTypeFilter" style="width: 160px" @change="previewPagination.pageNum = 1">
          <el-option :label="text('全部类型', 'All types')" value="ALL" />
          <el-option :label="text('正常结算', 'Normal')" value="NORMAL" />
          <el-option :label="text('强制结算', 'Forced')" value="FORCED" />
        </el-select>
        <span class="preview-toolbar__tip">
          {{ text('强制结算金额会计入累计已结算；以后满足正常结算条件时自动扣除。', 'Forced amounts are added to settled totals and deducted from future normal settlements.') }}
        </span>
      </div>

      <el-table
        ref="previewTableRef"
        :data="previewPageLines"
        row-key="skuId"
        border
        stripe
        max-height="520"
        @select="handlePreviewSelect"
        @select-all="handlePreviewSelectAll"
      >
        <el-table-column type="selection" width="52" fixed="left" reserve-selection />
        <el-table-column :label="text('结算类型', 'Type')" width="105" fixed="left">
          <template #default="{ row }">
            <el-tag :type="row.settlementType === 'FORCED' ? 'warning' : 'success'" effect="plain">
              {{ row.settlementType === 'FORCED' ? text('强制结算', 'Forced') : text('正常结算', 'Normal') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column :label="text('供货商', 'Supplier')" prop="supplierName" :formatter="supplierDisplayName" min-width="105" show-overflow-tooltip />
        <el-table-column label="SKU" prop="skuCode" min-width="135" />
        <el-table-column :label="text('商品', 'Item')" prop="itemName" min-width="180" show-overflow-tooltip />
        <el-table-column :label="text('商品上架时间', 'Item listing time')" prop="createdTime" width="175">
          <template #default="{ row }">{{ displayTime(row.createdTime) }}</template>
        </el-table-column>
        <el-table-column :label="text('全部商品数量', 'All product qty')" align="right" width="125">
          <template #default="{ row }">{{ quantity(row.productQuantity) }}</template>
        </el-table-column>
        <el-table-column :label="text('平台外已售数量', 'Off-platform sold qty')" align="right" width="145">
          <template #default="{ row }">{{ quantity(row.offPlatformSoldQuantity) }}</template>
        </el-table-column>
        <el-table-column :label="text('平台已售数量', 'Platform sold qty')" align="right" width="135">
          <template #default="{ row }">{{ quantity(row.platformSoldQuantity) }}</template>
        </el-table-column>
        <el-table-column :label="text('已售总数量', 'Total sold qty')" align="right" width="125">
          <template #default="{ row }">{{ quantity(row.soldQuantity) }}</template>
        </el-table-column>
        <el-table-column v-if="!isSupplierUser" :label="text('平台已售中订单编号', 'Platform sold order numbers')" prop="platformSoldOrderNumbers" min-width="230">
          <template #default="{ row }">
            <template v-if="orderNumberLinks(row).length">
              <span v-for="orderNo in orderNumberLinks(row)" :key="orderNo" class="order-number-link">
                <el-tooltip v-if="canOpenPlatformOrders" :content="platformOrderLinkHint(row, orderNo)" :disabled="platformOrderLinkState(row, orderNo).status === 'ready'">
                  <el-link
                    type="primary"
                    :href="platformOrderLinkState(row, orderNo).url || undefined"
                    target="_blank"
                    rel="noopener noreferrer"
                    :disabled="platformOrderLinkState(row, orderNo).status === 'loading'"
                    @click="handlePlatformOrderLinkClick($event, row, orderNo)"
                  >
                    {{ orderNo }}
                    <span v-if="platformOrderLinkState(row, orderNo).status === 'loading'"> · {{ text('加载中…', 'Loading…') }}</span>
                    <span v-else-if="platformOrderLinkState(row, orderNo).status === 'error'"> · {{ text('重试', 'Retry') }}</span>
                  </el-link>
                </el-tooltip>
                <span v-else>{{ orderNo }}</span>
              </span>
            </template>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column :label="text('退货数量', 'Returned')" align="right" width="100">
          <template #default="{ row }">{{ quantity(row.returnedQuantity) }}</template>
        </el-table-column>
        <el-table-column :label="text('净结算数量', 'Net qty')" align="right" width="115">
          <template #default="{ row }">{{ quantity(row.settleableQuantity) }}</template>
        </el-table-column>
        <el-table-column :label="text('单价（商品管理 Cost）', 'Unit price (Item Cost)')" align="right" width="185" class-name="amount-column">
          <template #default="{ row }">{{ money(row.unitPrice) }}</template>
        </el-table-column>
        <el-table-column :label="text('总结算价格', 'Total settlement')" align="right" width="165" class-name="amount-column">
          <template #default="{ row }">{{ money(row.totalSettlementAmount) }}</template>
        </el-table-column>
        <el-table-column :label="text('已结算', 'Settled')" align="right" width="140" class-name="amount-column">
          <template #default="{ row }">{{ money(row.settledAmount) }}</template>
        </el-table-column>
        <el-table-column :label="text('本次待结算', 'Pending')" align="right" width="165" class-name="amount-column">
          <template #default="{ row }">
            <el-input-number
              :model-value="Number(row.pendingSettlementAmount)"
              :min="settlementAmountMin(row)"
              :max="settlementAmountMax(row)"
              :precision="2"
              :controls="false"
              size="small"
              class="force-amount-input"
              :placeholder="text('输入金额', 'Amount')"
              @update:model-value="value => setPreviewLineAmount(row, value)"
              @change="value => setPreviewLineAmount(row, value)"
            />
          </template>
        </el-table-column>
        <el-table-column :label="text('备注', 'Remark')" min-width="220">
          <template #default="{ row }">
            <el-input
              v-model="row.remark"
              maxlength="500"
              show-word-limit
              clearable
              :placeholder="text('可填写本条结算备注', 'Optional line remark')"
            />
          </template>
        </el-table-column>
        <el-table-column :label="text('操作', 'Actions')" width="90" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.settlementType === 'FORCED'" link type="danger" @click="removeForcedLine(row)">
              {{ text('移除', 'Remove') }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <div v-show="filteredPreviewLines.length > 0" class="preview-pagination">
        <pagination
          :total="filteredPreviewLines.length"
          v-model:page="previewPagination.pageNum"
          v-model:limit="previewPagination.pageSize"
          :page-sizes="[20, 50, 100, 200]"
          :auto-scroll="false"
          @pagination="handlePreviewPagination"
        />
      </div>
      <template #footer>
        <el-button @click="previewVisible = false">{{ text('关闭', 'Close') }}</el-button>
        <el-button type="success" plain icon="Download" :disabled="!selectedPreviewLines.length" @click="exportPreviewExcel">
          {{ text('导出 Excel', 'Export Excel') }}
        </el-button>
        <el-button
          v-if="isStaleDraft"
          type="warning"
          :loading="previewLoading"
          @click="regenerateSettlementPreview"
        >{{ text('重新生成结算明细', 'Regenerate details') }}</el-button>
        <el-button
          v-else
          type="warning"
          plain
          :loading="confirmLoading"
          :disabled="!selectedPreviewLines.length"
          @click="confirmSettlement('DRAFT')"
        >{{ text(`发起结算（${selectedPreviewLines.length}项）`, `Initiate (${selectedPreviewLines.length})`) }}</el-button>
        <el-button
          v-if="!isStaleDraft"
          type="primary"
          :loading="confirmLoading"
          :disabled="!selectedPreviewLines.length"
          @click="confirmSettlement('CONFIRMED')"
        >{{ text(`确认结算（${selectedPreviewLines.length}项）`, `Confirm (${selectedPreviewLines.length})`) }}</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="forceSkuVisible"
      :title="settlementEntryMode === 'manual'
        ? text('选择要结算的 SKU', 'Select SKUs to settle')
        : text('选择强制结算 SKU', 'Select forced-settlement SKUs')"
      width="78%"
      top="7vh"
      append-to-body
      destroy-on-close
    >
      <el-alert
        :title="settlementEntryMode === 'manual'
          ? text('显示当前供货商仍可正常结算或强制结算的已采购 SKU。已售待结按正常结算加入，未出库有剩余金额的按强制结算加入。已结清的不再显示。', 'Shows purchased SKUs that can still be settled normally or by force. Sold pending items are added as normal settlement; unsold remaining amounts are added as forced settlement.')
          : text('仅显示当前供货商仍有剩余可强制结算金额的已采购 SKU，已结清的不再显示；翻页或查询时会保留全部已选项。已在结算明细中的 SKU 会同步原行勾选状态，不会重复新增结算明细。', 'Only purchased SKUs with a positive remaining forced-settlement amount are shown; fully settled SKUs are excluded. Selections are retained across pages and searches. Existing preview SKUs sync their selection instead of creating duplicates.')"
        type="warning"
        show-icon
        :closable="false"
        class="preview-alert"
      />
      <el-form :inline="true" class="force-sku-query">
        <el-form-item label="SKU">
          <el-input v-model="forceSkuQuery.skuCode" clearable @keyup.enter="searchForceSkuCandidates" />
        </el-form-item>
        <el-form-item :label="text('商品', 'Item')">
          <el-input v-model="forceSkuQuery.itemName" clearable @keyup.enter="searchForceSkuCandidates" />
        </el-form-item>
        <el-form-item v-if="settlementEntryMode === 'manual'" :label="text('结算类型', 'Type')">
          <el-select v-model="forceSkuQuery.settleKind" style="width: 160px" @change="searchForceSkuCandidates">
            <el-option :label="text('全部类型', 'All types')" value="ALL" />
            <el-option :label="text('正常结算', 'Normal')" value="NORMAL" />
            <el-option :label="text('强制结算', 'Forced')" value="FORCED" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="searchForceSkuCandidates">{{ text('查询', 'Search') }}</el-button>
          <el-button icon="Refresh" @click="resetForceSkuQuery">{{ text('重置', 'Reset') }}</el-button>
        </el-form-item>
      </el-form>
      <el-table
        ref="forceSkuTableRef"
        v-loading="forceSkuLoading"
        :data="forceSkuRows"
        row-key="skuId"
        border
        stripe
        max-height="460"
        @select="handleForceSkuSelect"
        @select-all="handleForceSkuSelectAll"
      >
        <el-table-column type="selection" width="52" :selectable="canSelectForceSku" />
        <el-table-column v-if="settlementEntryMode === 'manual'" :label="text('结算类型', 'Type')" width="110">
          <template #default="{ row }">
            <el-tag :type="isNormalSettleCandidate(row) ? 'success' : 'warning'" effect="plain">
              {{ isNormalSettleCandidate(row) ? text('正常结算', 'Normal') : text('强制结算', 'Forced') }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="SKU" prop="skuCode" min-width="140" />
        <el-table-column :label="text('商品', 'Item')" prop="itemName" min-width="190" show-overflow-tooltip />
        <el-table-column :label="text('商品数量', 'Product qty')" width="110" align="right">
          <template #default="{ row }">{{ quantity(row.productQuantity) }}</template>
        </el-table-column>
        <el-table-column :label="text('单价', 'Unit price')" width="120" align="right">
          <template #default="{ row }">{{ money(row.unitCost) }}</template>
        </el-table-column>
        <el-table-column :label="text('总结算价格', 'Total settlement')" width="145" align="right">
          <template #default="{ row }">{{ money(row.totalSettlementAmount) }}</template>
        </el-table-column>
        <el-table-column :label="text('累计已结算', 'Settled')" width="135" align="right">
          <template #default="{ row }">{{ money(row.settledAmount) }}</template>
        </el-table-column>
        <el-table-column :label="settlementEntryMode === 'manual' ? text('本次可结算', 'Available now') : text('剩余可强制结算', 'Available to force')" width="165" align="right">
          <template #default="{ row }">{{ money(manualCandidateAmount(row)) }}</template>
        </el-table-column>
      </el-table>
      <div v-show="forceSkuTotal > 0" class="force-sku-pagination">
        <pagination
          :total="forceSkuTotal"
          v-model:page="forceSkuQuery.pageNum"
          v-model:limit="forceSkuQuery.pageSize"
          @pagination="loadForceSkuCandidates"
        />
      </div>
      <template #footer>
        <div class="force-sku-footer">
          <div class="force-sku-selected-summary" role="status" aria-live="polite">
            <span>{{ text('当前勾选结算总额', 'Selected settlement total') }}</span>
            <strong>{{ money(forceSkuSelectedAmount) }}</strong>
            <div class="force-sku-selected-summary__tip">
              {{ settlementEntryMode === 'manual'
                ? text('含跨页勾选；已售待结按正常可结算金额加入，未出库剩余按强制结算金额加入。', 'Includes selections across pages. Sold pending items use the normal amount; unsold remaining amounts use forced settlement.')
                : text('含跨页勾选；已有明细按本次金额，新增 SKU 按剩余可强制结算金额。', 'Includes selections across pages. Existing lines use their current settlement amounts; new SKUs use the remaining amount available to force.') }}
            </div>
          </div>
          <div class="force-sku-footer__actions">
            <el-button @click="forceSkuVisible = false">{{ text('取消', 'Cancel') }}</el-button>
            <el-button type="warning" :disabled="!forceSkuSelected.length" @click="addForcedSkuLines">
              {{ text(`同步/添加（${forceSkuSelected.length}项）`, `Sync/Add (${forceSkuSelected.length})`) }}
            </el-button>
          </div>
        </div>
      </template>
    </el-dialog>

  </div>
</template>

<script setup name="SupplierSettlement">
import { computed, getCurrentInstance, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import { Coin, InfoFilled, RefreshLeft, Van, WarningFilled } from '@element-plus/icons-vue'
import { useRoute, useRouter } from 'vue-router'
import { supplierDisplayName } from '@/utils/supplier'
import { listPlatformOrders } from '@/api/wms/platformOrder'
import { listAllPlatformShops } from '@/api/wms/platformShop'
import { createOrderLinkLoader, orderLinkKey } from './platformOrderLinks'
import { getCurrentSupplier, listSupplierNoPage } from '@/api/wms/supplier'
import {
  confirmSupplierSettlement,
  getSupplierSettlementRecord,
  getSupplierSkuSummary,
  listSupplierSkuOverview,
  previewSupplierSettlement,
  startManualSupplierSettlement
} from '@/api/wms/supplierSettlement'

const { proxy } = getCurrentInstance()
const router = useRouter()
const route = useRoute()
const loading = ref(false)
const exportLoading = ref(false)
const previewLoading = ref(false)
const confirmLoading = ref(false)
const supplierSelectVisible = ref(false)
const previewVisible = ref(false)
const settlementEntryMode = ref('smart')
const supplierSelectRef = ref()
const rows = ref([])
const total = ref(0)
const supplierOptions = ref([])
const identityResolved = ref(false)
const isSupplierUser = ref(false)
const currentSupplierId = ref(null)
const createdTimeRange = ref([])
const soldTimeRange = ref([])
const preview = ref({ lines: [] })
const previewTableRef = ref()
const previewSelectionCache = ref(new Map())
const previewPagination = reactive({ pageNum: 1, pageSize: 50 })
const settlementTargetAmount = ref()
const settlementExecutionDate = ref(businessToday())
const settlementPaymentDate = ref()
const settlementMemo = ref('')
const previewAmountVersion = ref(0)
const previewTypeFilter = ref('ALL')
const filteredPreviewLines = computed(() => {
  const lines = preview.value.lines || []
  if (previewTypeFilter.value === 'ALL') return lines
  return lines.filter(line => line.settlementType === previewTypeFilter.value)
})
const previewPageLines = computed(() => {
  const start = (previewPagination.pageNum - 1) * previewPagination.pageSize
  return filteredPreviewLines.value.slice(start, start + previewPagination.pageSize)
})
const selectedPreviewLines = computed(() => (preview.value.lines || [])
  .filter(line => previewSelectionCache.value.has(String(line.skuId))))
const settlementTargetMaxAmount = computed(() => selectedPreviewLines.value.reduce((totalCents, line) => {
  const availableCents = amountInCents(settlementAvailableAmount(line))
  return availableCents > 0 ? totalCents + availableCents : totalCents
}, 0) / 100)
const canEnterSettlementTarget = computed(() => settlementTargetMaxAmount.value >= 0.01)
const settlementTargetInputMax = computed(() => (
  canEnterSettlementTarget.value ? settlementTargetMaxAmount.value : 0
))
const hasValidSettlementTarget = computed(() => {
  const amount = Number(settlementTargetAmount.value)
  return canEnterSettlementTarget.value && Number.isFinite(amount) && amount > 0 && settlementTargetMaxAmount.value > 0
})
const forceSkuVisible = ref(false)
const forceSkuLoading = ref(false)
const forceSkuRows = ref([])
const forceSkuTotal = ref(0)
const forceSkuSelectionCache = ref(new Map())
const forceSkuSelected = computed(() => Array.from(forceSkuSelectionCache.value.values()))
const forceSkuSelectedAmount = computed(() => {
  const existingBySku = new Map((preview.value.lines || []).map(line => [String(line.skuId), line]))
  // Match sync/add: preserve edited existing amounts and use remaining amounts only for new SKUs.
  return forceSkuSelected.value.reduce((totalCents, row) => {
    const existingLine = existingBySku.get(String(row.skuId))
    const amount = existingLine
      ? existingLine.pendingSettlementAmount
      : (canSelectForceSku(row) ? manualCandidateAmount(row) : 0)
    return totalCents + amountInCents(amount)
  }, 0) / 100
})
const forceSkuTableRef = ref()
let forceSkuRequestSequence = 0
const forceSkuQuery = reactive({
  pageNum: 1,
  pageSize: 10,
  skuCode: undefined,
  itemName: undefined,
  settleKind: 'ALL'
})
const settlementSelection = reactive({
  supplierId: undefined
})
const settlementSelectionRules = computed(() => ({
  supplierId: [{ required: true, message: text('请选择供货商', 'Select a supplier'), trigger: 'change' }]
}))

const queryParams = reactive({
  pageNum: 1,
  pageSize: 20,
  supplierId: undefined,
  itemName: undefined,
  skuCode: undefined,
  quantityStatus: undefined
})

const summary = reactive({
  skuCount: 0,
  supplierCount: 0,
  productQuantity: 0,
  unreceivedQuantity: 0,
  receivedQuantity: 0,
  inventoryQuantity: 0,
  soldQuantity: 0,
  returnedQuantity: 0,
  platformSoldQuantity: 0,
  offPlatformSoldQuantity: 0,
  settledAmount: 0,
  totalSettlementAmount: 0,
  pendingSettlementAmount: 0,
  pendingShippedUnsettledAmount: 0,
  pendingPartialSettledAmount: 0,
  pendingUnsoldForcedAmount: 0,
  pendingOverSettledAmount: 0
})

const isEnglish = computed(() => String(proxy?.$i18n?.locale || 'zh-cn').toLowerCase().startsWith('en'))
const text = (zh, en) => isEnglish.value ? en : zh
const isStaleDraft = computed(() =>
  settlementPreview.value?.recordStatus === 'DRAFT'
  && settlementPreview.value?.settlementCalculationCurrent === false
)

const statusOptions = computed(() => [
  {
    value: 'IN_TRANSIT',
    label: text('有在途中商品', 'In transit'),
    tip: text('筛选在途数量大于 0 的 SKU：各仓库尚无库存记录，且无已完成的退货出库。',
      'SKUs whose in-transit quantity is greater than 0: no inventory record in any warehouse, and no completed return shipment.')
  },
  {
    value: 'RECEIVED',
    label: text('有入库商品', 'Inbound'),
    tip: text('筛选已入库数量大于 0 的 SKU，按已完成入库单累计，不代表当前仍在仓。',
      'SKUs whose inbound quantity is greater than 0, summed from completed inbound orders. This is not current on-hand stock.')
  },
  {
    value: 'IN_STOCK',
    label: text('当前在仓', 'In stock'),
    tip: text('筛选各仓库库存记录之和大于 0 的 SKU，即当前仍有在仓数量。',
      'SKUs whose inventory across warehouses is greater than 0, i.e. currently on hand.')
  },
  {
    value: 'SOLD',
    label: text('已有销售', 'Delivered'),
    tip: text('筛选已售数量大于 0 的 SKU，按已完成的正常销售出库累计。',
      'SKUs whose sold quantity is greater than 0, summed from completed normal sale shipments.')
  },
  {
    value: 'RETURNED',
    label: text('存在退货', 'Returned'),
    tip: text('筛选退货入库数量大于 0 的 SKU，入库类型名称包含“退货”或 return。',
      'SKUs whose returned inbound quantity is greater than 0, from inbound types named 退货 or return.')
  },
  {
    value: 'UNSETTLED',
    label: text('待结算', 'Unsettled'),
    tip: text('筛选已售数量大于 0，且待结算/抵扣金额不等于 0 的 SKU。含尚未结清的应付，以及已出库但金额为负的抵扣。未出库即强制结算的记录已售为 0，不在此项，见「需要退货抵扣」。',
      'SKUs with sold quantity > 0 and pending / deduction ≠ 0. Includes unpaid amounts after shipment and negative deductions on shipped SKUs. Force-settled SKUs that never shipped have sold = 0 and are not in this filter; see Return deduction.')
  },
  {
    value: 'SETTLED',
    label: text('已结清', 'Settled'),
    tip: text('筛选已售数量大于 0，且待结算/抵扣金额等于 0 的 SKU，即按出库口径已轧平。从未出库的 SKU 不在此项。',
      'SKUs with sold quantity > 0 and pending / deduction = 0, i.e. already netted on the outbound basis. SKUs that never shipped are not in this filter.')
  },
  {
    value: 'DEDUCTION',
    label: text('需要退货抵扣', 'Return deduction'),
    tip: text('筛选待结算/抵扣金额小于 0 的 SKU。常见于出库后发生退货、已确认结算超过可结算金额，或尚未出库即强制结算。',
      'SKUs whose pending / deduction is less than 0. Common after returns, when confirmed settlement exceeds the settleable amount, or when unsold goods were force-settled.')
  }
])

const summaryCards = computed(() => [
  {
    key: 'sku', label: text('SKU 种类', 'SKUs'), value: summary.skuCount,
    tip: text('来源：当前筛选条件下，已关联供应商且标记为已采购的商品 SKU 记录数；不包含 Luxeaf 自有商品。',
      'Source: SKU records for supplier-assigned purchased items matching the current filters; Luxeaf-owned items are excluded.')
  },
  {
    key: 'product', label: text('商品个数', 'Added'), value: summary.productQuantity,
    tip: text('来源：上述每条 SKU 所属商品的新增数量逐条累加；数量为空或 0 时按 1 计，同一商品的多个 SKU 分别计入。',
      'Source: the added quantity of each matching SKU\'s item, summed per SKU; missing or zero quantities count as 1, and multiple SKUs of one item count separately.')
  },
  {
    key: 'unreceived', label: text('在途中', 'In transit'), value: summary.unreceivedQuantity, className: 'warning',
    tip: text('来源：当前筛选下已采购且关联供应商的 SKU 中，所有仓库均无库存记录、且无已完成退货出库的商品；按每条 SKU 所属商品的新增数量累加，空值或 0 按 0 计。这是件数，不是未入库 SKU 条数。',
      'Source: purchased, supplier-assigned SKUs matching the current filters with no inventory record in any warehouse and no completed return shipment. Sum each SKU item\'s added quantity; missing or zero quantities count as 0. This is a unit count, not the number of unstocked SKUs.')
  },
  {
    key: 'received', label: text('已入库', 'Inbound'), value: summary.receivedQuantity,
    tip: text('来源：已完成的入库单明细数量，包含采购、生产、退货等所有入库类型；按当前筛选下的已采购 SKU 汇总，不代表当前库存。',
      'Source: quantities on completed inbound order lines of all types, including purchases, production and returns, for matching purchased SKUs. This is not current stock.')
  },
  {
    key: 'inventory', label: text('在仓', 'In stock'), value: summary.inventoryQuantity,
    tip: text('来源：当前筛选下已采购 SKU 在所有仓库的库存记录数量之和。',
      'Source: the sum of current inventory quantities across all warehouses for matching purchased SKUs.')
  },
  ...(!isSupplierUser.value ? [
    {
      key: 'platformSold', label: text('平台已售', 'Platform sold'), value: summary.platformSoldQuantity,
      tip: text('来源：已完成的正常销售出库明细；出库单关联 TikTok、eBay 或 Shopify/Whatnot 平台订单时，计入平台已售。',
        'Source: completed normal sale shipment lines whose shipment is linked to a TikTok, eBay or Shopify/Whatnot platform order.')
    },
    {
      key: 'offPlatformSold', label: text('平台外已售', 'Off-platform sold'), value: summary.offPlatformSoldQuantity,
      tip: text('来源：已完成的正常销售出库明细；出库单未关联 TikTok、eBay 或 Shopify/Whatnot 平台订单时，计入平台外已售。',
        'Source: completed normal sale shipment lines whose shipment has no TikTok, eBay or Shopify/Whatnot platform order link.')
    }
  ] : []),
  {
    key: 'sold', label: isSupplierUser.value ? text('已售', 'Sold') : text('已售合计', 'Total sold'),
    value: summary.soldQuantity, className: 'success',
    tip: text('来源：已完成的正常销售出库明细数量；等于平台已售与平台外已售之和。',
      'Source: quantities on completed normal sale shipment lines; the sum of platform and off-platform sold quantities.')
  },
  {
    key: 'returned', label: text('退货', 'Returned'), value: summary.returnedQuantity, className: 'danger',
    tip: text('来源：已完成入库单中，入库类型名称包含“退货”或 return 的明细数量之和。',
      'Source: quantities on completed inbound order lines whose inbound type name contains 退货 or return.')
  },
  {
    key: 'total',
    label: text('总结算价格', 'Total payable'),
    value: summary.totalSettlementAmount,
    money: true,
    tip: text('来源：逐条已采购 SKU 计算商品个数 × SKU 成本价（结算单价），再汇总；按全部商品数量计算，并非销售金额。',
      'Source: each purchased SKU\'s item quantity multiplied by its SKU cost (settlement unit price), then summed. It covers all item quantities, not sales revenue.'),
    meaning: text('本项为当前列表中已采购商品按登记数量与成本价汇总的结算基数，不论是否已经出库。',
      'This amount is the settlement base for purchased items in the current list: registered quantity × cost, whether or not the goods have shipped.'),
    formula: text('总结算价格 = Σ（商品个数 × 成本价）',
      'Item settlement total = Σ (item quantity × cost)'),
    why: text('商品进入供应商管理后，即以采购数量确立结算基数。该项不是销售收入，亦不是已向供应商支付的款项；已结算价格、总结算剩余金额均在此基数上计算。',
      'After an item is registered in supplier management, purchased quantity establishes the settlement base. It is neither sales revenue nor funds already paid to the supplier. Already settled and unsettled total are derived from this base.')
  },
  {
    key: 'settled',
    label: text('已结算价格', 'Settled'),
    value: summary.settledAmount,
    money: true,
    tip: text('来源：当前筛选下各已采购 SKU 的累计已结算金额之和；确认系统内结算时会更新该金额。',
      'Source: the sum of accumulated settled amounts on matching purchased SKUs; confirming an internal settlement updates this amount.'),
    meaning: text('本项为系统内已确认结算并记入各 SKU 的累计金额。',
      'This amount is the accumulated settlement confirmed in the system and written to each SKU.'),
    formula: text('已结算价格 = Σ（各 SKU 已确认结算金额）',
      'Already settled = Σ (confirmed settlement on each SKU)'),
    why: text('凡经确认的结算均予累计，包括按出库规则结算，以及尚未出库的强制结算。该项为系统记账，不代表银行已完成付款。',
      'Every confirmed settlement is accumulated, including settlement under the outbound rule and force settlement before outbound. This is system bookkeeping and does not mean the bank has paid.')
  },
  {
    key: 'remaining',
    label: text('总结算剩余金额', 'Remaining total settlement'),
    value: (amountInCents(summary.totalSettlementAmount) - amountInCents(summary.settledAmount)) / 100,
    money: true,
    tip: text('总结算价格 − 已结算价格，按当前筛选下的全部已采购商品计算；与按已售和退货计算的“待结算/抵扣”口径不同。',
      'Total settlement amount minus settled amount for all matching purchased items. This differs from pending/deduction, which is based on sales and returns.'),
    meaning: text('本项为结算基数扣除已结算价格后的余额，包含尚未出库商品对应的成本。',
      'This amount is the settlement base minus already settled, including cost of goods that have not shipped.'),
    formula: text('总结算剩余金额 = 总结算价格 − 已结算价格',
      'Unsettled total = item settlement total − already settled'),
    why: text('前三项同属采购成本口径。尚未出库部分仍在结算基数之内，故计入本项。按出库应付款或应抵扣见「待结算/抵扣」，口径不同，不可替代。',
      'The first three amounts share the purchased-cost basis. Unshipped goods remain in the settlement base, so they remain here. Payable or deductible amounts on the outbound basis are the last amount and cannot replace this one.')
  },
  {
    key: 'pending',
    label: text('待结算/抵扣', 'Pending / deduction'),
    value: summary.pendingSettlementAmount,
    money: true,
    className: Number(summary.pendingSettlementAmount) < 0 ? 'danger' : 'success',
    tip: text('来源：逐条已采购 SKU 计算（已售数量 − 退货入库数量）× 结算单价 − 累计已结算金额，再汇总；负数表示待抵扣。',
      'Source: sum of (sold quantity minus returned inbound quantity) times settlement unit price, minus accumulated settled amount, per purchased SKU. A negative value is a deduction.'),
    meaning: text('本项按出库可结算数量计价后，扣除该 SKU 已确认结算金额，反映按销售口径的应付或应抵扣余额。',
      'This amount values settleable outbound quantity, then subtracts confirmed settlement on the SKU, giving the payable or deductible balance on the sales basis.'),
    formula: text('待结算/抵扣 = Σ[（已售 − 退货）× 成本价 − 该 SKU 已结算价格]',
      'Sold pending / deduction = Σ [(sold − returned) × cost − already settled on that SKU]'),
    why: text('常规结算以出库后扣减退货的数量为准，不以采购数量为准。公式前半段确定可进入结算的金额，后半段扣除已确认部分，避免重复计入。本项与总结算剩余金额口径不同：总结算剩余金额仍包含尚未出库的采购成本。',
      'Normal settlement uses outbound quantity net of returns, not purchased quantity. The first half of the formula is the settleable amount; the second half removes confirmed settlement to avoid double counting. This differs from unsettled total, which still includes unshipped purchase cost.'),
    example: {
      rows: [
        {
          case: text('已采购，尚未出库，亦未结算', 'Purchased, not shipped, not settled'),
          basis: text('可结算数量为 0，已确认结算为 0', 'Settleable qty 0, confirmed settlement 0'),
          result: text('0', '0'),
          sign: 'is-zero'
        },
        {
          case: text('已出库，尚未结算', 'Shipped, not yet settled'),
          basis: text('可结算数量 × 成本价', 'Settleable qty × cost'),
          result: text('正（应付）', 'Positive (payable)'),
          sign: 'is-plus'
        },
        {
          case: text('已出库，并已按可结算数量结清', 'Shipped and settled to settleable qty'),
          basis: text('可结算金额与已确认结算相等', 'Settleable amount equals confirmed settlement'),
          result: text('0', '0'),
          sign: 'is-zero'
        },
        {
          case: text('部分出库，或仅结算一部分', 'Partly shipped, or only partly settled'),
          basis: text('可结算金额大于已确认结算', 'Settleable amount exceeds confirmed settlement'),
          result: text('正（应付余额）', 'Positive (remaining payable)'),
          sign: 'is-plus'
        },
        {
          case: text('尚未出库，但已强制结算', 'Not shipped, but force-settled'),
          basis: text('可结算数量为 0，已确认结算大于 0', 'Settleable qty 0, confirmed settlement > 0'),
          result: text('负（应抵扣）', 'Negative (deduction)'),
          sign: 'is-minus'
        },
        {
          case: text('出库后发生退货，或已确认结算超过可结算金额', 'Returned after shipment, or confirmed settlement exceeds settleable amount'),
          basis: text('可结算金额下降，已确认结算仍保留', 'Settleable amount falls; confirmed settlement remains'),
          result: text('负（应抵扣）', 'Negative (deduction)'),
          sign: 'is-minus'
        }
      ],
      note: text('本项为当前列表各 SKU 待结算/抵扣之和。变更统计状态仅改变列入范围，合计随之变化。',
        'This amount is the sum of pending / deduction for SKUs in the current list. Changing Status only changes which rows are included, so the total follows.')
    },
    breakdown: {
      rows: [
        {
          case: text('已出库，尚未结算', 'Shipped, not yet settled'),
          basis: text('待结算/抵扣大于 0，且已结算价格为 0', 'Pending / deduction > 0 and settled amount = 0'),
          amount: summary.pendingShippedUnsettledAmount,
          sign: 'is-plus'
        },
        {
          case: text('部分出库，或仅结算一部分', 'Partly shipped, or only partly settled'),
          basis: text('待结算/抵扣大于 0，且已结算价格大于 0', 'Pending / deduction > 0 and settled amount > 0'),
          amount: summary.pendingPartialSettledAmount,
          sign: 'is-plus'
        },
        {
          case: text('尚未出库，但已强制结算', 'Not shipped, but force-settled'),
          basis: text('待结算/抵扣小于 0，且已售数量为 0', 'Pending / deduction < 0 and sold quantity = 0'),
          amount: summary.pendingUnsoldForcedAmount,
          sign: 'is-minus'
        },
        {
          case: text('出库后发生退货，或已确认结算超过可结算金额', 'Returned after shipment, or confirmed settlement exceeds settleable amount'),
          basis: text('待结算/抵扣小于 0，且已售数量大于 0', 'Pending / deduction < 0 and sold quantity > 0'),
          amount: summary.pendingOverSettledAmount,
          sign: 'is-minus'
        }
      ],
      note: text('上列四项为会产生差额的来源，两项为零的情形不列入。四项之和等于本项合计。',
        'These four sources produce a difference; the two zero cases are omitted. They sum to this card.')
    }
  }
])
const stockCardKeys = new Set(['sku', 'product', 'unreceived', 'received', 'inventory'])
const stockCards = computed(() => summaryCards.value.filter(card => stockCardKeys.has(card.key)))
const salesCards = computed(() => summaryCards.value.filter(card => !card.money && !stockCardKeys.has(card.key)))
const moneyCards = computed(() => summaryCards.value.filter(card => card.money))
const expandedMoneyKey = ref('')
const activeMoneyCard = computed(() => moneyCards.value.find(card => card.key === expandedMoneyKey.value) || null)

/** 待结算总额的正负，用来决定总额数字的颜色。 */
const pendingTotalSign = computed(() => {
    const value = Number(activeMoneyCard.value?.value) || 0
    return value > 0 ? 'is-plus' : value < 0 ? 'is-minus' : 'is-zero'
  })
/** 每一项占本项绝对值的比例，用来画顶部的占比条。 */
function pendingShare(amount) {
  const rows = activeMoneyCard.value?.breakdown?.rows || []
  const total = rows.reduce((sum, row) => sum + Math.abs(Number(row.amount) || 0), 0)
  if (total <= 0) return 0
  return Math.round(Math.abs(Number(amount) || 0) / total * 1000) / 10
}
/** 四种来源配不同图标：应付类用发货/部分结算，抵扣类用退货/警示。 */
function pendingSourceIcon(sign, index) {
  if (sign === 'is-minus') return index === 2 ? 'WarningFilled' : 'RefreshLeft'
  return index === 0 ? 'Van' : 'Coin'
}

function onMoneyCardClick(card) {
  expandedMoneyKey.value = card.key
}

const canPreviewSettlement = computed(() => identityResolved.value && !isSupplierUser.value && !!proxy?.$auth?.hasPermi('wms:vendor:settlement:preview'))

const settlementPreview = computed(() => {
  previewAmountVersion.value
  const lines = selectedPreviewLines.value
  const result = { ...preview.value, lines, skuCount: lines.length }
  const aggregateFields = [
    'productQuantity', 'platformSoldQuantity', 'offPlatformSoldQuantity', 'soldQuantity', 'returnedQuantity', 'grossAmount',
    'returnDeductionAmount', 'totalSettlementAmount', 'settledAmount', 'pendingSettlementAmount'
  ]
  const totals = Object.fromEntries(aggregateFields.map(field => [field, 0]))
  for (const line of lines) {
    for (const field of aggregateFields) totals[field] += Number(line?.[field] || 0)
  }
  aggregateFields.forEach(field => { result[field] = totals[field].toFixed(2) })
  return result
})

function updatePreviewSelectionCache(candidates, lines) {
  const selectedSkuIds = new Set((lines || []).map(line => String(line.skuId)))
  const nextCache = new Map(previewSelectionCache.value)
  for (const candidate of candidates) {
    const skuId = String(candidate.skuId)
    if (selectedSkuIds.has(skuId)) nextCache.set(skuId, candidate)
    else nextCache.delete(skuId)
  }
  previewSelectionCache.value = nextCache
}

let previewSelectionSyncing = 0

function handlePreviewSelect(lines, row) {
  if (previewSelectionSyncing) return
  updatePreviewSelectionCache([row], lines)
}

function handlePreviewSelectAll(lines) {
  if (previewSelectionSyncing) return
  updatePreviewSelectionCache(previewPageLines.value, lines)
}

function setPreviewLineAmount(row, value) {
  if (!row) return
  row.pendingSettlementAmount = value
  previewAmountVersion.value += 1
  handlePreviewAmountChange(row)
}

async function handlePreviewAmountChange(row) {
  // 手工修改后不应在提交时再次按原目标金额分配，否则用户输入会被覆盖。
  settlementTargetAmount.value = undefined
  if (Number(row?.pendingSettlementAmount) !== 0) return

  const nextCache = new Map(previewSelectionCache.value)
  nextCache.delete(String(row.skuId))
  previewSelectionCache.value = nextCache
  await nextTick()
  previewTableRef.value?.toggleRowSelection(row, false)
}

async function restorePreviewPageSelection() {
  previewSelectionSyncing += 1
  try {
    await nextTick()
    previewTableRef.value?.clearSelection()
    for (const line of previewPageLines.value) {
      previewTableRef.value?.toggleRowSelection(
        line,
        previewSelectionCache.value.has(String(line.skuId))
      )
    }
    await nextTick()
  } finally {
    previewSelectionSyncing -= 1
  }
}

async function handlePreviewPagination() {
  await restorePreviewPageSelection()
}

async function selectAllPreviewLines() {
  previewSelectionCache.value = new Map(
    (preview.value.lines || []).map(line => [String(line.skuId), line])
  )
  previewPagination.pageNum = 1
  await restorePreviewPageSelection()
}

function amountInCents(value) {
  const amount = Number(value)
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0
}

function decimalPayload(value) {
  const cents = amountInCents(value)
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}${Math.trunc(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}

function businessToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date())
}

function settlementTargetBlockedReason() {
  const lines = preview.value.lines || []
  if (!lines.length) {
    return text('下方没有 SKU，无法输入本次结算金额。', 'There is no SKU below, so the settlement amount cannot be entered.')
  }
  const hasSettleableSku = lines.some(line => amountInCents(settlementAvailableAmount(line)) > 0)
  if (!hasSettleableSku) {
    return text('下方没有可结算金额的 SKU，无法输入本次结算金额。', 'No SKU below has an amount available to settle.')
  }
  return text('请先勾选下方可结算的 SKU，再输入本次结算金额。', 'Select a settleable SKU below before entering the settlement amount.')
}

function handleSettlementTargetAreaClick() {
  if (canEnterSettlementTarget.value) return
  proxy.$modal.alertWarning(settlementTargetBlockedReason())
}

async function applySettlementTarget(showSuccess = true) {
  const requestedCents = amountInCents(settlementTargetAmount.value)
  const maxCents = amountInCents(settlementTargetMaxAmount.value)
  if (requestedCents <= 0 || maxCents <= 0) {
    proxy.$modal.msgWarning(text(
      `本次结算金额需大于 0，且不能超过可结算金额 ${money(settlementTargetMaxAmount.value)}`,
      `The current amount must be greater than 0 and no more than ${money(settlementTargetMaxAmount.value)}`
    ))
    return false
  }

  const targetCents = Math.min(requestedCents, maxCents)
  const targetWasClamped = requestedCents > maxCents
  settlementTargetAmount.value = targetCents / 100
  let remainingCents = targetCents
  const allocatedLines = new Map()
  const orderedLines = selectedPreviewLines.value
    .map((line, index) => ({ line, index }))
    .sort((left, right) => {
      const leftTime = left.line?.createdTime ? String(left.line.createdTime) : ''
      const rightTime = right.line?.createdTime ? String(right.line.createdTime) : ''
      if (leftTime && rightTime && leftTime !== rightTime) return leftTime.localeCompare(rightTime)
      if (leftTime && !rightTime) return -1
      if (!leftTime && rightTime) return 1
      if (leftTime && rightTime) {
        const itemDifference = Number(left.line?.itemId || 0) - Number(right.line?.itemId || 0)
        if (itemDifference !== 0) return itemDifference
        const skuDifference = Number(left.line?.skuId || 0) - Number(right.line?.skuId || 0)
        if (skuDifference !== 0) return skuDifference
      }
      return left.index - right.index
    })
  for (const { line } of orderedLines) {
    const availableCents = Math.max(amountInCents(settlementAvailableAmount(line)), 0)
    if (availableCents <= 0) continue
    const allocatedCents = Math.min(availableCents, remainingCents)
    line.pendingSettlementAmount = Number((allocatedCents / 100).toFixed(2))
    if (allocatedCents > 0) allocatedLines.set(String(line.skuId), line)
    remainingCents -= allocatedCents
  }

  if (remainingCents !== 0) {
    proxy.$modal.msgWarning(text('本次结算金额分配失败，请刷新后重试', 'Unable to allocate the amount; refresh and try again'))
    return false
  }
  previewSelectionCache.value = allocatedLines
  previewAmountVersion.value += 1
  await restorePreviewPageSelection()
  if (showSuccess) {
    if (targetWasClamped) {
      proxy.$modal.msgWarning(text(
        `输入金额超过当前勾选项可结算上限，已按 ${money(targetCents / 100)} 分配`,
        `The entered amount exceeded the selected items' limit and was allocated as ${money(targetCents / 100)}`
      ))
    } else {
      proxy.$modal.msgSuccess(text(
        `已按商品上架时间从旧到新分配 ${money(targetCents / 100)}`,
        `${money(targetCents / 100)} allocated from oldest to newest listing`
      ))
    }
  }
  return true
}

function forceRemainingAmount(row) {
  return Math.max(Number(row?.totalSettlementAmount || 0) - Number(row?.settledAmount || 0), 0)
}

function settlementAvailableAmount(row) {
  const soldQuantity = Number(row?.soldQuantity || 0)
  const returnedQuantity = Number(row?.returnedQuantity || 0)
  const productQuantity = Number(row?.productQuantity || 0)
  const settleableQuantity = Math.min(Math.max(soldQuantity - returnedQuantity, 0), productQuantity)
  const calculated = row?.settlementType === 'FORCED'
    ? forceRemainingAmount(row)
    : settleableQuantity * Number(row?.unitPrice || 0) - Number(row?.settledAmount || 0)
  const value = Number(row?.availableSettlementAmount ?? calculated)
  if (!Number.isFinite(value) || value <= 0) return Number.isFinite(value) ? value : 0
  const totalRemaining = Math.max(
    Number(row?.totalSettlementAmount || 0) - Number(row?.settledAmount || 0),
    0
  )
  return Math.min(value, totalRemaining)
}

function settlementAmountMin(row) {
  const available = settlementAvailableAmount(row)
  return available < 0 ? available : 0
}

function settlementAmountMax(row) {
  const available = settlementAvailableAmount(row)
  return available < 0 ? 0 : available
}

function validSettlementAmount(row) {
  const amount = Number(row?.pendingSettlementAmount)
  const available = settlementAvailableAmount(row)
  return Number.isFinite(amount) && amount !== 0 && available !== 0
    && Math.sign(amount) === Math.sign(available)
    && Math.abs(amount) <= Math.abs(available) + 0.000001
}

function forceCandidateRemainingAmount(row) {
  return forceRemainingAmount(row)
}

function isNormalSettleCandidate(row) {
  return Number(row?.soldQuantity || 0) > 0 && Number(row?.pendingSettlementAmount || 0) !== 0
}

function manualCandidateAmount(row) {
  if (settlementEntryMode.value === 'manual' && isNormalSettleCandidate(row)) {
    return Number(row.pendingSettlementAmount || 0)
  }
  return forceCandidateRemainingAmount(row)
}

function canSelectForceSku(row) {
  const alreadyAdded = (preview.value.lines || []).some(line => String(line.skuId) === String(row.skuId))
  if (alreadyAdded) return true
  if (settlementEntryMode.value === 'manual') {
    return isNormalSettleCandidate(row) || forceCandidateRemainingAmount(row) > 0
  }
  return forceCandidateRemainingAmount(row) > 0
}

function updateForceSkuSelectionCache(candidates, lines) {
  const selectedSkuIds = new Set((lines || []).map(row => String(row.skuId)))
  const nextCache = new Map(forceSkuSelectionCache.value)
  const nextPreviewCache = new Map(previewSelectionCache.value)
  for (const candidate of candidates) {
    const skuId = String(candidate.skuId)
    if (selectedSkuIds.has(skuId)) nextCache.set(skuId, candidate)
    else nextCache.delete(skuId)
    const existingLine = (preview.value.lines || []).find(line => String(line.skuId) === String(candidate.skuId))
    if (existingLine) {
      if (selectedSkuIds.has(skuId)) nextPreviewCache.set(skuId, existingLine)
      else nextPreviewCache.delete(skuId)
    }
  }
  forceSkuSelectionCache.value = nextCache
  previewSelectionCache.value = nextPreviewCache
}

function handleForceSkuSelect(lines, row) {
  updateForceSkuSelectionCache([row], lines)
}

function handleForceSkuSelectAll(lines) {
  updateForceSkuSelectionCache(forceSkuRows.value, lines)
}

async function openForceSkuDialog() {
  forceSkuQuery.pageNum = 1
  forceSkuQuery.skuCode = undefined
  forceSkuQuery.itemName = undefined
  forceSkuQuery.settleKind = 'ALL'
  forceSkuSelectionCache.value = new Map(
    selectedPreviewLines.value.map(row => [String(row.skuId), row])
  )
  forceSkuVisible.value = true
  await loadForceSkuCandidates()
}

async function loadForceSkuCandidates() {
  const requestSequence = ++forceSkuRequestSequence
  forceSkuLoading.value = true
  try {
    const response = await listSupplierSkuOverview({
      supplierId: preview.value.supplierId,
      quantityStatus: forceSkuQuantityStatus(),
      skuCode: forceSkuQuery.skuCode,
      itemName: forceSkuQuery.itemName,
      pageNum: forceSkuQuery.pageNum,
      pageSize: forceSkuQuery.pageSize
    })
    if (requestSequence !== forceSkuRequestSequence) return
    forceSkuRows.value = response.rows || []
    forceSkuTotal.value = Number(response.total || 0)
    await nextTick()
    forceSkuTableRef.value?.clearSelection()
    for (const row of forceSkuRows.value) {
      forceSkuTableRef.value?.toggleRowSelection(
        row,
        forceSkuSelectionCache.value.has(String(row.skuId))
      )
    }
  } finally {
    if (requestSequence === forceSkuRequestSequence) forceSkuLoading.value = false
  }
}

function forceSkuQuantityStatus() {
  if (settlementEntryMode.value !== 'manual') return 'FORCE_AVAILABLE'
  if (forceSkuQuery.settleKind === 'NORMAL') return 'UNSETTLED'
  if (forceSkuQuery.settleKind === 'FORCED') return 'MANUAL_FORCED'
  return 'MANUAL_AVAILABLE'
}

function searchForceSkuCandidates() {
  forceSkuQuery.pageNum = 1
  loadForceSkuCandidates()
}

function resetForceSkuQuery() {
  forceSkuQuery.pageNum = 1
  forceSkuQuery.skuCode = undefined
  forceSkuQuery.itemName = undefined
  forceSkuQuery.settleKind = 'ALL'
  loadForceSkuCandidates()
}

function toForcedSettlementLine(row) {
  const soldQuantity = Number(row.soldQuantity || 0)
  const returnedQuantity = Number(row.returnedQuantity || 0)
  const unitPrice = Number(row.unitCost || 0)
  return {
    supplierId: row.supplierId,
    supplierName: row.supplierName,
    supplierShortName: row.supplierShortName,
    itemId: row.itemId,
    skuId: row.skuId,
    skuCode: row.skuCode,
    itemName: row.itemName,
    mainThumbUrl: row.mainThumbUrl,
    createdTime: row.createdTime,
    productQuantity: row.productQuantity,
    platformSoldQuantity: row.platformSoldQuantity,
    offPlatformSoldQuantity: row.offPlatformSoldQuantity,
    soldQuantity: row.soldQuantity,
    platformSoldOrderNumbers: row.platformSoldOrderNumbers,
    returnedQuantity: row.returnedQuantity,
    settleableQuantity: Math.min(
      Math.max(soldQuantity - returnedQuantity, 0),
      Number(row.productQuantity || 0)
    ).toFixed(2),
    unitPrice: row.unitCost,
    grossAmount: (soldQuantity * unitPrice).toFixed(2),
    returnDeductionAmount: (returnedQuantity * unitPrice).toFixed(2),
    totalSettlementAmount: row.totalSettlementAmount,
    settledAmount: row.settledAmount,
    pendingSettlementAmount: forceRemainingAmount(row),
    availableSettlementAmount: forceRemainingAmount(row),
    settlementType: 'FORCED',
    remark: ''
  }
}

function toManualSettlementLine(row) {
  if (!isNormalSettleCandidate(row)) return toForcedSettlementLine(row)
  const soldQuantity = Number(row.soldQuantity || 0)
  const returnedQuantity = Number(row.returnedQuantity || 0)
  const unitPrice = Number(row.unitCost || 0)
  const pending = Number(row.pendingSettlementAmount || 0)
  return {
    supplierId: row.supplierId,
    supplierName: row.supplierName,
    supplierShortName: row.supplierShortName,
    itemId: row.itemId,
    skuId: row.skuId,
    skuCode: row.skuCode,
    itemName: row.itemName,
    mainThumbUrl: row.mainThumbUrl,
    createdTime: row.createdTime,
    productQuantity: row.productQuantity,
    platformSoldQuantity: row.platformSoldQuantity,
    offPlatformSoldQuantity: row.offPlatformSoldQuantity,
    soldQuantity: row.soldQuantity,
    platformSoldOrderNumbers: row.platformSoldOrderNumbers,
    returnedQuantity: row.returnedQuantity,
    settleableQuantity: Math.min(
      Math.max(soldQuantity - returnedQuantity, 0),
      Number(row.productQuantity || 0)
    ).toFixed(2),
    unitPrice: row.unitCost,
    grossAmount: (soldQuantity * unitPrice).toFixed(2),
    returnDeductionAmount: (returnedQuantity * unitPrice).toFixed(2),
    totalSettlementAmount: row.totalSettlementAmount,
    settledAmount: row.settledAmount,
    pendingSettlementAmount: pending,
    availableSettlementAmount: pending,
    settlementType: 'NORMAL',
    remark: ''
  }
}

async function addForcedSkuLines() {
  const existingBySku = new Map((preview.value.lines || []).map(line => [String(line.skuId), line]))
  const selectedSkuIds = new Set(forceSkuSelected.value.map(row => String(row.skuId)))
  const addedLines = forceSkuSelected.value
    .filter(row => !existingBySku.has(String(row.skuId)) && canSelectForceSku(row))
    .map(row => settlementEntryMode.value === 'manual' ? toManualSettlementLine(row) : toForcedSettlementLine(row))
  preview.value.lines.push(...addedLines)
  const nextPreviewCache = new Map(previewSelectionCache.value)
  for (const line of addedLines) nextPreviewCache.set(String(line.skuId), line)
  for (const [skuId, existingLine] of existingBySku) {
    if (selectedSkuIds.has(skuId)) nextPreviewCache.set(skuId, existingLine)
    else nextPreviewCache.delete(skuId)
  }
  previewSelectionCache.value = nextPreviewCache
  previewAmountVersion.value += 1
  forceSkuVisible.value = false
  if (!previewVisible.value) {
    previewVisible.value = true
    await nextTick()
  }
  await restorePreviewPageSelection()
}

function orderNumberLinks(row) {
  return [...new Set(String(row?.platformSoldOrderNumbers || '')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean))]
}

const canOpenPlatformOrders = computed(() => identityResolved.value && !isSupplierUser.value
  && !!proxy?.$auth?.hasPermi('wms:platform:list'))
const platformOrderLinkStates = reactive(new Map())
const platformOrderLinkLoader = createOrderLinkLoader({
  listOrders: listPlatformOrders, listShops: listAllPlatformShops, states: platformOrderLinkStates
})
watch([previewVisible, previewPageLines, canOpenPlatformOrders], ([visible, lines, allowed]) => {
  if (!visible || !allowed) return
  for (const row of lines) {
    for (const orderNo of orderNumberLinks(row)) platformOrderLinkLoader.load(row.skuCode, orderNo)
  }
}, { immediate: true })
function platformOrderLinkState(row, orderNo) {
  return platformOrderLinkStates.get(orderLinkKey(row.skuCode, orderNo)) || { status: 'loading' }
}

function platformOrderLinkHint(row, orderNo) {
  const state = platformOrderLinkState(row, orderNo)
  if (state.status === 'ready') return ''
  if (state.status === 'loading') return text('正在加载外部订单链接', 'Loading external order link')
  const reasons = {
    NOT_FOUND: text('未找到关联订单', 'Linked order not found'),
    AMBIGUOUS: text('匹配到多个不同订单，无法确定跳转目标', 'Multiple different orders matched; the destination is ambiguous'),
    MISSING: text('缺少平台或店铺跳转信息', 'Platform or shop link information is missing'),
    QUERY_FAILED: text('外部订单链接加载失败', 'Could not load the external order link')
  }
  return (reasons[state.reason] || reasons.QUERY_FAILED) + text('；点击重试', '; click to retry')
}

async function handlePlatformOrderLinkClick(event, row, orderNo) {
  if (!canOpenPlatformOrders.value) { event.preventDefault(); return }
  const state = platformOrderLinkState(row, orderNo)
  if (state.status === 'ready') return
  event.preventDefault()
  if (state.status === 'loading') return
  const result = await platformOrderLinkLoader.load(row.skuCode, orderNo)
  if (result.status === 'error') proxy.$modal.msgWarning(platformOrderLinkHint(row, orderNo))
  else proxy.$modal.msgSuccess(text('链接已准备好，请点击订单号打开', 'Link ready. Click the order number to open it.'))
}

function removeForcedLine(row) {
  const nextCache = new Map(previewSelectionCache.value)
  nextCache.delete(String(row.skuId))
  previewSelectionCache.value = nextCache
  preview.value.lines = (preview.value.lines || []).filter(line => String(line.skuId) !== String(row.skuId))
  const maxPage = Math.max(1, Math.ceil(preview.value.lines.length / previewPagination.pageSize))
  previewPagination.pageNum = Math.min(previewPagination.pageNum, maxPage)
  restorePreviewPageSelection()
}
const skuPageTargets = {
  product: {
    route: { name: 'Item' },
    permission: 'wms:item:list',
    quantityField: 'productQuantity'
  },
  received: {
    route: { name: 'ReceiptOrder' },
    permission: 'wms:receipt:all',
    quantityField: 'receivedQuantity'
  },
  inventory: {
    route: { name: 'Inventory' },
    permission: 'wms:inventory:all',
    quantityField: 'inventoryQuantity',
    query: { inStock: '1' }
  },
  platformSold: {
    route: { name: 'PlatformOrders' },
    permission: 'wms:platform:list',
    quantityField: 'platformSoldQuantity',
    query: { supplierSalesOnly: 'true', shipmentStatus: 'FINISH' }
  },
  offPlatformSold: {
    route: { path: '/wms/order/shipmentOrder' },
    permission: 'wms:shipment:all',
    quantityField: 'offPlatformSoldQuantity',
    query: { orderStatus: '1', optType: '2', salesSource: 'OFF_PLATFORM' }
  },
  returned: {
    route: { name: 'ReceiptOrder' },
    permission: 'wms:receipt:all',
    quantityField: 'returnedQuantity',
    query: { receiptType: 'RETURN' }
  }
}

function canOpenSkuPage(type, row) {
  const target = skuPageTargets[type]
  return !!target && !!row?.skuCode && Number(row?.[target.quantityField] || 0) > 0
    && !!proxy?.$auth?.hasPermi(target.permission)
}

function openSkuPage(type, row) {
  if (!canOpenSkuPage(type, row)) return
  const target = skuPageTargets[type]
  router.push({ ...target.route, query: { skuCode: row.skuCode, ...target.query } }).catch(() => {})
}

function buildQuery(includePage = true) {
  const params = {
    supplierId: isSupplierUser.value ? undefined : queryParams.supplierId,
    itemName: queryParams.itemName,
    skuCode: queryParams.skuCode,
    quantityStatus: queryParams.quantityStatus,
    createdStartTime: createdTimeRange.value?.[0],
    createdEndTime: createdTimeRange.value?.[1],
    soldStartTime: soldTimeRange.value?.[0],
    soldEndTime: soldTimeRange.value?.[1]
  }
  if (includePage) {
    params.pageNum = queryParams.pageNum
    params.pageSize = queryParams.pageSize
  }
  return params
}

async function loadData() {
  loading.value = true
  try {
    const [listResult, summaryResult] = await Promise.allSettled([
      listSupplierSkuOverview(buildQuery(true)),
      getSupplierSkuSummary(buildQuery(false))
    ])

    if (listResult.status === 'fulfilled') {
      rows.value = listResult.value.rows || []
      total.value = Number(listResult.value.total || 0)
    }
    if (summaryResult.status === 'fulfilled') {
      Object.assign(summary, summaryResult.value.data || {})
    }

    const failedResult = [listResult, summaryResult].find(result => result.status === 'rejected')
    if (failedResult) throw failedResult.reason
  } finally {
    loading.value = false
  }
}

function handleQuery() {
  queryParams.pageNum = 1
  loadData()
}

function resetQuery() {
  proxy.resetForm('queryRef')
  createdTimeRange.value = []
  soldTimeRange.value = []
  queryParams.supplierId = undefined
  queryParams.itemName = undefined
  queryParams.skuCode = undefined
  queryParams.quantityStatus = undefined
  expandedMoneyKey.value = ''
  handleQuery()
}

async function handleExport() {
  exportLoading.value = true
  try {
    await proxy.download(
      'wms/supplier-settlement/items/export',
      buildQuery(false),
      `${text('\u5df2\u91c7\u8d2d\u5546\u54c1', 'Purchased_Items')}_${new Date().toISOString().slice(0, 10)}.xlsx`
    )
  } finally {
    exportLoading.value = false
  }
}

function openSettlementPreview() {
  settlementEntryMode.value = 'smart'
  settlementSelection.supplierId = undefined
  supplierSelectVisible.value = true
}

function openManualSettlement() {
  settlementEntryMode.value = 'manual'
  settlementSelection.supplierId = undefined
  supplierSelectVisible.value = true
}

async function loadSettlementPreview() {
  const valid = await supplierSelectRef.value?.validate().catch(() => false)
  if (!valid) return
  if (settlementEntryMode.value === 'manual') {
    await startManualSettlementSession(settlementSelection.supplierId)
    supplierSelectVisible.value = false
    await openForceSkuDialog()
    return
  }
  await generateSettlementPreview(settlementSelection.supplierId)
  supplierSelectVisible.value = false
}

async function startManualSettlementSession(supplierId) {
  previewLoading.value = true
  try {
    const response = await startManualSupplierSettlement({ supplierId })
    const result = response.data || { lines: [] }
    preview.value = {
      ...result,
      lines: []
    }
    settlementTargetAmount.value = undefined
    settlementExecutionDate.value = businessToday()
    settlementPaymentDate.value = undefined
    settlementMemo.value = ''
    previewSelectionCache.value = new Map()
    previewTypeFilter.value = 'ALL'
  } finally {
    previewLoading.value = false
  }
}

async function generateSettlementPreview(supplierId) {
  settlementEntryMode.value = 'smart'
  previewLoading.value = true
  try {
    const response = await previewSupplierSettlement({ supplierId })
    const result = response.data || { lines: [] }
    preview.value = {
      ...result,
      lines: (result.lines || []).map(line => ({
        ...line,
        availableSettlementAmount: line.pendingSettlementAmount,
        settlementType: line.settlementType || 'NORMAL',
        remark: line.remark || ''
      }))
    }
    settlementTargetAmount.value = undefined
    settlementExecutionDate.value = businessToday()
    settlementPaymentDate.value = undefined
    settlementMemo.value = ''
    previewSelectionCache.value = new Map()
    previewTypeFilter.value = 'ALL'
    previewVisible.value = true
    await nextTick()
    await selectAllPreviewLines()
  } finally {
    previewLoading.value = false
  }
}

async function regenerateSettlementPreview() {
  const supplierId = settlementPreview.value?.supplierId
  if (!supplierId) return
  await generateSettlementPreview(supplierId)
  const { settlementDraftId: ignoredDraftId, ...query } = route.query
  await router.replace({ path: route.path, query }).catch(() => {})
}

function settlementRequest(recordStatus) {
  const detail = settlementPreview.value || {}
  const lines = (detail.lines || []).map(line => ({
    skuId: line.skuId,
    productQuantity: decimalPayload(line.productQuantity),
    soldQuantity: decimalPayload(line.soldQuantity),
    returnedQuantity: decimalPayload(line.returnedQuantity),
    unitPrice: decimalPayload(line.unitPrice),
    totalSettlementAmount: decimalPayload(line.totalSettlementAmount),
    settledAmount: decimalPayload(line.settledAmount),
    pendingSettlementAmount: decimalPayload(line.pendingSettlementAmount),
    settlementType: line.settlementType || 'NORMAL',
    remark: line.remark?.trim() || undefined
  }))
  const sumField = (field) => decimalPayload(
    lines.reduce((total, line) => total + amountInCents(line[field]), 0) / 100
  )
  return {
    recordStatus,
    previewId: detail.previewId,
    contractVersion: detail.contractVersion,
    supplierId: detail.supplierId,
    previewGeneratedAt: detail.generatedAt,
    executionDate: settlementExecutionDate.value || businessToday(),
    paymentDate: settlementPaymentDate.value || undefined,
    memo: settlementMemo.value?.trim() || undefined,
    productQuantity: sumField('productQuantity'),
    soldQuantity: sumField('soldQuantity'),
    returnedQuantity: sumField('returnedQuantity'),
    totalSettlementAmount: sumField('totalSettlementAmount'),
    settledAmount: sumField('settledAmount'),
    pendingSettlementAmount: sumField('pendingSettlementAmount'),
    lines
  }
}

async function confirmSettlement(recordStatus = 'CONFIRMED') {
  if (!settlementExecutionDate.value) {
    proxy.$modal.msgWarning(text('请选择执行日期', 'Select an execution date'))
    return
  }
  if (settlementTargetAmount.value !== undefined && settlementTargetAmount.value !== null) {
    const applied = await applySettlementTarget(false)
    if (!applied) return
  }
  const detail = settlementPreview.value || {}
  const invalidLine = (detail.lines || []).find(line => !validSettlementAmount(line))
  if (invalidLine) {
    proxy.$modal.msgWarning(text(
      `请为 SKU ${invalidLine.skuCode || invalidLine.skuId} 填写不超过可结算范围的本次待结算金额`,
      `Enter a current amount within the available range for SKU ${invalidLine.skuCode || invalidLine.skuId}`
    ))
    return
  }
  confirmLoading.value = true
  try {
    await confirmSupplierSettlement(settlementRequest(recordStatus))
    proxy.$modal.msgSuccess(recordStatus === 'DRAFT'
      ? text('结算单已发起并保存为待结算', 'Settlement initiated and saved as pending')
      : text('结算单已确认，SKU 累计已结算金额已更新', 'Settlement confirmed and SKU settled totals updated'))
    previewVisible.value = false
    await loadData()
  } finally {
    confirmLoading.value = false
  }
}

async function exportPreviewExcel() {
  const summary = settlementPreview.value
  const supplier = String(supplierDisplayName(summary) || 'supplier').replace(/[\\/:*?"<>|]/g, '_')
  const withImages = await chooseExportWithImages()
  if (withImages === null) return
  await proxy.download(
    `wms/supplier-settlement/settlement/preview/export?includeImages=${withImages}`,
    settlementRequest('DRAFT'),
    `${text('智能结算明细', 'Smart_Settlement')}_${supplier}_${new Date().toISOString().slice(0, 10)}.xlsx`,
    {
      jsonBody: true,
      skipHeaderTranslate: true,
      timeout: 0,
      progressLabel: withImages
        ? text('正在生成含图片的 Excel，请勿关闭窗口', 'Generating Excel with images. Please keep this window open')
        : text('正在生成 Excel，请勿关闭窗口', 'Generating Excel. Please keep this window open'),
      elapsedLabel: withImages
        ? text('正在生成含图片的 Excel，请勿关闭窗口 · 已用时', 'Generating Excel with images · Elapsed')
        : text('正在生成 Excel，请勿关闭窗口 · 已用时', 'Generating Excel · Elapsed')
    }
  )
}

async function chooseExportWithImages() {
  try {
    await ElMessageBox.confirm(
      text(
        '快速导出不包含商品图片，速度更快；包含商品图片会下载并嵌入图片，导出时间会增加。',
        'Fast export excludes product images and finishes sooner. Including images downloads and embeds them, which takes longer.'
      ),
      text('选择导出方式', 'Choose export type'),
      {
        confirmButtonText: text('包含商品图片（较慢）', 'Include images (slower)'),
        cancelButtonText: text('快速导出（不含图片）', 'Fast export (no images)'),
        distinguishCancelAndClose: true,
        closeOnClickModal: false,
        type: 'info'
      }
    )
    return true
  } catch (action) {
    return action === 'cancel' ? false : null
  }
}

async function openDraftFromRoute() {
  const draftId = route.query.settlementDraftId
  if (!draftId || isSupplierUser.value) return
  previewLoading.value = true
  try {
    const response = await getSupplierSettlementRecord(draftId)
    const record = response.data
    if (!record || record.recordStatus !== 'DRAFT') return
    preview.value = {
      ...record,
      generatedAt: record.previewGeneratedAt,
      lines: (record.lines || []).map(line => ({
        ...line,
        availableSettlementAmount: line.settlementType === 'FORCED'
          ? forceRemainingAmount(line)
          : (Number(line.soldQuantity || 0) - Number(line.returnedQuantity || 0)) * Number(line.unitPrice || 0)
            - Number(line.settledAmount || 0),
        remark: line.remark || ''
      }))
    }
    settlementTargetAmount.value = undefined
    settlementExecutionDate.value = record.executionDate || businessToday()
    settlementPaymentDate.value = record.paymentDate || undefined
    settlementMemo.value = record.memo || ''
    previewSelectionCache.value = new Map()
    previewVisible.value = true
    await nextTick()
    await selectAllPreviewLines()
  } finally {
    previewLoading.value = false
  }
}

function quantity(value) {
  const number = Number(value || 0)
  return Number.isInteger(number) ? String(number) : number.toFixed(2)
}

function displayTime(value) {
  return value ? String(value).replace('T', ' ') : '-'
}

function money(value) {
  const number = Number(value || 0)
  return new Intl.NumberFormat(isEnglish.value ? 'en-US' : 'zh-CN', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(number)
}

function settlementTagType(value) {
  const amount = Number(value || 0)
  if (amount < 0) return 'danger'
  if (amount > 0) return 'warning'
  return 'success'
}

async function resolveIdentity() {
  try {
    const response = await getCurrentSupplier()
    const identity = response.data || {}
    isSupplierUser.value = !!identity.isSupplier
    currentSupplierId.value = identity.supplierId || null
    if (isSupplierUser.value) {
      queryParams.supplierId = currentSupplierId.value
    } else {
      const supplierResponse = await listSupplierNoPage({ status: 0 })
      supplierOptions.value = supplierResponse.data || []
    }
  } finally {
    identityResolved.value = true
  }
}

onMounted(async () => {
  await resolveIdentity()
  await loadData()
  await openDraftFromRoute()
})
</script>

<style scoped>
.supplier-settlement-page {
  --card-border: #e6e9ef;
}

.supplier-settlement-page :deep(.purchased-loading-mask .el-loading-spinner) {
  position: fixed;
  top: 50%;
  left: 50%;
  width: auto;
  margin-top: 0;
  transform: translate(-50%, -50%);
}

.page-alert,
.query-form,
.summary-grid,
.overview-table {
  margin-bottom: 16px;
}

.query-form {
  padding: 16px 16px 0;
  border: 1px solid var(--card-border);
  border-radius: 8px;
  background: var(--el-bg-color);
}

.query-form__row {
  display: flex;
  flex-wrap: wrap;
  width: 100%;
  align-items: flex-start;
}

.listed-time-filter {
  margin-right: 20px;
  flex: 0 0 auto;
}

.listed-time-filter :deep(.el-form-item__content) {
  min-width: 0;
}

.listed-time-picker {
  width: 360px !important;
}

.status-option__info {
  margin-left: 6px;
  color: var(--el-text-color-secondary);
  font-size: 14px;
  vertical-align: middle;
}

.summary-grid {
  display: grid;
  gap: 12px;
}

.summary-grid.is-stock {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.summary-grid.is-sales,
.summary-grid.is-money {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.summary-card {
  min-height: 82px;
  padding: 14px 16px;
  border: 1px solid var(--card-border);
  border-radius: 8px;
  background: var(--el-bg-color);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.sku-metric-link {
  font-weight: 600;
}

.summary-card span {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.summary-card-label {
  display: flex;
  align-items: center;
  gap: 5px;
}

.summary-card-info {
  color: var(--el-text-color-secondary);
  cursor: help;
  font-size: 14px;
}

.summary-card strong {
  color: var(--el-text-color-primary);
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}

.summary-card.warning { border-left: 4px solid var(--el-color-warning); }
.summary-card.success { border-left: 4px solid var(--el-color-success); }
.summary-card.danger { border-left: 4px solid var(--el-color-danger); }
.summary-card.is-clickable { cursor: pointer; }
.summary-card.is-on { border-color: var(--el-color-primary); }

.summary-explain {
  margin: -4px 0 16px;
  padding: 12px 16px 14px;
  border: 1px solid var(--card-border);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
  color: var(--el-text-color-regular);
  font-size: 13px;
  line-height: 1.6;
}

.summary-explain__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.summary-explain b {
  color: var(--el-text-color-primary);
  font-size: 14px;
}

.summary-explain__lead {
  margin: 0 0 8px;
  color: var(--el-text-color-primary);
  font-size: 14px;
  line-height: 1.65;
}

.summary-explain__formula {
  margin: 0 0 8px;
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--el-bg-color);
  font-variant-numeric: tabular-nums;
}

.summary-explain__why {
  margin: 0 0 10px;
  color: var(--el-text-color-regular);
  line-height: 1.7;
}

.summary-explain__example {
  width: 100%;
  margin: 0;
  border-collapse: collapse;
  background: var(--el-bg-color);
}

.summary-explain__example th,
.summary-explain__example td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--card-border);
  text-align: left;
  vertical-align: top;
}

.summary-explain__example th {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  font-weight: 600;
}

.summary-explain__example .is-zero { color: var(--el-color-success); font-weight: 600; }
.summary-explain__example .is-plus { color: var(--el-color-warning); font-weight: 600; }
.summary-explain__example .is-minus { color: var(--el-color-danger); font-weight: 600; }

.summary-explain__note {
  margin: 8px 0 0;
  color: var(--el-text-color-secondary);
  line-height: 1.65;
}

.pending-source-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 12px;
}

/* 顶部结论：总额 + 四来源占比条 */
.pending-total {
  margin: 4px 0 4px;
  padding: 14px 16px;
  border-radius: 10px;
  background: var(--el-bg-color);
  border: 1px solid var(--card-border);
}
.pending-total__main {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.pending-total__main span { color: var(--el-text-color-secondary); font-size: 13px; }
.pending-total__main strong {
  font-size: 26px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
.pending-total__main strong.is-plus { color: var(--el-color-warning); }
.pending-total__main strong.is-minus { color: var(--el-color-danger); }
.pending-total__main strong.is-zero { color: var(--el-color-success); }
.pending-total__bar {
  display: flex;
  height: 10px;
  margin-top: 12px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--el-fill-color-light);
}
.pending-total__seg { display: block; height: 100%; }
.pending-total__seg.is-plus { background: linear-gradient(90deg, #f7c86b, #e6a23c); }
.pending-total__seg.is-minus { background: linear-gradient(90deg, #f0a3a3, #f56c6c); }
.pending-total__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin: 10px 0 0;
  color: var(--el-text-color-regular);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.pending-total__legend-item { display: inline-flex; align-items: center; gap: 5px; }
.pending-total__legend-item i {
  width: 8px; height: 8px; border-radius: 2px; display: inline-block; flex: none;
}
.pending-total__legend-item.is-plus i { background: #e6a23c; }
.pending-total__legend-item.is-minus i { background: #f56c6c; }

/* 四种来源卡：编号 + 图标 + 名称 + 金额 + 占比/判定依据 */
.pending-source-card {
  position: relative;
  padding: 12px 14px 12px;
  border: 1px solid var(--card-border);
  border-radius: 10px;
  background: var(--el-bg-color);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.pending-source-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
/* 醒目的圆形编号：白字实心，颜色跟卡片正负一致 */
.pending-source-card__badge {
  width: 24px; height: 24px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums;
  color: #fff; line-height: 1; flex: none;
  box-shadow: 0 2px 6px rgba(16, 24, 40, 0.16);
}
.pending-source-card.is-plus .pending-source-card__badge { background: linear-gradient(135deg, #f7c86b, #e6a23c); }
.pending-source-card.is-minus .pending-source-card__badge { background: linear-gradient(135deg, #f79595, #f56c6c); }
.pending-source-card__icon { color: var(--el-text-color-secondary); }
.pending-source-card__label {
  color: var(--el-text-color-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.45;
}
.pending-source-card__amount {
  font-size: 21px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
.pending-source-card__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 6px;
  border-top: 1px dashed var(--card-border);
}
.pending-source-card__share {
  flex: none;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--el-fill-color);
  color: var(--el-text-color-secondary);
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.pending-source-card__basis {
  color: var(--el-text-color-secondary);
  font-size: 11px;
  line-height: 1.4;
}

.pending-source-card.is-plus {
  border-left: 4px solid var(--el-color-warning);
  background: linear-gradient(180deg, rgba(230, 162, 60, 0.06), transparent 70%);
}
.pending-source-card.is-plus strong,
.pending-source-card.is-plus .pending-source-card__amount {
  color: var(--el-color-warning);
}
.pending-source-card.is-plus .pending-source-card__icon { color: var(--el-color-warning); }

.pending-source-card.is-minus {
  border-left: 4px solid var(--el-color-danger);
  background: linear-gradient(180deg, rgba(245, 108, 108, 0.06), transparent 70%);
}
.pending-source-card.is-minus strong,
.pending-source-card.is-minus .pending-source-card__amount {
  color: var(--el-color-danger);
}
.pending-source-card.is-minus .pending-source-card__icon { color: var(--el-color-danger); }

/* 详细算法折叠，默认收起，避免一打开就是一大段文字 */
.summary-explain__details {
  margin-top: 12px;
  padding: 10px 12px;
  border: 1px dashed var(--card-border);
  border-radius: 8px;
  background: var(--el-bg-color);
}
.summary-explain__details > summary {
  cursor: pointer;
  color: var(--el-text-color-primary);
  font-size: 13px;
  font-weight: 600;
  list-style: none;
}
.summary-explain__details > summary::-webkit-details-marker { display: none; }
.summary-explain__details > summary::before {
  content: '▸';
  display: inline-block;
  margin-right: 6px;
  color: var(--el-text-color-secondary);
  transition: transform 0.15s ease;
}
.summary-explain__details[open] > summary::before { transform: rotate(90deg); }
.summary-explain__details > .summary-explain__formula:first-of-type { margin-top: 10px; }

/* 每类来源的算法说明：编号与上面的卡片一致 */
.pending-source-detail {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--el-fill-color-lighter);
  border: 1px solid var(--card-border);
}
.pending-source-detail__title {
  margin: 0 0 10px;
  color: var(--el-text-color-primary);
  font-size: 13px;
  font-weight: 700;
}
.pending-source-detail ol {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 16px;
}
.pending-source-detail li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}
.pending-source-detail li > div { min-width: 0; }
.pending-source-detail__badge {
  flex: none;
  width: 20px; height: 20px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 11px; font-weight: 700; color: #fff; line-height: 1;
}
.pending-source-detail li.is-plus .pending-source-detail__badge { background: #e6a23c; }
.pending-source-detail li.is-minus .pending-source-detail__badge { background: #f56c6c; }
.pending-source-detail li b {
  display: block;
  color: var(--el-text-color-primary);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}
.pending-source-detail li p {
  margin: 2px 0 0;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.55;
}
@media (max-width: 1200px) {
  .pending-source-detail ol { grid-template-columns: 1fr; }
}

.item-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.item-image {
  width: 52px;
  height: 52px;
  flex: none;
  border-radius: 6px;
  background: var(--el-fill-color-light);
}

.image-empty {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-placeholder);
}

.item-meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.item-meta strong,
.item-meta span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-meta span {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.warning-text { color: var(--el-color-warning); }
.danger-text { color: var(--el-color-danger); }
.success-text { color: var(--el-color-success); }

.supplier-pagination {
  display: flex;
  justify-content: flex-end;
  width: 100%;
  padding-top: 16px;
  overflow-x: auto;
  box-sizing: border-box;
}

.supplier-pagination :deep(.pagination-container) {
  position: static !important;
  flex: 0 0 auto;
  width: auto;
  height: auto;
  min-height: 32px;
  margin: 0;
  padding: 0 !important;
  background: transparent;
}

.supplier-pagination :deep(.el-pagination) {
  position: static !important;
  right: auto !important;
  width: auto;
  justify-content: flex-end;
}

.preview-alert,
.preview-summary {
  margin-bottom: 16px;
}

.preview-summary :deep(.el-descriptions-item__content) {
  white-space: nowrap;
}

.preview-summary :deep(.el-descriptions-item__cell) {
  overflow: visible;
}

.preview-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.settlement-target {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 12px 0;
}

.settlement-dates {
  display: grid;
  grid-template-columns: repeat(2, minmax(280px, 1fr));
  gap: 16px;
  margin: 16px 0;
  padding: 14px 16px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
}

.settlement-date-field {
  display: grid;
  grid-template-columns: 90px minmax(170px, 220px) 1fr;
  align-items: center;
  gap: 10px;
}

.settlement-date-field > span { font-weight: 600; }
.settlement-date-field small { color: var(--el-text-color-secondary); }

.settlement-memo-field {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: 90px 1fr;
  align-items: start;
  gap: 10px;
}

.settlement-memo-field > span { font-weight: 600; padding-top: 6px; }

.settlement-target__label {
  flex: 0 0 auto;
  color: var(--el-text-color-regular);
  font-weight: 600;
}

.settlement-target__input-wrap {
  width: 190px;
}

.settlement-target__input-wrap.is-blocked {
  cursor: pointer;
}

.settlement-target__input-wrap.is-blocked :deep(.el-input-number) {
  pointer-events: none;
}

.settlement-target__input {
  width: 100%;
}

.settlement-target__tip {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.preview-toolbar__tip {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.force-sku-query {
  margin-bottom: 4px;
}

.force-sku-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
}

.force-sku-selected-summary {
  flex: 1 1 300px;
  text-align: left;
  color: var(--el-text-color-regular);
}

.force-sku-selected-summary strong {
  display: inline-block;
  margin-left: 10px;
  font-size: 20px;
  color: var(--el-color-primary);
  font-variant-numeric: tabular-nums;
}

.force-sku-selected-summary__tip {
  margin-top: 4px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.5;
}

.force-sku-footer__actions {
  display: flex;
  flex: 0 0 auto;
  margin-left: auto;
}

.preview-pagination,
.force-sku-pagination {
  display: flex;
  justify-content: flex-end;
  width: 100%;
  padding-top: 12px;
  overflow-x: auto;
  box-sizing: border-box;
}

.preview-pagination :deep(.pagination-container),
.force-sku-pagination :deep(.pagination-container) {
  position: static !important;
  flex: 0 0 auto;
  width: auto;
  height: auto;
  min-height: 32px;
  margin: 0;
  padding: 0 !important;
  background: transparent;
}

.preview-pagination :deep(.el-pagination),
.force-sku-pagination :deep(.el-pagination) {
  position: static !important;
  right: auto !important;
  width: auto;
  justify-content: flex-end;
}

.force-amount-input {
  width: 135px;
}

.order-number-link {
  margin-right: 10px;
  text-decoration: underline;
}

.supplier-settlement-page :deep(.amount-column .cell) {
  white-space: nowrap;
}

@media (max-width: 1200px) {
  .summary-grid.is-stock { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .summary-grid.is-sales,
  .summary-grid.is-money { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .pending-source-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 768px) {
  .settlement-dates { grid-template-columns: 1fr; }
  .settlement-date-field { grid-template-columns: 1fr; }
  .settlement-memo-field { grid-template-columns: 1fr; }
  .listed-time-filter {
    width: 100%;
    margin-right: 0;
  }

  .listed-time-filter :deep(.el-form-item__content) { min-width: 0; flex: 1; }
  .listed-time-picker { width: 100% !important; }

  .summary-grid.is-stock,
  .summary-grid.is-sales,
  .summary-grid.is-money { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .supplier-pagination { justify-content: flex-start; }
  .preview-toolbar { align-items: flex-start; flex-direction: column; }
  .settlement-target { align-items: flex-start; flex-direction: column; }
}
</style>

<style>
.status-filter-popper .el-select-dropdown__wrap {
  max-height: 204px;
}

.status-filter-popper .el-select-dropdown__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.status-filter-popper .el-scrollbar__bar {
  opacity: 1 !important;
  width: 8px;
}

.status-filter-popper .el-scrollbar__thumb {
  background-color: var(--el-text-color-secondary);
  opacity: 0.55;
}
</style>
