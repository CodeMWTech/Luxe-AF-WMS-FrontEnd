<template>
  <div class="app-container live-rooms" data-runtime-i18n-ignore="true" v-loading="loading">
    <el-card>
    <header class="live-rooms__head">
      <div class="live-rooms__title">
        <span class="live-rooms__logo"><el-icon :size="22"><DataAnalysis /></el-icon></span>
        <div>
          <h2>{{ t('直播间数据分析') }}</h2>
          <p>{{ t('按库存统计中的 8 个直播间汇总。默认看全部，可以只选一间，也可以同时选几间。') }}</p>
        </div>
      </div>
      <div class="live-rooms__actions">
        <span class="live-rooms__sync" :title="t('每 5 分钟自动拉取一次最新数据，时间为美西时间')">
          <i class="live-rooms__dot" />
          {{ t('每 5 分钟自动更新') }}<em v-if="lastSyncAt"> · {{ t('上次同步') }} {{ lastSyncAt }} {{ t('（美西时间）') }}</em>
        </span>
        <el-button @click="resetAll">{{ t('重置') }}</el-button>
        <el-button :loading="loading" @click="load">{{ t('刷新') }}</el-button>
        <el-button :loading="loading" type="primary" plain @click="refreshNow">{{ t('同步数据') }}</el-button>
      </div>
    </header>

    <section class="live-rooms__filters">
      <div class="filter-field">
        <span class="filter-head">
          <el-tooltip :content="t('可以只选一间，也可以同时选几间。留空就是 8 间一起看。')" placement="top" :show-after="200">
            <span class="filter-name">{{ t('直播间') }}<i class="filter-tip">?</i></span>
          </el-tooltip>
        </span>
        <el-select
          v-model="roomIds"
          multiple
          clearable
          collapse-tags
          :max-collapse-tags="1"
          teleported
          popper-class="live-room-filter-popper"
          :placeholder="t('全部直播间')"
        >
          <el-option v-for="room in rooms" :key="room.id" :label="room.name" :value="room.id" />
        </el-select>
      </div>
      <div class="filter-field is-category" :class="{ 'has-tree': categoryMode !== 'all' }">
        <span class="filter-name-row">
          <el-tooltip :content="t('先选怎么看分类：不限分类、只选一个分类看品牌，或一次选多个分类。选中上一级时，它下面的子分类也一起算。')" placement="top" :show-after="200">
            <span class="filter-name">{{ t('分类') }}<i class="filter-tip">?</i></span>
          </el-tooltip>
          <button
            v-show="categoryMode !== 'all'"
            type="button"
            class="filter-switch"
            :class="{ 'is-on': hideEmptyCategories }"
            :title="t('打开后，未入库、已入库、已售出都是 0 的分类不显示在下拉里。')"
            @click="toggleHideEmptyCategories"
          >
            <el-icon :size="12"><Filter /></el-icon>{{ t('只显示有数据') }}
          </button>
        </span>
        <div class="filter-pair">
          <el-select :key="'category-mode-' + isEn" v-model="categoryMode" class="filter-pair__mode" teleported popper-class="live-room-filter-popper" @change="onCategoryModeChange">
            <el-option value="all" :label="t('不限分类')" />
            <el-option value="single" :label="t('单分类 · 看品牌')" />
            <el-option value="multi" :label="t('多分类')" />
          </el-select>
          <el-tree-select
            v-if="categoryMode === 'single'"
            :key="'category-single-' + categoryPickerEpoch"
            v-model="categoryIdSingle"
            class="filter-pair__tree"
            :data="categoryPickerTree"
            :props="{ value: 'id', label: 'label', children: 'children' }"
            value-key="id"
            check-strictly
            clearable
            filterable
            teleported
            popper-class="live-room-filter-popper"
            default-expand-all
            :placeholder="t('请选择一个分类')"
            @change="onCategoryChange"
          />
          <el-tree-select
            v-else-if="categoryMode === 'multi'"
            :key="'category-multi-' + categoryPickerEpoch"
            v-model="categoryIds"
            class="filter-pair__tree"
            :data="categoryPickerTree"
            :props="{ value: 'id', label: 'label', children: 'children' }"
            value-key="id"
            multiple
            collapse-tags
            :max-collapse-tags="1"
            show-checkbox
            check-strictly
            check-on-click-node
            clearable
            filterable
            teleported
            popper-class="live-room-filter-popper"
            default-expand-all
            :placeholder="t('请选择一个或多个分类')"
            @change="onCategoryChange"
          />
        </div>
      </div>
      <div class="filter-field">
        <span class="filter-name-row">
          <el-tooltip :content="t('按品牌名字筛选，同一个名字只出现一次。选了分类之后，和商品管理里这个分类能选的品牌一致。有的分类是开放品牌，品牌并没有单独建在这个分类下面。')" placement="top" :show-after="200">
            <span class="filter-name">{{ t('品牌') }}<i class="filter-tip">?</i></span>
          </el-tooltip>
          <button
            type="button"
            class="filter-switch"
            :class="{ 'is-on': hideEmptyBrands }"
            :title="t('打开后，未入库、已入库、已售出都是 0 的品牌不显示在下拉里。')"
            @click="toggleHideEmptyBrands"
          >
            <el-icon :size="12"><Filter /></el-icon>{{ t('只显示有数据') }}
          </button>
        </span>
        <el-select v-model="brandIds" multiple clearable filterable reserve-keyword default-first-option collapse-tags :max-collapse-tags="1" teleported popper-class="live-room-filter-popper" :placeholder="brandPlaceholder" :title="brandPlaceholder" @change="load">
          <el-option v-for="brand in visibleBrandOptions" :key="brand.key" :label="brand.name" :value="brand.key">
            <span class="brand-option">
              <span class="brand-option__name">{{ brand.name }}</span>
              <span v-if="brandCountOf(brand.key)" class="brand-option__count">{{ brandCountOf(brand.key) }}</span>
            </span>
          </el-option>
        </el-select>
      </div>
      <div class="filter-field is-range">
        <span class="filter-head">
          <el-tooltip :content="t('已售出按这段出库完成时间；未入库、已入库按结束当天的库存快照，和库存统计选同一天一样。')" placement="top" :show-after="200">
            <span class="filter-name">{{ t('统计区间') }}<i class="filter-tip">?</i></span>
          </el-tooltip>
        </span>
        <div class="filter-range">
          <el-date-picker
            v-model="soldRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            unlink-panels
            clearable
            teleported
            placement="bottom-start"
            :popper-options="rangePickerPopperOptions"
            popper-class="live-room-range-popper"
            :start-placeholder="t('开始日期')"
            :end-placeholder="t('结束日期')"
            :shortcuts="soldRangeShortcuts"
            :disabled-date="disableFutureDate"
            @change="onSoldRangeChange"
            @visible-change="onRangePickerVisible"
          />
        </div>
      </div>
      <div class="filter-field is-sku">
        <span class="filter-head">
          <el-tooltip :content="t('按商品名称模糊匹配。输入关键词后按回车，明细表只显示名称里包含这个词的商品；点右侧清除按钮恢复全部。')" placement="top" :show-after="200">
            <span class="filter-name">{{ t('商品名称') }}<i class="filter-tip">?</i></span>
          </el-tooltip>
        </span>
        <el-input
          v-model="itemNameFind"
          clearable
          :placeholder="t('输入商品名称后回车')"
          @keyup.enter="applyItemNameFind"
          @clear="clearItemNameFind"
        />
      </div>
      <div class="filter-field is-sku">
        <span class="filter-head">
          <el-tooltip :content="t('输入或粘贴 SKU 编号后按回车。下面的商品明细会滚到这一行并标黄。只影响明细列表，不改变上面的统计。')" placement="top" :show-after="200">
            <span class="filter-name">{{ t('SKU 定位') }}<i class="filter-tip">?</i></span>
          </el-tooltip>
        </span>
        <el-input
          v-model="skuFind"
          clearable
          :placeholder="t('输入 SKU 后回车')"
          @keyup.enter="findSku"
          @clear="clearSkuFind"
        />
      </div>
    </section>

    <el-alert v-if="missingNames.length" :title="t('没有找到这些直播间') + '：' + missingNames.join('、')" type="warning" :closable="false" />
    </el-card>

    <section class="metric-board">
      <div class="metric-grid">
        <button
          v-for="card in metricCards"
          :key="card.key"
          type="button"
          class="metric"
          :class="['is-' + card.key, { 'is-on': explainKey === card.key }]"
          @click="explainKey = explainKey === card.key ? '' : card.key"
        >
          <span v-if="explainKey === card.key" class="metric__watching">{{ t('正在查看') }}</span>
          <span class="metric__top">
            <span class="metric__icon"><el-icon :size="18"><component :is="card.icon" /></el-icon></span>
            <span class="metric__mark">{{ t(card.title) }}</span>
          </span>
          <strong>{{ card.value }}</strong>
          <el-tooltip :content="t(card.brief)" placement="top" :show-after="200">
            <em>{{ t(card.brief) }}</em>
          </el-tooltip>
          <small :class="explainKey === card.key ? 'is-close' : 'is-open'">{{ explainKey === card.key ? t('收起说明') : t('查看怎么统计') }}</small>
        </button>
      </div>
      <div v-if="activeMetric" class="metric-note" :class="'is-' + activeMetric.key">
        <h3>{{ t(activeMetric.title) }}</h3>
        <p v-for="(line, index) in activeMetric.lines" :key="index">
          <b>{{ t(line.label) }}</b>
          <template v-for="(part, partIndex) in line.parts" :key="partIndex">
            <router-link v-if="part.to" class="menu-tag" :to="part.to">{{ t(part.name) }}</router-link>
            <span v-else-if="part.name" class="menu-tag is-spot">{{ t(part.name) }}</span>
            <span v-else>{{ t(part.text) }}</span>
          </template>
        </p>
        <p v-if="activeMetric.note" class="metric-note__warn"><b>{{ t('特别说明') }}</b>{{ t(activeMetric.note) }}</p>
      </div>
    </section>

    <el-card>
    <section class="live-rooms__stage" :class="{ 'is-focus': focusId }">
      <article class="chart" :class="chartClass('mix')">
        <header class="chart__head">
          <span class="chart__name" :title="chartTitle('库存状态占比')">{{ t('库存状态占比') }}</span>
          <span class="chart__tools">
            <span class="chart__orient" @click.stop>
              <button type="button" :class="{ 'is-on': mixMeasure === 'qty' }" @click="mixMeasure = 'qty'">{{ t('按数量') }}</button>
              <button type="button" :class="{ 'is-on': mixMeasure === 'amount' }" :disabled="!amountModeReady" :title="amountModeReady ? '' : t('没有价格权限')" @click="mixMeasure = 'amount'">{{ t('按金额') }}</button>
            </span>
            <button type="button" class="chart__focus" @click.stop="focusChart('mix')">{{ focusLabel('mix') }}</button>
          </span>
        </header>
        <div class="chart__scope" :class="{ 'is-empty': !scopeChips.length && !hasRange }" @click.stop>
          <template v-if="scopeChips.length || hasRange">
            <el-tooltip v-for="chip in [...scopeChips, ...chartScopeMixin]" :key="chip.key" placement="top" :show-after="150" popper-class="chart-scope-tip">
              <template #content>
                <div class="chart-scope-tip__inner">
                  <b>{{ chip.label }}</b>
                  <span>{{ chip.full }}</span>
                </div>
              </template>
              <span class="chart__scope-item" :class="'is-' + chip.key">
                <i>{{ chip.label }}</i>{{ chip.value }}
              </span>
            </el-tooltip>
          </template>
          <span v-else class="chart__scope-empty">{{ t('全部直播间 · 全部分类 · 全部品牌 · 全部时间') }}</span>
        </div>
        <p v-if="focusId === 'mix' && !enlargedRoomId" class="chart__note" @click.stop>{{ t(chartNote.mix) }}</p>
        <div v-show="!(focusId === 'mix' && enlargedRoomId)" class="chart__plot" :class="{ 'has-side': focusId === 'mix' && mixSideRows.length, 'has-cat': showMixCategoryPie }">
          <div ref="mixEl" class="chart__canvas" />
          <div v-if="showMixCategoryPie" class="chart__pie is-mix-cat" @click.stop>
            <header>{{ mixCategoryPieTitle }}</header>
            <div ref="mixCategoryEl" class="chart__pie-canvas" />
          </div>
          <div v-if="focusId === 'mix' && mixSideRows.length" class="chart__side is-mix" @click.stop>
            <header><span>{{ t('各直播间占每种状态的比例') }}</span></header>
            <div class="chart__side-head">
              <span />
              <em>{{ t('未入库') }}</em>
              <em>{{ t('已入库') }}</em>
              <em>{{ t('已售出') }}</em>
            </div>
            <ol>
              <li v-for="row in mixSideRows" :key="row.id">
                <span class="chart__side-name">{{ row.name }}</span>
                <em>{{ row.unstocked }}</em>
                <em>{{ row.stocked }}</em>
                <em>{{ row.sold }}</em>
              </li>
            </ol>
          </div>
        </div>
      </article>

      <article class="chart" :class="chartClass('compare')">
        <header class="chart__head">
          <span class="chart__name" :title="chartTitle('直播间对比')">{{ t('直播间对比') }}</span>
          <span class="chart__tools">
            <span class="chart__orient" @click.stop>
              <button type="button" :class="{ 'is-on': compareMeasure === 'qty' }" @click="compareMeasure = 'qty'">{{ t('按数量') }}</button>
              <button type="button" :class="{ 'is-on': compareMeasure === 'amount' }" :disabled="!amountModeReady" :title="amountModeReady ? '' : t('没有价格权限')" @click="compareMeasure = 'amount'">{{ t('按金额') }}</button>
            </span>
            <button type="button" class="chart__focus" @click.stop="focusChart('compare')">{{ focusLabel('compare') }}</button>
          </span>
        </header>
        <div class="chart__scope" :class="{ 'is-empty': !scopeChips.length && !hasRange }" @click.stop>
          <template v-if="scopeChips.length || hasRange">
            <el-tooltip v-for="chip in [...scopeChips, ...chartScopeMixin]" :key="chip.key" placement="top" :show-after="150" popper-class="chart-scope-tip">
              <template #content>
                <div class="chart-scope-tip__inner">
                  <b>{{ chip.label }}</b>
                  <span>{{ chip.full }}</span>
                </div>
              </template>
              <span class="chart__scope-item" :class="'is-' + chip.key">
                <i>{{ chip.label }}</i>{{ chip.value }}
              </span>
            </el-tooltip>
          </template>
          <span v-else class="chart__scope-empty">{{ t('全部直播间 · 全部分类 · 全部品牌 · 全部时间') }}</span>
        </div>
        <div v-if="focusId === 'compare'" class="chart__panel" @click.stop>
          <div class="chart__dims">
            <div class="chart__dim is-inline">
              <span class="chart__label">{{ t('排序') }}</span>
              <span class="chart__group">
                <button v-for="option in compareSortOptions" :key="option.id" type="button" class="chart__pill" :class="{ 'is-on': compareSort === option.id }" @click="compareSort = option.id">{{ t(option.label) }}</button>
              </span>
              <span class="chart__inline-hint">{{ t(compareSortHint) }}</span>
            </div>
          </div>
        </div>
        <p v-if="focusId === 'compare'" class="chart__note" @click.stop>{{ t(chartNote.compare) }}</p>
        <div class="chart__plot" :class="{ 'has-side': compareTable.length }">
          <div ref="compareEl" class="chart__canvas" />
          <div v-if="compareTable.length" class="chart__side" @click.stop>
            <header><span>{{ t(compareTableTitle) }}</span></header>
            <ol>
              <li v-for="room in compareTable" :key="room.id">
                <span class="chart__side-name">{{ room.name }}</span>
                <strong>{{ formatQty(room.value) }}</strong>
              </li>
            </ol>
          </div>
        </div>
      </article>

      <article class="chart" :class="chartClass('rank')">
        <header class="chart__head">
          <span class="chart__name" :title="chartTitle('已售出数量排名')">{{ t('已售出数量排名') }}</span>
          <span class="chart__tools"><span class="chart__orient" @click.stop><button type="button" :class="{ 'is-on': orient.rank === 'h' }" @click="setOrient('rank', 'h')">{{ t('横向') }}</button><button type="button" :class="{ 'is-on': orient.rank === 'v' }" @click="setOrient('rank', 'v')">{{ t('竖向') }}</button></span><button type="button" class="chart__focus" @click.stop="focusChart('rank')">{{ focusLabel('rank') }}</button></span>
        </header>
        <div class="chart__scope" :class="{ 'is-empty': !scopeChips.length && !hasRange }" @click.stop>
          <template v-if="scopeChips.length || hasRange">
            <el-tooltip v-for="chip in [...scopeChips, ...chartScopeMixin]" :key="chip.key" placement="top" :show-after="150" popper-class="chart-scope-tip">
              <template #content>
                <div class="chart-scope-tip__inner">
                  <b>{{ chip.label }}</b>
                  <span>{{ chip.full }}</span>
                </div>
              </template>
              <span class="chart__scope-item" :class="'is-' + chip.key">
                <i>{{ chip.label }}</i>{{ chip.value }}
              </span>
            </el-tooltip>
          </template>
          <span v-else class="chart__scope-empty">{{ t('全部直播间 · 全部分类 · 全部品牌 · 全部时间') }}</span>
        </div>
        <p v-if="focusId === 'rank'" class="chart__note" @click.stop>{{ t(chartNote.rank) }}</p>
        <div class="chart__plot" :class="{ 'has-side': focusId === 'rank' && rankPieRows.length }">
          <div ref="rankEl" class="chart__canvas" />
          <div v-if="focusId === 'rank' && rankPieRows.length" class="chart__pie" @click.stop>
            <header>{{ t('已售出 · 各直播间占比') }}</header>
            <div ref="rankPieEl" class="chart__pie-canvas" />
          </div>
        </div>
      </article>

      <article class="chart" :class="chartClass('rateRank')">
        <header class="chart__head">
          <span class="chart__name" :title="chartTitle('售罄率排名')">{{ t('售罄率排名') }}</span>
          <span class="chart__tools"><span class="chart__orient" @click.stop><button type="button" :class="{ 'is-on': orient.rateRank === 'h' }" @click="setOrient('rateRank', 'h')">{{ t('横向') }}</button><button type="button" :class="{ 'is-on': orient.rateRank === 'v' }" @click="setOrient('rateRank', 'v')">{{ t('竖向') }}</button></span><button type="button" class="chart__focus" @click.stop="focusChart('rateRank')">{{ focusLabel('rateRank') }}</button></span>
        </header>
        <div class="chart__scope" :class="{ 'is-empty': !scopeChips.length && !hasRange }" @click.stop>
          <template v-if="scopeChips.length || hasRange">
            <el-tooltip v-for="chip in [...scopeChips, ...chartScopeMixin]" :key="chip.key" placement="top" :show-after="150" popper-class="chart-scope-tip">
              <template #content>
                <div class="chart-scope-tip__inner">
                  <b>{{ chip.label }}</b>
                  <span>{{ chip.full }}</span>
                </div>
              </template>
              <span class="chart__scope-item" :class="'is-' + chip.key">
                <i>{{ chip.label }}</i>{{ chip.value }}
              </span>
            </el-tooltip>
          </template>
          <span v-else class="chart__scope-empty">{{ t('全部直播间 · 全部分类 · 全部品牌 · 全部时间') }}</span>
        </div>
        <p v-if="focusId === 'rateRank'" class="chart__note" @click.stop>{{ t(chartNote.rateRank) }}</p>
        <div class="chart__plot" :class="{ 'has-side': focusId === 'rateRank' && rateRankPieRows.length }">
          <div ref="rateRankEl" class="chart__canvas" />
          <div v-if="focusId === 'rateRank' && rateRankPieRows.length" class="chart__pie" @click.stop>
            <header>{{ t('售罄率 · 各直播间占比') }}</header>
            <div ref="rateRankPieEl" class="chart__pie-canvas" />
          </div>
        </div>
      </article>

      <article class="chart" :class="chartClass('profit')">
        <header class="chart__head">
          <span class="chart__name" :title="chartTitle('实际利润')">{{ t('实际利润') }}</span>
          <span class="chart__tools"><span class="chart__orient" @click.stop><button type="button" :class="{ 'is-on': orient.profit === 'h' }" @click="setOrient('profit', 'h')">{{ t('横向') }}</button><button type="button" :class="{ 'is-on': orient.profit === 'v' }" @click="setOrient('profit', 'v')">{{ t('竖向') }}</button></span><button type="button" class="chart__focus" @click.stop="focusChart('profit')">{{ focusLabel('profit') }}</button></span>
        </header>
        <div class="chart__scope" :class="{ 'is-empty': !scopeChips.length && !hasRange }" @click.stop>
          <template v-if="scopeChips.length || hasRange">
            <el-tooltip v-for="chip in [...scopeChips, ...chartScopeMixin]" :key="chip.key" placement="top" :show-after="150" popper-class="chart-scope-tip">
              <template #content>
                <div class="chart-scope-tip__inner">
                  <b>{{ chip.label }}</b>
                  <span>{{ chip.full }}</span>
                </div>
              </template>
              <span class="chart__scope-item" :class="'is-' + chip.key">
                <i>{{ chip.label }}</i>{{ chip.value }}
              </span>
            </el-tooltip>
          </template>
          <span v-else class="chart__scope-empty">{{ t('全部直播间 · 全部分类 · 全部品牌 · 全部时间') }}</span>
        </div>
        <div v-if="focusId === 'profit'" class="chart__panel" @click.stop>
          <div class="chart__dims">
            <div class="chart__dim">
              <span class="chart__label">{{ t('算哪些') }}</span>
              <span class="chart__group">
                <button v-for="mode in profitModes" :key="mode.id" type="button" class="chart__pill" :class="{ 'is-on': profitMode === mode.id }" @click="profitMode = mode.id">{{ t(mode.label) }}</button>
              </span>
            </div>
            <div class="chart__dim">
              <span class="chart__label">{{ t('怎么看') }}</span>
              <span class="chart__group">
                <button v-for="view in profitViews" :key="view.id" type="button" class="chart__pill" :class="{ 'is-on': profitView === view.id }" :disabled="view.id === 'percent' && profitMode === 'sold'" :title="view.id === 'percent' && profitMode === 'sold' ? t('只选已售出时每间都是 100%，看不出差别。先选后面两种再按比例看。') : ''" @click="profitView = view.id">{{ t(view.label) }}</button>
              </span>
            </div>
            <div v-if="profitView === 'percent' && profitMode !== 'sold'" class="chart__dim">
              <span class="chart__label">{{ t('排序') }}</span>
              <span class="chart__group">
                <button v-for="option in profitSortOptions" :key="option.id" type="button" class="chart__pill" :class="{ 'is-on': profitSortBy === option.id }" @click="profitSortBy = option.id">{{ t(option.label) }}</button>
              </span>
            </div>
          </div>
          <div class="chart__foot">
            <p class="chart__hint">{{ profitHint }}</p>
            <button type="button" class="chart__more" @click="profitRulesOpen = !profitRulesOpen">{{ t(profitRulesOpen ? '收起计算规则' : '计算规则') }}</button>
          </div>
          <ul v-if="profitRulesOpen" class="chart__rules">
            <li v-for="formula in profitFormulas" :key="formula">{{ t(formula) }}</li>
          </ul>
        </div>
        <div class="chart__plot" :class="{ 'has-side': focusId === 'profit' && profitPieRows.length }">
          <div ref="profitEl" class="chart__canvas" />
          <div v-if="focusId === 'profit' && profitPieRows.length" class="chart__pie" @click.stop>
            <header>{{ t('已售出利润 · 各直播间占比') }}</header>
            <div ref="profitPieEl" class="chart__pie-canvas" />
          </div>
        </div>
      </article>

      <article class="chart" :class="chartClass('cost')">
        <header class="chart__head">
          <span class="chart__name" :title="chartTitle('在库成本')">{{ t('在库成本') }}</span>
          <span class="chart__tools"><span class="chart__orient" @click.stop><button type="button" :class="{ 'is-on': orient.cost === 'h' }" @click="setOrient('cost', 'h')">{{ t('横向') }}</button><button type="button" :class="{ 'is-on': orient.cost === 'v' }" @click="setOrient('cost', 'v')">{{ t('竖向') }}</button></span><button type="button" class="chart__focus" @click.stop="focusChart('cost')">{{ focusLabel('cost') }}</button></span>
        </header>
        <div class="chart__scope" :class="{ 'is-empty': !scopeChips.length && !hasRange }" @click.stop>
          <template v-if="scopeChips.length || hasRange">
            <el-tooltip v-for="chip in [...scopeChips, ...chartScopeMixin]" :key="chip.key" placement="top" :show-after="150" popper-class="chart-scope-tip">
              <template #content>
                <div class="chart-scope-tip__inner">
                  <b>{{ chip.label }}</b>
                  <span>{{ chip.full }}</span>
                </div>
              </template>
              <span class="chart__scope-item" :class="'is-' + chip.key">
                <i>{{ chip.label }}</i>{{ chip.value }}
              </span>
            </el-tooltip>
          </template>
          <span v-else class="chart__scope-empty">{{ t('全部直播间 · 全部分类 · 全部品牌 · 全部时间') }}</span>
        </div>
        <p v-if="focusId === 'cost'" class="chart__note" @click.stop>{{ t(chartNote.cost) }}</p>
        <div class="chart__plot" :class="{ 'has-side': focusId === 'cost' && costPieRows.length }">
          <div ref="costEl" class="chart__canvas" />
          <div v-if="focusId === 'cost' && costPieRows.length" class="chart__pie" @click.stop>
            <header>{{ t('在库成本 · 各直播间占比') }}</header>
            <div ref="costPieEl" class="chart__pie-canvas" />
          </div>
        </div>
      </article>

      <article class="chart is-price-band" :class="chartClass('price')">
        <header class="chart__head">
          <span class="chart__name" :title="chartTitle('价格区间分布')">{{ t('价格区间分布') }}</span>
          <span class="chart__tools"><button type="button" class="chart__focus" @click.stop="focusChart('price')">{{ focusLabel('price') }}</button></span>
        </header>
        <div class="chart__scope" :class="{ 'is-empty': !scopeChips.length && !hasRange }" @click.stop>
          <template v-if="scopeChips.length || hasRange">
            <el-tooltip v-for="chip in [...scopeChips, ...chartScopeMixin]" :key="chip.key" placement="top" :show-after="150" popper-class="chart-scope-tip">
              <template #content>
                <div class="chart-scope-tip__inner">
                  <b>{{ chip.label }}</b>
                  <span>{{ chip.full }}</span>
                </div>
              </template>
              <span class="chart__scope-item" :class="'is-' + chip.key">
                <i>{{ chip.label }}</i>{{ chip.value }}
              </span>
            </el-tooltip>
          </template>
          <span v-else class="chart__scope-empty">{{ t('全部直播间 · 全部分类 · 全部品牌 · 全部时间') }}</span>
        </div>
        <p v-if="focusId === 'price'" class="chart__note" @click.stop>{{ t(chartNote.price) }}</p>
        <div class="chart__plot">
          <div ref="priceEl" class="chart__canvas" />
        </div>
      </article>
    </section>
    <section v-if="focusId === 'price' && priceRoomCharts.length" class="price-room-board">
      <header class="price-room-board__head">
        <h3>{{ t('各直播间 · 价格区间分布') }}</h3>
      </header>
      <div class="price-room-board__grid">
        <article v-for="room in priceRoomCharts" :key="room.id" class="price-room-chart">
          <header>
            <span class="price-room-chart__dot" :style="{ background: roomColor(room.name) }" />
            <span class="price-room-chart__name">{{ room.name }}</span>
          </header>
          <div :ref="el => setPriceRoomEl(room.id, el)" class="price-room-chart__canvas" />
        </article>
      </div>
    </section>
    <section v-if="focusId === 'mix' && singleCategory && !enlargedRoomId" class="split-board" v-loading="splitLoading">
      <article>
        <header>{{ t('未入库') }} · {{ t(mixMeasure === 'amount' ? '各品牌金额占比' : '各品牌占比') }}</header>
        <div ref="splitUnstockedEl" class="split-board__canvas" />
      </article>
      <article>
        <header>{{ t('已入库') }} · {{ t(mixMeasure === 'amount' ? '各品牌金额占比' : '各品牌占比') }}</header>
        <div ref="splitStockedEl" class="split-board__canvas" />
      </article>
      <article>
        <header>{{ t('已售出') }} · {{ t(mixMeasure === 'amount' ? '各品牌金额占比' : '各品牌占比') }}</header>
        <div ref="splitSoldEl" class="split-board__canvas" />
      </article>
    </section>
    <section v-if="brandMixNote.length" class="chart-mix">
      <h3>{{ t('这些品牌实际算进了哪些分类') }}</h3>
      <p>{{ t('你没有选分类，所以按品牌名字合并。同一个名字如果在多个分类里都建过，这些分类都会算进上面这张图。') }}</p>
      <ul>
        <li v-for="brand in brandMixNote" :key="brand.key">
          <strong>{{ brand.name }}</strong>
          <span>{{ brand.categories.length ? brand.categories.join('、') : t('未挂分类') }}</span>
        </li>
      </ul>
    </section>

    <section v-if="focusId === 'mix' && enlargedRoom" class="room-focus">
      <header>
        <div>
          <strong class="room-chip" :style="{ '--room-color': roomColor(enlargedRoom.name) }">{{ enlargedRoom.name }}</strong>
          <p>{{ t('只放大这一间。上面的总环形图先收起来，筛选仍以顶部为准。点收回或再点同一间即可回去。') }}</p>
        </div>
        <button type="button" class="room__zoom is-on" @click="enlargeRoom(enlargedRoom.id)">
          <el-icon><ScaleToOriginal /></el-icon><span>{{ t('收回总览') }}</span>
        </button>
      </header>
      <div class="room-focus__plots" :class="{ 'has-brand': singleCategory }">
        <article>
          <header>{{ t(mixMeasure === 'amount' ? '状态金额' : '状态数量') }}</header>
          <div ref="roomFocusStatusEl" class="room-focus__canvas" />
        </article>
        <article v-if="singleCategory">
          <header>{{ t(mixMeasure === 'amount' ? '品牌金额' : '品牌占比') }}</header>
          <div ref="roomFocusBrandEl" class="room-focus__canvas" />
        </article>
      </div>
      <ul>
        <li><i class="is-unstocked" />{{ t('未入库') }} {{ roomStatusText(enlargedRoom, 'unstocked') }}</li>
        <li><i class="is-stocked" />{{ t('已入库') }} {{ roomStatusText(enlargedRoom, 'stocked') }}</li>
        <li><i class="is-sold" />{{ t('已售出') }} {{ roomStatusText(enlargedRoom, 'sold') }}</li>
      </ul>
    </section>

    <section v-if="focusId === 'mix'" class="live-rooms__cards-wrap">
      <div class="room-toolbar" @click.stop>
        <div class="room-toolbar__copy">
          <strong>{{ t('各直播间') }}</strong>
          <span>{{ t('每张卡片右上角都可以单独放大。放大后上方只看这一间，收回后回到总体分析。') }}</span>
        </div>
        <span class="chart__orient">
          <button type="button" :class="{ 'is-on': mixMeasure === 'qty' }" @click="mixMeasure = 'qty'">{{ t('按数量') }}</button>
          <button type="button" :class="{ 'is-on': mixMeasure === 'amount' }" :disabled="!amountModeReady" :title="amountModeReady ? '' : t('没有价格权限')" @click="mixMeasure = 'amount'">{{ t('按金额') }}</button>
        </span>
      </div>
      <section class="live-rooms__cards">
      <article
        v-for="room in shownRooms"
        :key="room.id"
        class="room"
        :class="{ 'is-on': enlargedRoomId === room.id, 'has-brand': singleCategory }"
      >
        <header>
          <strong class="room-chip" :style="{ '--room-color': roomColor(room.name) }">{{ room.name }}</strong>
          <button
            type="button"
            class="room__zoom"
            :class="{ 'is-on': enlargedRoomId === room.id }"
            @click.stop="enlargeRoom(room.id)"
          >
            <el-icon><component :is="enlargedRoomId === room.id ? ScaleToOriginal : FullScreen" /></el-icon>
            <span>{{ enlargedRoomId === room.id ? t('收回总览') : t('放大这一间') }}</span>
          </button>
        </header>
        <div class="room__plots">
          <div class="room__status">
            <small>{{ t(mixMeasure === 'amount' ? '状态金额' : '状态数量') }}</small>
            <div :ref="el => setPieEl(room.id, el)" class="room__pie" />
          </div>
          <div v-if="singleCategory" class="room__brand">
            <small>{{ t(mixMeasure === 'amount' ? '品牌金额' : '品牌占比') }}</small>
            <div :ref="el => setBrandPieEl(room.id, el)" class="room__pie" />
          </div>
        </div>
        <ul>
          <li><i class="is-unstocked" />{{ t('未入库') }} {{ roomStatusText(room, 'unstocked') }}</li>
          <li><i class="is-stocked" />{{ t('已入库') }} {{ roomStatusText(room, 'stocked') }}</li>
          <li><i class="is-sold" />{{ t('已售出') }} {{ roomStatusText(room, 'sold') }}</li>
        </ul>
      </article>
      </section>
    </section>
    </el-card>

    <el-card>
      <section ref="detailBlockRef" class="detail-block">
        <header class="detail-block__head">
          <div class="detail-block__title">
            <h3>{{ t('全部状态 · 商品明细') }}</h3>
            <p>{{ t('未入库只统计已映射到直播间的商品，已入库是当前在库数量，已售出按出库完成时间统计。三个数量口径独立，不能相加当作总数。') }}</p>
          </div>
          <div class="detail-block__tools">
            <el-select v-model="detailSortBy" size="small" class="detail-block__sort" @change="onDetailSortChange">
              <el-option v-for="option in detailSortFields" :key="option.id" :label="t(option.label)" :value="option.id">
                <span class="sort-option">
                  <span class="sort-option__label">{{ t(option.label) }}</span>
                  <el-tooltip placement="right" :show-after="100" popper-class="sort-option-tip">
                    <template #content>
                      <div class="sort-option-tip__inner">
                        <b>{{ t(option.label) }}</b>
                        <span>{{ t(option.hint) }}</span>
                        <em>{{ t('升序还是降序，由右边的选择决定。') }}</em>
                      </div>
                    </template>
                    <span class="sort-option__tip" @click.stop>?</span>
                  </el-tooltip>
                </span>
              </el-option>
            </el-select>
            <el-select v-model="detailSortOrder" size="small" class="detail-block__order" @change="onDetailSortChange">
              <el-option :label="t('降序')" value="desc" />
              <el-option :label="t('升序')" value="asc" />
            </el-select>
            <el-tooltip placement="top" :show-after="150" popper-class="chart-scope-tip">
              <template #content>
                <div class="chart-scope-tip__inner">
                  <b>{{ t('默认排序') }}</b>
                  <span>{{ t('先按已入库从多到少排；已入库数量相同时，按已售出从多到少排；再相同按 SKU 排。') }}</span>
                </div>
              </template>
              <span class="detail-block__resethover">
                <el-button size="small" class="detail-block__reset" :disabled="isDefaultSort" @click="resetDetailSort">{{ t('恢复默认') }}</el-button>
              </span>
            </el-tooltip>
            <span class="detail-block__count">{{ t('共') }} {{ formatQty(detailTotal) }} {{ t('条') }}</span>
          </div>
        </header>
        <section class="live-rooms__filters is-detail">
          <div class="filter-field">
            <span class="filter-head">
              <el-tooltip :content="t('可以只选一间，也可以同时选几间。留空就是 8 间一起看。')" placement="top" :show-after="200">
                <span class="filter-name">{{ t('直播间') }}<i class="filter-tip">?</i></span>
              </el-tooltip>
            </span>
            <el-select
              v-model="roomIds"
              multiple
              clearable
              collapse-tags
              :max-collapse-tags="1"
              teleported
              popper-class="live-room-filter-popper"
              :placeholder="t('全部直播间')"
            >
              <el-option v-for="room in rooms" :key="room.id" :label="room.name" :value="room.id" />
            </el-select>
          </div>
          <div class="filter-field is-category" :class="{ 'has-tree': categoryMode !== 'all' }">
            <span class="filter-name-row">
              <el-tooltip :content="t('先选怎么看分类：不限分类、只选一个分类看品牌，或一次选多个分类。选中上一级时，它下面的子分类也一起算。')" placement="top" :show-after="200">
                <span class="filter-name">{{ t('分类') }}<i class="filter-tip">?</i></span>
              </el-tooltip>
              <button
                v-show="categoryMode !== 'all'"
                type="button"
                class="filter-switch"
                :class="{ 'is-on': hideEmptyCategories }"
                :title="t('打开后，未入库、已入库、已售出都是 0 的分类不显示在下拉里。')"
                @click="toggleHideEmptyCategories"
              >
                <el-icon :size="12"><Filter /></el-icon>{{ t('只显示有数据') }}
              </button>
            </span>
            <div class="filter-pair">
              <el-select :key="'category-mode-detail-' + isEn" v-model="categoryMode" class="filter-pair__mode" teleported popper-class="live-room-filter-popper" @change="onCategoryModeChange">
                <el-option value="all" :label="t('不限分类')" />
                <el-option value="single" :label="t('单分类 · 看品牌')" />
                <el-option value="multi" :label="t('多分类')" />
              </el-select>
              <el-tree-select
                v-if="categoryMode === 'single'"
                :key="'category-single-detail-' + categoryPickerEpoch"
                v-model="categoryIdSingle"
                class="filter-pair__tree"
                :data="categoryPickerTree"
                :props="{ value: 'id', label: 'label', children: 'children' }"
                value-key="id"
                check-strictly
                clearable
                filterable
                teleported
                popper-class="live-room-filter-popper"
                default-expand-all
                :placeholder="t('请选择一个分类')"
                @change="onCategoryChange"
              />
              <el-tree-select
                v-else-if="categoryMode === 'multi'"
                :key="'category-multi-detail-' + categoryPickerEpoch"
                v-model="categoryIds"
                class="filter-pair__tree"
                :data="categoryPickerTree"
                :props="{ value: 'id', label: 'label', children: 'children' }"
                value-key="id"
                multiple
                collapse-tags
                :max-collapse-tags="1"
                show-checkbox
                check-strictly
                check-on-click-node
                clearable
                filterable
                teleported
                popper-class="live-room-filter-popper"
                default-expand-all
                :placeholder="t('请选择一个或多个分类')"
                @change="onCategoryChange"
              />
            </div>
          </div>
          <div class="filter-field">
            <span class="filter-name-row">
              <el-tooltip :content="t('按品牌名字筛选，同一个名字只出现一次。选了分类之后，和商品管理里这个分类能选的品牌一致。有的分类是开放品牌，品牌并没有单独建在这个分类下面。')" placement="top" :show-after="200">
                <span class="filter-name">{{ t('品牌') }}<i class="filter-tip">?</i></span>
              </el-tooltip>
              <button
                type="button"
                class="filter-switch"
                :class="{ 'is-on': hideEmptyBrands }"
                :title="t('打开后，未入库、已入库、已售出都是 0 的品牌不显示在下拉里。')"
                @click="toggleHideEmptyBrands"
              >
                <el-icon :size="12"><Filter /></el-icon>{{ t('只显示有数据') }}
              </button>
            </span>
            <el-select v-model="brandIds" multiple clearable filterable reserve-keyword default-first-option collapse-tags :max-collapse-tags="1" teleported popper-class="live-room-filter-popper" :placeholder="brandPlaceholder" :title="brandPlaceholder" @change="load">
              <el-option v-for="brand in visibleBrandOptions" :key="brand.key" :label="brand.name" :value="brand.key">
                <span class="brand-option">
                  <span class="brand-option__name">{{ brand.name }}</span>
                  <span v-if="brandCountOf(brand.key)" class="brand-option__count">{{ brandCountOf(brand.key) }}</span>
                </span>
              </el-option>
            </el-select>
          </div>
          <div class="filter-field is-range">
            <span class="filter-head">
              <el-tooltip :content="t('已售出按这段出库完成时间；未入库、已入库按结束当天的库存快照，和库存统计选同一天一样。')" placement="top" :show-after="200">
                <span class="filter-name">{{ t('统计区间') }}<i class="filter-tip">?</i></span>
              </el-tooltip>
            </span>
            <div class="filter-range">
              <el-date-picker
                v-model="soldRange"
                type="daterange"
                value-format="YYYY-MM-DD"
                unlink-panels
                clearable
                teleported
                placement="bottom-start"
                :popper-options="rangePickerPopperOptions"
                popper-class="live-room-range-popper"
                :start-placeholder="t('开始日期')"
                :end-placeholder="t('结束日期')"
                :shortcuts="soldRangeShortcuts"
                :disabled-date="disableFutureDate"
                @change="onSoldRangeChange"
                @visible-change="onRangePickerVisible"
              />
            </div>
          </div>
          <div class="filter-field is-sku">
            <span class="filter-head">
              <el-tooltip :content="t('按商品名称模糊匹配。输入关键词后按回车，明细表只显示名称里包含这个词的商品；点右侧清除按钮恢复全部。')" placement="top" :show-after="200">
                <span class="filter-name">{{ t('商品名称') }}<i class="filter-tip">?</i></span>
              </el-tooltip>
            </span>
            <el-input
              v-model="itemNameFind"
              clearable
              :placeholder="t('输入商品名称后回车')"
              @keyup.enter="applyItemNameFind"
              @clear="clearItemNameFind"
            />
          </div>
          <div class="filter-field is-sku">
            <span class="filter-head">
              <el-tooltip :content="t('输入或粘贴 SKU 编号后按回车。下面的商品明细会滚到这一行并标黄。只影响明细列表，不改变上面的统计。')" placement="top" :show-after="200">
                <span class="filter-name">{{ t('SKU 定位') }}<i class="filter-tip">?</i></span>
              </el-tooltip>
            </span>
            <el-input
              v-model="skuFind"
              clearable
              :placeholder="t('输入 SKU 后回车')"
              @keyup.enter="findSku"
              @clear="clearSkuFind"
            />
          </div>
        </section>
        <div v-if="detailScope.length" class="chart__scope" @click.stop>
          <span v-for="chip in detailScope" :key="chip.key" class="chart__scope-item" :class="'is-' + chip.key">
            <i>{{ chip.label }}</i>{{ chip.value }}
          </span>
        </div>
        <el-table
          ref="detailTableRef"
          :data="detailRows"
          v-loading="detailLoading"
          size="small"
          class="detail-block__table"
          row-key="detailRowKey"
          :row-class-name="detailRowClass"
        >
          <el-table-column :label="t('直播间')" width="120">
            <template #default="{ row }">
              <span v-if="row.roomName" class="room-chip" :style="{ '--room-color': roomColor(row.roomName) }">{{ row.roomName }}</span>
              <span v-else>--</span>
            </template>
          </el-table-column>
          <el-table-column :label="t('商品')" min-width="220">
            <template #default="{ row }">
              <div class="detail-block__item-cell">
                <el-image
                  v-if="row.thumbUrl"
                  class="detail-block__thumb"
                  :src="row.thumbUrl"
                  :preview-src-list="[row.thumbUrl]"
                  fit="cover"
                  preview-teleported
                  lazy
                >
                  <template #error>
                    <span class="detail-block__thumb-empty">{{ t('无图') }}</span>
                  </template>
                </el-image>
                <span v-else class="detail-block__thumb is-empty">{{ t('无图') }}</span>
                <el-tooltip :content="row.itemName || '--'" placement="top" :show-after="300" :disabled="!row.itemName">
                  <span class="detail-block__item">{{ row.itemName || '--' }}</span>
                </el-tooltip>
              </div>
            </template>
          </el-table-column>
          <el-table-column :label="t('SKU')" min-width="120">
            <template #default="{ row }">
              <el-tooltip :content="row.skuCode || '--'" placement="top" :show-after="300" :disabled="!row.skuCode">
                <span class="detail-block__sku">{{ row.skuCode || '--' }}</span>
              </el-tooltip>
            </template>
          </el-table-column>
          <el-table-column :label="t('分类')" prop="categoryName" min-width="120" />
          <el-table-column :label="t('品牌')" prop="brandName" min-width="120" />
          <el-table-column :label="t('采购人')" prop="consignInfo" min-width="110" />
          <el-table-column :label="t('创建时间')" width="180">
            <template #default="{ row }">{{ formatCreateTime(row.createTime) }}</template>
          </el-table-column>
          <el-table-column :label="t('未入库')" width="90" align="right">
            <template #default="{ row }">{{ formatQty(row.unstocked) }}</template>
          </el-table-column>
          <el-table-column :label="t('已入库')" width="90" align="right">
            <template #default="{ row }">{{ formatQty(row.stocked) }}</template>
          </el-table-column>
          <el-table-column :label="t('已售出')" width="90" align="right">
            <template #default="{ row }">{{ formatQty(row.sold) }}</template>
          </el-table-column>
          <el-table-column v-if="detailShowsCost" :label="t('成本价')" width="110" align="right">
            <template #default="{ row }">{{ moneyText(row.costPrice) }}</template>
          </el-table-column>
          <el-table-column v-if="detailShowsPrice" :label="t('销售价')" width="110" align="right">
            <template #default="{ row }">{{ moneyText(row.sellingPrice) }}</template>
          </el-table-column>
          <el-table-column v-if="detailShowsProfit" :label="t('利润')" width="105" align="right">
            <template #default="{ row }">
              <span :class="{ 'detail-block__profit-neg': Number(row.profit) < 0 }">{{ moneyText(row.profit) }}</span>
            </template>
          </el-table-column>
        </el-table>
        <div class="detail-block__foot">
          <el-pagination
            :current-page="detailPage"
            :page-size="detailPageSize"
            :total="detailTotal"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next"
            background
            @current-change="onDetailPageChange"
            @size-change="onDetailSizeChange"
          />
        </div>
      </section>
    </el-card>
    <Teleport v-if="rangeGuideHost && rangeGuidePanel" :to="rangeGuideHost">
      <div class="range-guide" data-runtime-i18n-ignore="true" @mousedown.stop>
        <template v-if="rangeGuidePanel === 'explain'">
          <header class="range-guide__head">
            <strong>{{ t('统计区间怎么算') }}</strong>
            <span>{{ t('一个日期框，三种状态用两套时间。开始日只用来切卖掉了哪些；仓库看结束那天晚上还剩什么。') }}</span>
          </header>
          <ul class="range-guide__list">
            <li>
              <em class="is-range">{{ t('看整段') }}</em>
              <div>
                <b>{{ t('已售出') }}</b>
                <p>{{ t('开始日到结束日，已经完成的销售出库件数。起止两天都算。已售出利润、已售出金额、已售出成本、已售出数量排名都跟它走。') }}</p>
              </div>
            </li>
            <li>
              <em class="is-end">{{ t('看结束日') }}</em>
              <div>
                <b>{{ t('已入库') }}</b>
                <p>{{ t('结束那天日终，这个直播间库里还剩多少（数量大于 0）。和库存统计选同一天的快照一样。卖掉的已经减掉，只算还在架上的。8 月前就进、9 月 30 日还没卖掉的，也算进去。') }}</p>
              </div>
            </li>
            <li>
              <em class="is-end">{{ t('看结束日') }}</em>
              <div>
                <b>{{ t('未入库') }}</b>
                <p>{{ t('结束那天，已经挂到这个直播间、当时已经存在、但系统里还从来没有过库存记录的货。结束日之后才新增的商品不算。结束日之前进过库的，哪怕后来卖光了，也不再算未入库。') }}</p>
              </div>
            </li>
          </ul>
          <div class="range-guide__ex">
            <span>{{ t('例如选 8 月 1 日～9 月 30 日 · 算进去') }}</span>
            <div class="range-guide__cases">
              <div><b>{{ t('8～9 月卖掉的') }}</b><i>{{ t('算已售出') }}</i></div>
              <div><b>{{ t('9 月 30 日还在库里的') }}</b><i>{{ t('算已入库') }}</i></div>
              <div><b>{{ t('9 月 30 日前从没进过库的') }}</b><i>{{ t('算未入库') }}</i></div>
              <div><b>{{ t('9 月进了又卖掉的') }}</b><i>{{ t('只算已售出') }}</i></div>
              <div><b>{{ t('9 月已有、10 月才入库的') }}</b><i>{{ t('这段仍算未入库') }}</i></div>
            </div>
          </div>
          <div class="range-guide__ex is-skip">
            <span>{{ t('按时间滤掉，不算进这段') }}</span>
            <div class="range-guide__cases">
              <div><b>{{ t('7 月或 10 月才卖掉的') }}</b><i>{{ t('不算这段已售出') }}</i></div>
              <div><b>{{ t('9 月 30 日之后才入库，哪怕今天已经在库') }}</b><i>{{ t('不算已入库') }}</i></div>
              <div><b>{{ t('9 月 30 日前已经进过库，哪怕后来卖光') }}</b><i>{{ t('不算未入库') }}</i></div>
              <div><b>{{ t('10 月才进、10 月又卖掉的') }}</b><i>{{ t('不算这段已售出') }}</i></div>
              <div><b>{{ t('9 月 30 日之后才新增、今天还没入库的') }}</b><i>{{ t('不算未入库') }}</i></div>
            </div>
          </div>
          <ul class="range-guide__notes">
            <li>{{ t('三个数字不能加总：一个是这段卖掉多少，一个是那天还剩多少。') }}</li>
            <li>{{ t('不选日期时：已售出看全部历史，未入库和已入库看今天。') }}</li>
            <li>{{ t('开始日不参与未入库、已入库，只决定已售出从哪天开始数。') }}</li>
          </ul>
        </template>
        <template v-else>
          <header class="range-guide__head">
            <strong>{{ t('选了统计区间之后怎么筛') }}</strong>
            <span>{{ t('时间一律按美西日历。结束日之后发生的事，这段统计当没发生。') }}</span>
          </header>
          <div class="range-guide__logic">
            <span>{{ t('已售出') }}</span>
            <p>{{ t('只查这个直播间、类型是销售出库、状态已完成的出库单。完成时间落在开始日 0 点到结束日次日 0 点之前，起止两天都算。已售出利润、金额、成本、排名都跟这批单子走。区间外卖掉的一律不算。') }}</p>
          </div>
          <div class="range-guide__logic">
            <span>{{ t('已入库') }}</span>
            <p>{{ t('不是这段进了多少件。打开库存统计，库存日期选成区间结束日，只看这个直播间数量大于 0 的合计。和那张日终快照同一套流水。结束日之后才入库的，哪怕今天已经在库，这段也不算已入库。') }}</p>
          </div>
          <div class="range-guide__logic">
            <span>{{ t('未入库') }}</span>
            <p>{{ t('不是快照里没有货就叫未入库。要同时满足：结束日之前商品和 SKU 已经建档；已经挂到这个直播间；到结束日为止任意仓库都没有库存记录、也没有入库流水。数量用商品管理里的预计数量。结束日之后才新增的商品，即使今天还没入库，也不进这段。结束日之前已有、当时没入库、后来才入库的，这段仍算未入库（后来的入库当没发生）。结束日之前进过库的，哪怕后来卖光，也不再算未入库。') }}</p>
          </div>
        </template>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Box, Coin, DataAnalysis, Filter, FullScreen, Money, ScaleToOriginal, ShoppingBag, Ticket, Van, Wallet } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { listItemBrand } from '@/api/wms/itemBrand'
import { warehouseOptions } from '@/api/wms/warehouse'
import { warehouseProductBrandSplit, warehouseProductCategorySplit, warehouseProductDetails, warehouseProductFilterCounts, warehouseProductPriceBands, warehouseProductPriceBandsByRoom, warehouseProductRoomSnapshots } from '@/api/wms/warehouseProducts'
import { useWmsStore } from '@/store/modules/wms'
import useSettingsStore from '@/store/modules/settings'
import { translateExact } from '@/locales/runtime-map'

const ROOM_NAMES = ['Ebay1', 'Ebay2', 'Ebay3', 'Ebay4', 'TK1', 'TK2', 'TK3', 'WN']
const TONES = {
  unstocked: ['#3ED6E6', '#1298B0'],
  stocked: ['#5C9BFF', '#2F6FE0'],
  sold: ['#E989C8', '#F6B4D8']
}
function paint(key, horizontal = false) {
  const [from, to] = TONES[key]
  return new echarts.graphic.LinearGradient(0, 0, horizontal ? 1 : 0, horizontal ? 0 : 1, [
    { offset: 0, color: from },
    { offset: 1, color: to }
  ])
}
const EN = {
  直播间数据分析: 'Live Room Analysis',
  '按库存统计中的 8 个直播间汇总。默认看全部，可以只选一间，也可以同时选几间。': 'Summarizes the eight live rooms from Inventory Statistics. All rooms are shown until you pick one or several.',
  '每 5 分钟自动更新': 'Auto-updates every 5 minutes',
  同步数据: 'Sync data',
  上次同步: 'Last synced',
  '（美西时间）': '(Pacific time)',
  '每 5 分钟自动拉取一次最新数据，时间为美西时间': 'Pulls the latest data automatically every 5 minutes. Times are Pacific time.',
  上次: 'last',
  已拉取最新数据: 'Latest data loaded',
  刷新: 'Refresh',
  重置: 'Reset',
  '可以只选一间，也可以同时选几间。留空就是 8 间一起看。': 'Pick one room or several. Leave it empty to include all eight.',
  直播间: 'Live room',
  全部直播间: 'All live rooms',
  品牌: 'Brand',
  全部品牌: 'All brands',
  分类: 'Category',
  商品: 'Item',
  采购人: 'Purchaser',
  创建时间: 'Created at',
  全部分类: 'All categories',
  输入分类名: 'Type a category',
  输入品牌名: 'Type a brand',
  '选中某一间后，整页只统计这一间。留空就是 8 间一起看。': 'Choose one room to limit the whole page to it. Leave it empty to include all eight rooms.',
  '按商品分类筛选。选中上一级分类时，它下面的子分类也一起算。可以只选分类。': 'Filters by product category. A parent category also includes its subcategories. Category can be used on its own.',
  '按品牌名字筛选，同一个名字只出现一次。选了分类之后，和商品管理里这个分类能选的品牌一致。有的分类是开放品牌，品牌并没有单独建在这个分类下面。': 'Filters by brand name, with each name shown once. After a category is chosen, the list matches Item Management. Some categories share a brand pool, so those brands are not stored under the category.',
  没有找到这些直播间: 'These live rooms were not found',
  未入库: 'Not inbound',
  已入库: 'In stock',
  已售出: 'Sold',
  售罄率: 'Sell-through',
  查看怎么统计: 'How this is counted',
  收起说明: 'Hide explanation',
  正在查看: 'Viewing',
  库存操作: 'Inventory Operations',
  统计口径: 'Scope',
  怎么计数: 'How it is counted',
  数据来源: 'Where it links',
  特别说明: 'Please note',
  '已归属本直播间、但系统中尚无库存记录的待入库商品数量': 'Items mapped to this room with no inventory record anywhere yet',
  '本直播间当前在库、库存数量大于零的商品数量合计': 'Total quantity currently in stock in this room, counting only items above zero',
  '由本直播间出库、且销售出库单已完成的商品数量合计': 'Total quantity shipped from this room on finished sales outbound orders',
  '已售出数量 ÷（已入库数量 + 已售出数量）': 'Sold quantity ÷ (in-stock quantity + sold quantity)',
  '统计对象：已通过采购人仓库映射归属到本直播间、且在系统任意仓库均无库存记录的商品。计量单位：件。数量取': 'Included: items mapped to this room through the purchaser warehouse mapping that have no inventory record in any warehouse. Unit: piece. Quantity comes from the expected quantity in ',
  '中登记的预计数量，不按收发货差额推算。': '. It is not derived from shipped minus received.',
  '采购人及预计数量取自': 'Purchaser and expected quantity come from ',
  '；仓库归属取自': '. Room assignment comes from ',
  '中的': ' inside ',
  '。未完成归属映射的商品不计入任何直播间。': '. Items without a mapping are not counted in any live room.',
  '「无库存记录」按系统全部仓库判定，不限于本页汇总的 8 个直播间。其他仓库只要产生过库存记录，即使当前数量为零，该商品也不再计为未入库。': '"No inventory record" is checked against every warehouse in the system, not only the eight rooms on this page. Any inventory record in another warehouse, even with quantity 0, means the item no longer counts as not inbound.',
  '统计范围为当前直播间内库存数量大于零的商品，计量单位为件，按数量求和，库存数量为零的不计入。仅存放在上级仓库、未分配至直播间的库存不计入本直播间。': 'Included: items in this room with quantity above zero. Unit: piece, summed by quantity. Zero quantity is excluded. Stock kept only in the parent warehouse and not allocated to a room is excluded.',
  '取自': 'Taken from ',
  '中该直播间当前的库存数量。': ', the current stock quantity for this room.',
  '统计对象：出库类型为销售出库、单据状态为已完成、且出库仓库为本直播间的出库单商品，计量单位为件，按明细数量求和。未完成的出库单不计入。': 'Included: outbound orders of type sales outbound with status finished, whose warehouse is this room. Unit: piece, summed from the detail lines. Unfinished orders are excluded.',
  '取自左侧菜单': 'Taken from the left menu ',
  '下的': ', under ',
  '。不取自平台订单，也不取自开播时手工填写的销售额。当前版本未接入毛利数据，右侧排名按已售出数量排序。': '. It is not taken from platform orders or from sales amounts typed in when a session starts. Gross profit is not connected yet, so the ranking uses sold quantity.',
  '计算方式：已售出数量 ÷（已入库数量 + 已售出数量）。分母为零时显示 --。三项指标的统计口径相互独立、存在交叉，不可相加作为商品总量。': 'Calculated as sold quantity ÷ (in-stock quantity + sold quantity). It shows -- when the denominator is 0. The three measures are independent and overlap, so they must not be added into a total.',
  '基于本页已入库与已售出两项计算得出，不引用其他页面数据。该指标为数量比例，不代表金额，也不代表收货完成率。': 'Calculated from the in-stock and sold figures on this page; no other page is read. It is a quantity ratio, not an amount, and not a receiving completion rate.',
  加载失败: 'Failed to load',
  库存状态占比: 'Status mix',
  直播间对比: 'Live room comparison',
  已售出数量排名: 'Sold quantity ranking',
  已售出利润: 'Sold profit',
  '已售出商品按 售价 − 成本价 计算出的利润合计': 'Profit on sold items, selling price minus cost price',
  '统计对象：与「已售出」口径一致的销售出库商品明细。单件利润 = 售价 − 成本价，再乘以出库数量后求和。售价或成本价缺失的商品不计入利润。': 'Included: the same sales outbound lines as the sold figure. Profit per piece = selling price − cost price, multiplied by quantity and summed. Items missing either price are excluded.',
  '成本价与售价取自': 'Cost and selling prices come from ',
  '中对应商品的成本价与销售价；销售出库数量取自左侧菜单': '; sold quantities come from the left menu ',
  '。该数字随当前库存价格变动，不是出库当时锁定的成交价。': '. The figure follows current inventory prices, not the price locked when the order shipped.',
  '当前账号没有查看价格的权限时，此卡不显示金额。利润按当前商品资料中的售价与成本价计算，商品改价后重新进入本页即会变化。': 'If this account cannot view prices, no amount is shown. Profit uses the current selling and cost prices in the item record, so it changes after prices are updated.',
  各直播间占每种状态的比例: 'Each room share of every status',
  '已售出利润 · 各直播间占比': 'Sold profit · share by room',
  '已售出 · 各直播间占比': 'Sold · share by room',
  '售罄率 · 各直播间占比': 'Sell-through · share by room',
  '在库成本 · 各直播间占比': 'Inventory cost · share by room',
  '（已选品牌如下）': ' (selected brands below)',
  '内，由本直播间出库且销售出库单已完成的商品数量合计': '— total quantity shipped from this room on finished sales outbound orders',
  '内，已售出商品按 售价 − 成本价 计算出的利润合计': '— profit on sold items, selling price minus cost price',
  已选择统计区间: 'Date range applied:',
  统计区间: 'Date range',
  '，只统计该区间内完成的出库，按出库单完成时间判断，起止日期都包含当天。': '. Only outbound completed inside this range counts, judged by the outbound completion time, with both dates included.',
  '，只统计该区间内完成的出库所产生的利润。': '. Only profit from outbound completed inside this range counts.',
  '内：售罄率 = 区间已售出 ÷（区间已售出 + 当前已入库）。区间只作用于已售出，已入库仍是现在的库存，所以这个比例是区间口径，和整页其他数字不能直接比。': '— sell-through = sold in range ÷ (sold in range + current in stock). The range filters sold only and in-stock is still the stock right now, so this is a range figure and must not be compared directly with the rest of the page.',
  '全部状态 · 商品明细': 'All statuses · item details',
  '全部直播间 · 全部分类 · 全部品牌 · 全部时间': 'All live rooms · all categories · all brands · all time',
  'SKU 定位': 'Find SKU',
  商品名称: 'Item name',
  '输入商品名称后回车': 'Enter item name and press Enter',
  '按商品名称模糊匹配。输入关键词后按回车，明细表只显示名称里包含这个词的商品；点右侧清除按钮恢复全部。': 'Fuzzy match on item name. Type a keyword and press Enter to show only items whose name contains it. Clear the field to show everything again.',
  无图: 'No image',
  利润: 'Profit',
  '按已入库的件数排。件数相同时，卖得多的在前。': 'Sorts by pieces in stock. When tied, more sold comes first.',
  '按已售出的件数排。': 'Sorts by pieces sold.',
  '按未入库的预计件数排。': 'Sorts by expected unstocked pieces.',
  '按单件成本价排，跟件数无关。没填成本价的排在最后。': 'Sorts by unit cost price, not by quantity. Items without a cost price go last.',
  '按单件销售价排，跟件数无关。没填销售价的排在最后。': 'Sorts by unit selling price, not by quantity. Items without a selling price go last.',
  '按单件利润排（销售价 − 成本价）。价格没填全的排在最后。': 'Sorts by unit profit (selling price − cost price). Items missing either price go last.',
  '按直播间名字排，同一间的货会排在一起。': 'Sorts by live room name, grouping each room together.',
  '按品牌名字排。选多个品牌时，用它能把同品牌聚在一起。': 'Sorts by brand name. Useful for grouping when several brands are selected.',
  '按分类名字排，同一分类的货会排在一起。': 'Sorts by category name, grouping each category together.',
  '按商品名称排。': 'Sorts by item name.',
  '按 SKU 编号排，字母数字顺序。': 'Sorts by SKU code in alphanumeric order.',
  '升序还是降序，由右边的选择决定。': 'Ascending or descending is set by the selector on the right.',
  各直播间价格区间分布: 'Price range by live room',
  '各直播间 · 价格区间分布': 'Price range distribution by live room',
  '口径和上面合计图完全一致，只是把每间单独画一张。上面的直播间、分类、品牌、统计区间都会同时作用到这些子图。': 'Same calculation as the totals chart above, drawn separately for each room. The live room, category, brand, and date range filters all apply to these charts too.',
  '输入 SKU 后回车': 'Enter SKU and press Enter',
  '输入或粘贴 SKU 编号后按回车。下面的商品明细会滚到这一行并标黄。只影响明细列表，不改变上面的统计。': 'Type or paste a SKU and press Enter. The item list below scrolls to that row and highlights it. Only the list changes; the totals above stay the same.',
  '未入库只统计已映射到直播间的商品，已入库是当前在库数量，已售出按出库完成时间统计。三个数量口径独立，不能相加当作总数。': 'Not inbound counts only items mapped to live rooms. In stock is the current quantity on hand. Sold uses the outbound completion time. The three measures are independent and must not be added into a total.',
  '商品 / SKU': 'Item / SKU',
  共: 'Total ',
  条: 'rows',
  '只筛已售出，按出库完成时间算，含起止当天': 'filters sold only, by outbound completion time, both dates included',
  '只作用于「已售出」和由它算出来的数字，按销售出库的完成时间判断，起止两天都算在内。未入库、已入库仍是此刻的库存，不随区间变化。': 'Applies only to sold and the numbers derived from it. It uses the sales outbound completion time, with both start and end dates included. Not-inbound and in-stock stay as the stock at this moment.',
  '按此刻库存算，区间只筛已售出': 'uses stock right now; the range only filters sold',
  '这张图看的是现在这一刻还压在库里的成本，所以不按区间筛选。区间只作用于已售出和由已售出算出来的数字。': 'This chart shows the cost still tied up in stock right now, so the range does not filter it. The range only applies to sold and the numbers derived from it.',
  不受统计区间影响: 'Not affected by the range',
  开始日期: 'Start date',
  结束日期: 'End date',
  本月: 'This month',
  上月: 'Last month',
  '近 30 天': 'Last 30 days',
  今年: 'This year',
  近: 'Last ',
  '（按出库完成时间，含起止当天）': ' (by outbound completion time, both dates included)',
  '只看这段时间内卖掉的货。选了区间之后，已售出、已售出利润按区间统计，售罄率改成区间口径。未入库和已入库仍然是现在的库存。': 'Counts only goods sold within this range. Sold quantity, sold profit, and the sell-through ranking use the range. Not-inbound and in-stock stay as they are today.',
  '本月': 'This month',
  只显示有数据: 'With data only',
  '打开后，未入库、已入库、已售出都是 0 的品牌不显示在下拉里。': 'When on, brands with zero not inbound, in stock, and sold are hidden.',
  '打开后，未入库、已入库、已售出都是 0 的分类不显示在下拉里。': 'When on, categories with zero not inbound, in stock, and sold are hidden.',
  '当前范围件数：在库': 'Pieces in the current scope — stocked ',
  '，已售': ', sold ',
  '，待入库': ', not inbound ',
  '未选分类，按品牌名字统计': 'No category selected; grouped by brand name',
  在库: 'Stocked',
  已售: 'Sold',
  待入库: 'Not inbound',
  该分类全部品牌: 'All brands in this category',
  明细: ' detail',
  仅品牌: 'Brand only',
  仅按品牌: 'Brand only',
  未选分类: 'no category selected',
  '按这一项从多到少，相同再看整根柱子总高度': 'Sorted by this item; ties use the total bar height',
  默认顺序: 'Default order',
  按未入库: 'By not inbound',
  按已入库: 'By in stock',
  按已售出: 'By sold',
  '按直播间原来的先后顺序排：Ebay1 到 Ebay4，再 TK1 到 TK3，最后 WN。': 'Rooms keep their original order: Ebay1 to Ebay4, then TK1 to TK3, then WN.',
  '按未入库从多到少排，最多的几间排在最左边。': 'Sorted by not-inbound quantity, highest on the left.',
  '按已入库从多到少排，最多的几间排在最左边。': 'Sorted by in-stock quantity, highest on the left.',
  '按已售出从多到少排，最多的几间排在最左边。': 'Sorted by sold quantity, highest on the left.',
  横向: 'Horizontal',
  竖向: 'Vertical',
  售罄率排名: 'Sell-through ranking',
  实际利润: 'Actual profit',
  在库成本: 'In-stock cost',
  '只算已经卖掉的货。一件的利润 = 售价 − 成本价，再按件数相加。售价或成本价没填的不计。': 'Counts sold goods only. Profit for one piece is selling price minus cost, then multiplied by quantity. Pieces missing either price are left out.',
  '已售出是已经拿到的利润。已入库是这些货如果按现在的售价全部卖掉，还能再拿到的利润。': 'Sold is the profit already made. In stock is the profit if those pieces all sold at the current selling price.',
  '在上面的基础上，再把未入库也按同样的售价算进去。这是货到了并且卖掉之后的利润。': 'Also includes goods not inbound yet, using the same selling price. This is the profit if those pieces arrive and then sell.',
  '已售出 + 已入库': 'Sold + in stock',
  '未入库 + 已入库 + 已售出': 'Not inbound + in stock + sold',
  合计: 'Total',
  显示方式: 'View',
  算哪些: 'Include',
  怎么看: 'Show',
  排序: 'Sort',
  升序: 'Ascending',
  降序: 'Descending',
  恢复默认: 'Reset',
  默认排序: 'Default sort',
  '先按已入库从多到少排；已入库数量相同时，按已售出从多到少排；再相同按 SKU 排。': 'In stock high to low first; when tied, sold high to low; then by SKU.',
  成本价: 'Cost price',
  销售价: 'Selling price',
  已售出占比: 'Sold share',
  已入库占比: 'In-stock share',
  未入库占比: 'Not-inbound share',
  计算规则: 'Rules',
  收起计算规则: 'Hide rules',
  '（排序依据）': ' (sort key)',
  '画满 100% 对比比例，按': 'Bars fill 100% and are sorted by ',
  '从高到低排。': ', high to low.',
  '只选已售出时每间都是 100%，看不出差别。先选后面两种再按比例看。': 'With only sold selected, every bar would be 100%, so nothing can be compared. Include in-stock first.',
  按金额: 'By amount',
  按比例: 'By share',
  '默认按这次选中的几块加起来的总金额排序，钱最多的一间排在最前。看哪一间实际和潜在的利润最高。': 'Sorted by the combined total of the pieces you chose. The room with the highest total profit comes first. Use this to see which room has the most realized and potential profit.',
  '每间都画满 100%，只比较已售出、已入库、未入库各占多少。排序不再看总金额，改成按已售出利润占这间的比例，从高到低。': 'Every bar fills 100% and only the share of each part is compared. Sorting no longer uses the total amount; it uses the sold-profit share of each room, from high to low.',
  没有价格权限: 'Price is hidden for this account',
  '每件利润 = 售价 − 成本价': 'Profit per piece = selling price − cost price',
  '已售出：实际已经拿到的利润': 'Sold: profit already realized',
  '已入库：按现在的售价，假设这些货全部卖掉后还能拿到的利润': 'In stock: profit if those pieces all sold at the current selling price',
  '未入库：按现在的售价，假设货到了并且卖掉后还能拿到的利润': 'Not inbound: profit if those pieces arrive and then sell at the current selling price',
  '售价或成本价没填的货不计入利润': 'Pieces missing either price are left out of profit',
  '未入库、已入库、已售出，各占三种状态合计的比例。三件货可能重叠：比如一件已经卖掉的货，也可能同时被算进「已入库」，所以三个比例加起来一定等于 100%，但三张卡片的数字不能互相加总。下方的小饼图按同样的算法拆到每一间。': 'Not inbound, in stock, and sold as shares of the combined total. The three groups can overlap: a piece that was sold may also count as in stock, so the percentages add up to 100% even though the card numbers must not be added together. The small pies below apply the same calculation room by room.',
  '每一间一条柱子，未入库、已入库、已售出分别堆叠。三种口径互相独立，柱子的高度只是这三种口径摆在一起对比，不代表这间一共有多少件货。': 'One bar per room, with not inbound, in stock, and sold stacked separately. The three measures are independent, so the bar height is only a side-by-side comparison and is not the total piece count for that room.',
  '每一间一条柱子，未入库、已入库、已售出分别堆叠。三种口径互相独立，柱子的高度只是这三种口径摆在一起对比，不代表这间一共有多少件货。可用右上角切换成按金额。': 'One bar per room, with not inbound, in stock, and sold stacked separately. The three measures are independent, so the bar height is only a side-by-side comparison and is not the total piece count. Use the top-right switch to view amounts.',
  '每一间一条柱子，未入库金额、已入库金额、已售出金额分别堆叠。未入库和已入库用成本，已售出用售价。柱子高度只是三种金额摆在一起对比，不代表这间一共有多少钱。': 'One bar per room, stacking not-inbound cost, in-stock cost, and sold amount. Not inbound and in stock use cost; sold uses selling price. Bar height is only a comparison, not a combined total.',
  '未入库、已入库、已售出，各占三种状态合计的比例。三件货可能重叠：比如一件已经卖掉的货，也可能同时被算进「已入库」，所以三个比例加起来一定等于 100%，但三张卡片的数字不能互相加总。下方的小饼图按同样的算法拆到每一间。可用右上角切换成按金额。': 'Not inbound, in stock, and sold as shares of the combined total. The three groups can overlap, so the percentages add up to 100% even though the cards must not be added together. The small pies below use the same method. Use the top-right switch to view amounts.',
  '未入库、已入库、已售出按金额占三种状态合计的比例。未入库和已入库用成本价，已售出用售价。三种口径可能重叠，比例加起来是 100%，但和上面 8 张卡片不能互相加总。右边分类图和下方子仓库图都跟这个数量/金额开关走。': 'Not inbound, in stock, and sold as shares of combined amount. Not inbound and in stock use cost; sold uses selling price. The three groups can overlap. The category pie and room pies follow this quantity/amount switch.',
  '按已售出件数从多到少排序。已售出指已完成销售的出库，和上面「已售出数量排名」的口径一致。': 'Ranked by sold quantity from high to low. Sold means completed sales outbound, the same measure as the Sold quantity ranking above.',
  '售罄率 = 已售出 ÷（已入库 + 已售出）。按这个比例从高到低排序。已入库或已售出都为 0 的直播间，比例按 0 排在最后。': 'Sell-through = sold ÷ (in stock + sold), ranked from high to low. Rooms with both in stock and sold at 0 are shown as 0 and placed last.',
  '售罄率 = 已售出 ÷（已入库 + 已售出）。按这个比例从高到低排序。已入库或已售出都为 0 的直播间，比例按 0 排在最后。右侧饼图把这些售罄率相加作为分母，看每一间占的比重。': 'Sell-through = sold ÷ (in stock + sold), ranked from high to low. Rooms with both at 0 are placed last. The pie on the right sums these rates as the denominator to show each room\u2019s share.',
  '成本 = 成本价 × 件数，只统计「已入库」这一项。成本价没填的货不计入。它表示这间里还压着多少钱的货，不是利润。': 'Cost = cost price × quantity, counting only the in-stock pieces. Pieces without a cost price are left out. It shows how much money is still tied up in the room, not profit.',
  各品牌占比: 'Share by brand',
  这些品牌实际算进了哪些分类: 'Categories included for these brands',
  '你没有选分类，所以按品牌名字合并。同一个名字如果在多个分类里都建过，这些分类都会算进上面这张图。': 'No category is selected, so brands are grouped by name. If one name exists in several categories, all of those categories are included in the chart above.',
  未挂分类: 'No category',
  点击放大: 'Enlarge',
  点击收回: 'Shrink',
  暂无数量: 'No quantity',
  其他: 'Other',
  包含: 'Includes',
  '还有 {0} 个品牌': '{0} more brands',
  '按商品分类筛选，可以多选。选中上一级分类时，它下面的子分类也一起算。只选一个分类时，放大库存状态占比会看品牌；选了多个分类时，看这些分类各自的占比。': 'Filter by category. Multiple categories are allowed. Selecting a parent also includes its children. Enlarge Inventory mix to see brands when one category is selected, or the selected categories when several are selected.',
  未入库金额: 'Not-inbound cost',
  已入库金额: 'In-stock cost',
  已售出金额: 'Sold amount',
  已售出成本: 'Sold cost',
  '已归属本直播间、但系统中尚无库存记录的待入库商品，按成本价合计': 'Cost of goods mapped to this room with no inventory record yet',
  '本直播间当前在库商品按成本价合计': 'Cost of current in-stock goods in this room',
  '已完成销售出库的商品按售价合计': 'Selling-price total of completed sales outbound',
  '已完成销售出库的商品按成本价合计': 'Cost total of completed sales outbound',
  价格区间分布: 'Price bands',
  '$1,000 以下': 'Under $1,000',
  '$1,000 – $2,000': '$1,000 – $2,000',
  '$2,000 – $5,000': '$2,000 – $5,000',
  '$5,000 及以上': '$5,000 and up',
  未标价: 'No price',
  '按售价（没有售价时用成本价）把货分到四个价位。柱子是未入库、已入库、已售出件数，三种口径互相独立，不能加总。': 'Goods are grouped by selling price, or cost if selling price is missing, into four bands. Bars are not-inbound, in-stock, and sold quantities; the three measures are independent and must not be added together.',
  各分类占比: 'Share by category',
  所选分类占比: 'Selected categories',
  品牌占比: 'Brand share',
  分类占比: 'Category share',
  不限分类: 'All categories',
  '单分类 · 看品牌': 'One category · brands',
  多分类: 'Several categories',
  请选择一个分类: 'Select one category',
  请选择一个或多个分类: 'Select one or more categories',
  '当前不限分类，下方按全部分类汇总': 'No category limit. Charts use all categories.',
  '先选怎么看分类：不限分类、只选一个分类看品牌，或一次选多个分类。选中上一级时，它下面的子分类也一起算。': 'First choose how to use categories: all categories, one category for brand mix, or several categories. Selecting a parent includes its children.',
  '只放大这一间。上面的总环形图先收起来，筛选仍以顶部为准。点收回或再点同一间即可回去。': 'This room is enlarged. The summary donuts above are hidden. Filters still come from the top bar. Collapse to go back.',
  '点卡片右上角放大这一间': 'Use the top-right of a card to enlarge that room',
  放大这一间: 'Enlarge this room',
  收回总览: 'Back to overview',
  '每张卡片右上角都可以单独放大。放大后上方只看这一间，收回后回到总体分析。': 'Use Enlarge this room on a card. The chart above then shows only that room; collapse to return to the overall mix.',
  按数量: 'By quantity',
  按金额: 'By amount',
  各直播间: 'Rooms',
  状态数量: 'Status qty',
  状态金额: 'Status amount',
  品牌金额: 'Brand amount',
  各品牌金额占比: 'Brand amount share',
  各分类金额占比: 'Category amount share',
  所选分类金额占比: 'Selected category amount',
  暂无金额: 'No amount',
  '已售出按这段出库完成时间；未入库、已入库按结束当天的库存快照，和库存统计选同一天一样。': 'Sold uses outbound completion in this range. Not inbound and in stock use the end-date snapshot, the same as Inventory Statistics.',
  计算说明: 'How it is counted',
  计算逻辑: 'How it is filtered',
  选了统计区间之后怎么筛: 'How the selected range is filtered',
  统计区间怎么算: 'How the date range works',
  '一个日期框，三种状态用两套时间。开始日只用来切卖掉了哪些；仓库看结束那天晚上还剩什么。': 'One date range, two clocks. The start date only cuts what was sold. Stock is what remained at the end of the last day.',
  看整段: 'Whole range',
  看结束日: 'End date',
  '开始日到结束日，已经完成的销售出库件数。起止两天都算。已售出利润、已售出金额、已售出成本、已售出数量排名都跟它走。': 'Finished sales outbound from the start date through the end date, both days included. Sold profit, sold amount, sold cost, and sold quantity ranking follow this.',
  '结束那天日终，这个直播间库里还剩多少（数量大于 0）。和库存统计选同一天的快照一样。卖掉的已经减掉，只算还在架上的。8 月前就进、9 月 30 日还没卖掉的，也算进去。': 'How many pieces were still in this room at end of day, quantity above zero. Same snapshot as Inventory Statistics for that date. Sold pieces are already gone. Stock that arrived before August and was still there on Sep 30 still counts.',
  '结束那天，已经挂到这个直播间、当时已经存在、但系统里还从来没有过库存记录的货。结束日之后才新增的商品不算。结束日之前进过库的，哪怕后来卖光了，也不再算未入库。': 'Items that already existed, were mapped to this room, and still had no inventory record anywhere as of the end date. Products created after the end date do not count. If they entered stock before that day, even if later sold out, they are not unstocked.',
  '9 月 30 日之后才新增、今天还没入库的': 'Created after Sep 30 and still unstocked today',
  '例如选 8 月 1 日～9 月 30 日 · 算进去': 'Example: Aug 1 – Sep 30 · counted',
  '按时间滤掉，不算进这段': 'Dropped by the date range, not counted here',
  '7 月或 10 月才卖掉的': 'Sold in July or October',
  '不算这段已售出': '→ not sold in this range',
  '9 月 30 日之后才入库，哪怕今天已经在库': 'Received after Sep 30, even if already in stock today',
  '不算已入库': '→ not in stock for this range',
  '9 月 30 日前已经进过库，哪怕后来卖光': 'Already received before Sep 30, even if later sold out',
  '不算未入库': '→ not inbound for this range',
  '10 月才进、10 月又卖掉的': 'Received in October and sold in October',
  '8～9 月卖掉的': 'Sold in Aug–Sep',
  算已售出: '→ Sold',
  '9 月 30 日还在库里的': 'Still in stock on Sep 30',
  算已入库: '→ In stock',
  '9 月 30 日前从没进过库的': 'Never received by Sep 30',
  算未入库: '→ Not inbound',
  '9 月进了又卖掉的': 'Received in Sep then sold',
  只算已售出: '→ Sold only',
  '三个数字不能加总：一个是这段卖掉多少，一个是那天还剩多少。': 'Do not add the three numbers. One is pieces sold in the range; one is pieces still on hand that day.',
  '不选日期时：已售出看全部历史，未入库和已入库看今天。': 'With no dates: sold uses all history; not inbound and in stock use today.',
  '开始日不参与未入库、已入库，只决定已售出从哪天开始数。': 'The start date does not change not inbound or in stock. It only sets when sold starts counting.',
  实际怎么算: 'How it is calculated',
  '时间一律按美西日历。结束日之后发生的事，这段统计当没发生。': 'All times use the Pacific calendar. Anything after the end date is treated as if it has not happened yet for this range.',
  '只查这个直播间、类型是销售出库、状态已完成的出库单。完成时间落在开始日 0 点到结束日次日 0 点之前，起止两天都算。已售出利润、金额、成本、排名都跟这批单子走。区间外卖掉的一律不算。': 'Only finished sales outbound from this live room. Completion time must fall from start-date 00:00 through the next midnight after the end date; both days count. Sold profit, amount, cost, and ranking follow these orders. Sales outside the range do not count.',
  '不是这段进了多少件。打开库存统计，库存日期选成区间结束日，只看这个直播间数量大于 0 的合计。和那张日终快照同一套流水。结束日之后才入库的，哪怕今天已经在库，这段也不算已入库。': 'This is not inbound quantity during the range. Open Inventory Statistics, set the snapshot date to the range end, and take pieces still in this room with quantity above zero. Same end-of-day reconstruction. Receipts after the end date do not count as in stock here, even if they are in stock today.',
  '不是快照里没有货就叫未入库。要同时满足：结束日之前商品和 SKU 已经建档；已经挂到这个直播间；到结束日为止任意仓库都没有库存记录、也没有入库流水。数量用商品管理里的预计数量。结束日之后才新增的商品，即使今天还没入库，也不进这段。结束日之前已有、当时没入库、后来才入库的，这段仍算未入库（后来的入库当没发生）。结束日之前进过库的，哪怕后来卖光，也不再算未入库。': 'Missing from the snapshot does not mean unstocked. All of these must be true: the item and SKU already existed before the end date; it was mapped to this room; by the end date it had no inventory record and no inbound history in any warehouse. Quantity uses the expected quantity from Item Management. Products created after the end date do not enter this range, even if they are still unstocked today. Items that already existed, were unstocked at the end date, and were received later still count as unstocked here (later inbound is ignored). If they entered stock before the end date, even if later sold out, they are not unstocked.',
  '9 月已有、10 月才入库的': 'Already existed in Sep, received in October',
  这段仍算未入库: '→ still not inbound for this range',
  '已售出看整段，库存看结束日': 'sold uses the range; stock uses the end date',
  '已售出按这段出库完成时间。未入库、已入库按结束当天：已入库用库存统计同一天的快照，未入库看那天之前有没有进过库。': 'Sold uses outbound completion in the range. Not inbound and in stock use the end date: in stock is the Inventory Statistics snapshot; not inbound is items that already existed and had not entered stock by that day.',
  '已归属本直播间、结束日之前已经存在、且到结束日仍没有任何仓库库存记录的预计数量': 'Expected quantity mapped to this room, already existing before the end date, and still with no warehouse inventory record as of that day',
  '统计对象：结束日之前已经建档、已通过采购人仓库映射归属到本直播间、且到结束日在系统任意仓库均无库存记录的商品。结束日之后才新增的商品不计入。计量单位：件。数量取': 'Scope: items created before the end date, mapped to this room, and with no inventory record in any warehouse by that day. Products created after the end date are excluded. Unit: pieces. Quantity comes from',
  '选了区间时，时间在结束日当天冻结：结束日之后才新增的商品不算未入库。结束日之前已有、当时还没进过库的，即使后来入库了，在这段里仍算未入库。': 'With a range selected, time is frozen at the end date. Products created after that day are not unstocked. Items that already existed and had not been received by then still count as unstocked here, even if they were received later.',
  统计区间结束日: 'Range end',
  '日终，本直播间库存数量大于零的合计，与库存统计同一天快照一致': 'EOD pieces still in this room, same snapshot as Inventory Statistics',
  '内：售罄率 = 区间已售出 ÷（区间已售出 + 结束日已入库）。已入库按结束当天的库存快照，和库存统计选同一天一样。': ': sell-through = sold in range ÷ (sold in range + in stock at end date). In stock uses the end-date snapshot, same as Inventory Statistics.'
}
const settings = useSettingsStore()
const isEn = computed(() => (settings.language || 'zh-cn') === 'en')
const t = text => isEn.value ? (EN[text] || translateExact(text, 'en')) : text
/** 切换语言后图表里的图例和坐标文字要跟着重绘。 */
watch(isEn, async () => {
  await nextTick()
  render()
  // 品牌饼图的数据里带着品牌名，「其他」这类文案也随语言变化，所以直接重新拉一次
  if (focusId.value === 'mix' && singleCategory.value) await loadBrandSplit()
  else renderSplits()
})
const { proxy } = getCurrentInstance()
const wmsStore = useWmsStore()

const loading = ref(false)
const detailRows = ref([])
const detailTotal = ref(0)
const detailPage = ref(1)
const detailPageSize = ref(20)
const detailLoading = ref(false)
const detailShowsCost = ref(false)
const detailShowsPrice = ref(false)
const detailShowsProfit = ref(false)
/**
 * 商品明细排序：先选字段，再选升序/降序。
 * 没有单独的「默认」项——已入库 + 降序就是默认顺序，在界面上用小字注明。
 * hint 说明「选这一项时是按什么排的」，在选项右侧的小问号上显示。
 */
const detailSortFields = [
  { id: 'stocked', label: '已入库', hint: '按已入库的件数排。件数相同时，卖得多的在前。' },
  { id: 'sold', label: '已售出', hint: '按已售出的件数排。' },
  { id: 'unstocked', label: '未入库', hint: '按未入库的预计件数排。' },
  { id: 'costPrice', label: '成本价', hint: '按单件成本价排，跟件数无关。没填成本价的排在最后。' },
  { id: 'sellingPrice', label: '销售价', hint: '按单件销售价排，跟件数无关。没填销售价的排在最后。' },
  { id: 'profit', label: '利润', hint: '按单件利润排（销售价 − 成本价）。价格没填全的排在最后。' },
  { id: 'roomName', label: '直播间', hint: '按直播间名字排，同一间的货会排在一起。' },
  { id: 'brandName', label: '品牌', hint: '按品牌名字排。选多个品牌时，用它能把同品牌聚在一起。' },
  { id: 'categoryName', label: '分类', hint: '按分类名字排，同一分类的货会排在一起。' },
  { id: 'itemName', label: '商品名称', hint: '按商品名称排。' },
  { id: 'skuCode', label: 'SKU', hint: '按 SKU 编号排，字母数字顺序。' }
]
const detailSortBy = ref('stocked')
const detailSortOrder = ref('desc')
/** 默认排序：已入库 + 降序。已经是默认时「恢复默认」按钮置灰。 */
const isDefaultSort = computed(() => detailSortBy.value === 'stocked' && detailSortOrder.value === 'desc')
function detailSortParams() {
  return { sortBy: detailSortBy.value, sortOrder: detailSortOrder.value }
}
function onDetailSortChange() {
  detailPage.value = 1
  loadDetails()
}
function resetDetailSort() {
  if (isDefaultSort.value) return
  detailSortBy.value = 'stocked'
  detailSortOrder.value = 'desc'
  onDetailSortChange()
}
const detailTableRef = ref(null)
const skuFind = ref('')
const activeSku = ref('')
/** 商品名称筛选：只在按回车或点清除时生效，避免每敲一个字就请求一次。 */
const itemNameFind = ref('')
const activeItemName = ref('')
function applyItemNameFind() {
  activeItemName.value = String(itemNameFind.value || '').trim()
  detailPage.value = 1
  loadDetails()
}
function clearItemNameFind() {
  itemNameFind.value = ''
  if (!activeItemName.value) return
  activeItemName.value = ''
  detailPage.value = 1
  loadDetails()
}
/**
 * 明细表是「直播间 × SKU」一行，同一个 SKU 会在多间直播间各出现一次，
 * 单用 skuId 做主键会重复，Element Plus 会复用错行导致个别行显示旧数据。
 */
function detailRowKey(row) {
  return `${row.warehouseId ?? ''}-${row.skuId ?? ''}`
}
function detailRowClass({ row }) {
  return activeSku.value && String(row.skuCode || '').trim().toLowerCase() === activeSku.value
    ? 'sku-highlight-row'
    : ''
}
async function findSku() {
  const code = String(skuFind.value || '').trim()
  if (!code) {
    activeSku.value = ''
    return
  }
  activeSku.value = code.toLowerCase()
  // 先按 SKU 重新拉一遍明细，保证目标不在当前页也能出现
  detailPage.value = 1
  await loadDetails()
  await nextTick()
  window.setTimeout(() => {
    const host = detailTableRef.value?.$el
    const row = host?.querySelector('.sku-highlight-row')
    row?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, 120)
}
function clearSkuFind() {
  skuFind.value = ''
  activeSku.value = ''
}
const detailScope = computed(() => [
  ...scopeChips.value,
  ...(hasRange.value ? [rangeChip.value] : []),
  ...(activeItemName.value
    ? [{ key: 'itemName', label: t('商品名称'), value: activeItemName.value, full: `${t('商品名称')}：${activeItemName.value}` }]
    : []),
  ...(activeSku.value
    ? [{ key: 'sku', label: t('SKU'), value: activeSku.value, full: `${t('SKU')}：${activeSku.value}` }]
    : [])
])
const detailVisible = ref(false)
const detailPending = ref(false)
/** 明细请求序号：连续切筛选时只认最后一次返回，防止旧请求把新数据盖掉。 */
let detailToken = 0
const detailBlockRef = ref(null)
let detailObserver = null
function observeDetailBlock() {
  if (detailObserver || !detailBlockRef.value) return
  detailObserver = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return
    detailVisible.value = true
    if (detailPending.value) {
      detailPending.value = false
      loadDetails()
    }
  }, { rootMargin: '200px' })
  detailObserver.observe(detailBlockRef.value)
}
async function loadDetails() {
  const targets = shownRooms.value
  if (!targets.length) {
    detailRows.value = []
    detailTotal.value = 0
    return
  }
  const token = ++detailToken
  detailLoading.value = true
  try {
    const result = await warehouseProductDetails({
      warehouseIds: targets.map(room => room.id).join(','),
      itemCategory: categoryQuery(),
      itemBrand: selectedBrandIds.value,
      itemName: activeItemName.value || undefined,
      skuCode: activeSku.value ? skuFind.value.trim() : undefined,
      pageNum: detailPage.value,
      pageSize: detailPageSize.value,
      ...soldRangeParams(),
      ...detailSortParams()
    }).catch(() => ({ rows: [], total: 0 }))
    // 期间又切了筛选，这次结果已经过期，直接丢弃
    if (token !== detailToken) return
    const rows = result.rows || []
    for (const row of rows) {
      if (row.costPrice !== null && row.costPrice !== undefined) detailShowsCost.value = true
      if (row.sellingPrice !== null && row.sellingPrice !== undefined) detailShowsPrice.value = true
      if (row.profit !== null && row.profit !== undefined) detailShowsProfit.value = true
    }
    detailRows.value = rows
    detailTotal.value = Number(result.total) || 0
  } catch (_) {
    if (token !== detailToken) return
    detailRows.value = []
    detailTotal.value = 0
  } finally {
    if (token === detailToken) detailLoading.value = false
  }
}
function onDetailPageChange(page) {
  detailPage.value = page
  loadDetails()
}
function onDetailSizeChange(size) {
  detailPageSize.value = size
  detailPage.value = 1
  loadDetails()
}
const explainKey = ref('')
const focusId = ref('')
const roomIds = ref([])
const soldRange = ref([])
const rangeGuidePanel = ref('')
const rangeGuideHost = ref(null)
const rangePickerPopperOptions = {
  placement: 'bottom-start',
  modifiers: [
    { name: 'flip', enabled: false },
    { name: 'preventOverflow', options: { altAxis: false, tether: false } }
  ]
}
const soldRangeShortcuts = computed(() => {
  const today = new Date()
  const startOfYear = new Date(today.getFullYear(), 0, 1)
  return [
    { text: t('本月'), value: () => [new Date(today.getFullYear(), today.getMonth(), 1), today] },
    { text: t('上月'), value: () => [new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 0)] },
    { text: t('近 30 天'), value: () => [new Date(today.getTime() - 29 * 86400000), today] },
    { text: t('今年'), value: () => [startOfYear, today] },
    { text: t('计算说明'), onClick: () => showRangeGuide('explain') },
    { text: t('计算逻辑'), onClick: () => showRangeGuide('logic') }
  ]
})
function markRangeGuideClass() {
  const popper = document.querySelector('.live-room-range-popper')
  if (!popper) return
  popper.classList.toggle('is-range-guide', Boolean(rangeGuidePanel.value))
  popper.classList.toggle('is-range-explain', rangeGuidePanel.value === 'explain')
  popper.classList.toggle('is-range-logic', rangeGuidePanel.value === 'logic')
}
function bindRangeGuideHost() {
  rangeGuideHost.value = document.querySelector('.live-room-range-popper .el-picker-panel__body') || null
  markRangeGuideClass()
}
function onRangePickerVisible(open) {
  if (!open) {
    rangeGuidePanel.value = ''
    rangeGuideHost.value = null
    return
  }
  nextTick(() => bindRangeGuideHost())
}
function showRangeGuide(panel) {
  rangeGuidePanel.value = rangeGuidePanel.value === panel ? '' : panel
  nextTick(() => bindRangeGuideHost())
}
function onSoldRangeChange() {
  rangeGuidePanel.value = ''
  markRangeGuideClass()
  load()
}
function disableFutureDate(date) {
  if (!date) return false
  const today = pacificNow().slice(0, 10)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}` > today
}
function soldRangeParams() {
  const [start, end] = soldRange.value || []
  return {
    soldStartDate: start || undefined,
    soldEndDate: end || undefined
  }
}
const hasRange = computed(() => Boolean((soldRange.value || []).filter(Boolean).length))
const rangeLabel = computed(() => {
  const [start, end] = soldRange.value || []
  if (!start && !end) return ''
  if (start && end) return `${start} ~ ${end}`
  return start || end
})
const categoryIds = ref([])
const categoryMode = ref('all')
const pickedCategoryIds = computed(() => {
  if (categoryMode.value === 'all') return []
  return (Array.isArray(categoryIds.value) ? categoryIds.value : []).filter(id => id != null && id !== '')
})
const categoryIdSingle = computed({
  get: () => pickedCategoryIds.value[0] ?? null,
  set: value => {
    categoryIds.value = value == null || value === '' ? [] : [value]
  }
})
const singleCategory = computed(() => categoryMode.value === 'single' && pickedCategoryIds.value.length === 1)
const multiCategory = computed(() => categoryMode.value === 'multi' && pickedCategoryIds.value.length > 1)
function onCategoryModeChange() {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  categoryIds.value = []
  categoryBrandRows.value = null
  enlargedRoomId.value = ''
  onCategoryChange()
}
function categoryQuery() {
  return pickedCategoryIds.value.length ? pickedCategoryIds.value : undefined
}
const brandIds = ref([])
const categoryBrandRows = ref(null)
let categoryBrandToken = 0
function groupBrands(rows) {
  const groups = new Map()
  for (const brand of rows || []) {
    const name = String(brand.brandName || '').trim()
    if (!name || brand.id == null) continue
    const key = name.toLowerCase()
    const group = groups.get(key) || { key, name, ids: [], categories: [] }
    group.ids.push(brand.id)
    const categoryName = brand.itemCategory != null ? findCategoryLabel(brand.itemCategory) : ''
    if (categoryName && !group.categories.includes(categoryName)) group.categories.push(categoryName)
    groups.set(key, group)
  }
  return [...groups.values()]
}
const brandOptions = computed(() => groupBrands(pickedCategoryIds.value.length ? categoryBrandRows.value : wmsStore.itemBrandList))
const brandCounts = ref({})
const categoryCounts = ref({})
const hideEmptyCategories = ref(false)
const categoryChildrenMap = computed(() => {
  const map = {}
  const walk = nodes => {
    for (const node of nodes || []) {
      map[String(node.id)] = (node.children || []).map(child => String(child.id))
      walk(node.children)
    }
  }
  walk(wmsStore.itemCategoryTreeList)
  return map
})
const categoryParentMap = computed(() => {
  const map = {}
  const walk = (nodes, parentId) => {
    for (const node of nodes || []) {
      map[String(node.id)] = parentId == null ? null : String(parentId)
      walk(node.children, node.id)
    }
  }
  walk(wmsStore.itemCategoryTreeList, null)
  return map
})
function bucketCategoryId(leafId) {
  const selected = pickedCategoryIds.value.map(id => String(id))
  let current = leafId == null ? '' : String(leafId)
  if (!current) return null
  if (!selected.length) return current
  const seen = new Set()
  while (current && !seen.has(current)) {
    if (selected.includes(current)) return current
    seen.add(current)
    current = categoryParentMap.value[current]
  }
  return null
}
function combinedQty(row) {
  return (Number(row?.unstocked) || 0) + (Number(row?.stocked) || 0) + (Number(row?.sold) || 0)
}
function combinedAmount(row) {
  return (Number(row?.unstockedAmount) || 0) + (Number(row?.stockedAmount) || 0) + (Number(row?.soldAmount) || 0)
}
function rowMeasureValue(row) {
  return mixMeasure.value === 'amount' ? combinedAmount(row) : combinedQty(row)
}
function rollupCategoryRows(rows) {
  const buckets = new Map()
  for (const row of rows || []) {
    const bucket = bucketCategoryId(row.categoryId)
    if (!bucket) continue
    const item = buckets.get(bucket) || { id: bucket, name: findCategoryLabel(bucket) || row.categoryName || bucket, value: 0 }
    item.value += rowMeasureValue(row)
    buckets.set(bucket, item)
  }
  return [...buckets.values()].filter(row => row.value > 0)
}
const mixCategoryRows = computed(() => {
  const roomIds = new Set(shownRooms.value.map(room => String(room.id)))
  return rollupCategoryRows(categorySplitRows.value.filter(row => roomIds.has(String(row.warehouseId))))
})
const showMixCategoryPie = computed(() => focusId.value === 'mix' && !singleCategory.value)
const mixCategoryPieTitle = computed(() => {
  if (mixMeasure.value === 'amount') return multiCategory.value ? t('所选分类金额占比') : t('各分类金额占比')
  return multiCategory.value ? t('所选分类占比') : t('各分类占比')
})
function roomBrandRows(warehouseId) {
  return roomBrandSplit.value
    .filter(row => String(row.warehouseId) === String(warehouseId))
    .map(row => ({ name: row.name, value: rowMeasureValue(row) }))
}
/** 只显示有数据的分类：本身有数、或下级有数就保留。父分类把子分类一起加，不会重复计算。 */
function buildVisibleCategoryTree(counts) {
  const map = categoryChildrenMap.value
  const own = counts || {}
  const totalOf = id => {
    const row = own[String(id)]
    const self = row ? (Number(row.unstocked) || 0) + (Number(row.stocked) || 0) + (Number(row.sold) || 0) : 0
    const kids = (map[String(id)] || []).reduce((sum, child) => sum + totalOf(child), 0)
    return self + kids
  }
  const walk = nodes => (nodes || [])
    .map(node => {
      const children = walk(node.children)
      const keep = totalOf(node.id) > 0 || children.length > 0
      return keep ? { ...node, children } : null
    })
    .filter(Boolean)
  return walk(wmsStore.itemCategoryTreeList)
}
const categoryPickerTree = ref([])
const categoryPickerEpoch = ref(0)
let categoryPickerScope = ''
function categoryPickerScopeOf(targets) {
  const rooms = (targets || []).map(room => room.id).join(',')
  const [start, end] = soldRange.value || []
  return `${rooms}|${start || ''}|${end || ''}`
}
function syncCategoryPickerTree() {
  categoryPickerTree.value = hideEmptyCategories.value
    ? buildVisibleCategoryTree(categoryCounts.value)
    : (wmsStore.itemCategoryTreeList || [])
}
function remountCategoryPicker() {
  categoryPickerEpoch.value += 1
}
watch(() => wmsStore.itemCategoryTreeList, () => {
  if (!hideEmptyCategories.value) syncCategoryPickerTree()
}, { immediate: true })
function toggleHideEmptyCategories() {
  hideEmptyCategories.value = !hideEmptyCategories.value
  syncCategoryPickerTree()
  remountCategoryPicker()
  if (!hideEmptyCategories.value) return
  const allowed = new Set()
  const walk = nodes => {
    for (const node of nodes || []) {
      allowed.add(String(node.id))
      walk(node.children)
    }
  }
  walk(categoryPickerTree.value)
  const next = pickedCategoryIds.value.filter(id => allowed.has(String(id)))
  if (next.length !== pickedCategoryIds.value.length) {
    categoryIds.value = next
    onCategoryChange()
  }
}
const hideEmptyBrands = ref(false)
const visibleBrandOptions = computed(() => {
  if (!hideEmptyBrands.value) return brandOptions.value
  return brandOptions.value.filter(brand => {
    const row = brandCounts.value[brand.key]
    if (!row) return false
    return (Number(row.unstocked) || 0) + (Number(row.stocked) || 0) + (Number(row.sold) || 0) > 0
  })
})
function toggleHideEmptyBrands() {
  hideEmptyBrands.value = !hideEmptyBrands.value
  const keys = new Set(visibleBrandOptions.value.map(brand => brand.key))
  const next = brandIds.value.filter(key => keys.has(key))
  if (next.length !== brandIds.value.length) {
    brandIds.value = next
    load()
  }
}
function brandCountOf(key) {
  const row = brandCounts.value[key]
  if (!row) return ''
  const stocked = Number(row.stocked) || 0
  const sold = Number(row.sold) || 0
  const unstocked = Number(row.unstocked) || 0
  return `${t('在库')} ${formatQty(stocked)} · ${t('已售')} ${formatQty(sold)} · ${t('待入库')} ${formatQty(unstocked)}`
}
async function loadBrandCounts(targets) {
  try {
    const response = await warehouseProductFilterCounts({
      warehouseIds: targets.map(room => room.id).join(','),
      itemCategory: categoryQuery(),
      ...soldRangeParams()
    })
    const merged = {}
    for (const row of response.data?.brands || []) {
      const key = row.brandKey
      if (!key) continue
      merged[key] = {
        unstocked: Number(row.unstocked) || 0,
        stocked: Number(row.stocked) || 0,
        sold: Number(row.sold) || 0
      }
    }
    brandCounts.value = merged
    const catMerged = {}
    for (const row of response.data?.categories || []) {
      const key = String(row.categoryId)
      if (!key || key === 'null') continue
      catMerged[key] = {
        unstocked: Number(row.unstocked) || 0,
        stocked: Number(row.stocked) || 0,
        sold: Number(row.sold) || 0
      }
    }
    categoryCounts.value = catMerged
    const scope = categoryPickerScopeOf(targets)
    if (!hideEmptyCategories.value) {
      categoryPickerScope = scope
      syncCategoryPickerTree()
    } else if (categoryPickerScope !== scope) {
      categoryPickerScope = scope
      syncCategoryPickerTree()
      remountCategoryPicker()
    }
  } catch (_) {
    brandCounts.value = {}
    categoryCounts.value = {}
  }
}
async function loadCategoryCounts() {
  // 分类件数已随 loadBrandCounts 一起取回，这里不再单独请求。
}
async function loadCategorySplit(targets) {
  if (!targets.length) {
    categorySplitRows.value = []
    return
  }
  try {
    const response = await warehouseProductCategorySplit({
      warehouseIds: targets.map(room => room.id).join(','),
      itemCategory: categoryQuery(),
      itemBrand: selectedBrandIds.value.length ? selectedBrandIds.value : undefined,
      ...soldRangeParams()
    })
    categorySplitRows.value = (response?.data || []).map(row => ({
      warehouseId: row.warehouseId,
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      unstocked: Number(row.unstocked) || 0,
      stocked: Number(row.stocked) || 0,
      sold: Number(row.sold) || 0,
      unstockedAmount: Number(row.unstockedAmount) || 0,
      stockedAmount: Number(row.stockedAmount) || 0,
      soldAmount: Number(row.soldAmount) || 0
    }))
  } catch (_) {
    categorySplitRows.value = []
  }
}
async function loadPriceBands(targets) {
  if (!targets.length) {
    priceBands.value = []
    priceBandsByRoom.value = []
    return
  }
  try {
    const params = {
      warehouseIds: targets.map(room => room.id).join(','),
      itemCategory: categoryQuery(),
      itemBrand: selectedBrandIds.value.length ? selectedBrandIds.value : undefined,
      ...soldRangeParams()
    }
    const [response, byRoom] = await Promise.all([
      warehouseProductPriceBands(params),
      warehouseProductPriceBandsByRoom(params).catch(() => ({ data: [] }))
    ])
    priceBands.value = response?.data || []
    priceBandsByRoom.value = byRoom?.data || []
  } catch (_) {
    priceBands.value = []
    priceBandsByRoom.value = []
  }
}

async function loadCategoryBrands() {
  const token = ++categoryBrandToken
  const ids = pickedCategoryIds.value
  if (!ids.length) {
    categoryBrandRows.value = null
    return
  }
  try {
    const lists = await Promise.all(ids.map(id => listItemBrand({ itemCategory: id }).then(res => res.data || []).catch(() => [])))
    if (token !== categoryBrandToken) return
    const merged = []
    const seen = new Set()
    for (const rows of lists) {
      for (const row of rows) {
        const key = String(row?.id ?? '')
        if (!key || seen.has(key)) continue
        seen.add(key)
        merged.push(row)
      }
    }
    categoryBrandRows.value = merged
  } catch (_) {
    if (token !== categoryBrandToken) return
    categoryBrandRows.value = []
  }
}
function findCategoryLabel(id, nodes = wmsStore.itemCategoryTreeList) {
  const wanted = String(id)
  for (const node of nodes || []) {
    if (String(node.id) === wanted) return node.label || ''
    const nested = findCategoryLabel(id, node.children)
    if (nested) return nested
  }
  return ''
}
const brandPlaceholder = computed(() => pickedCategoryIds.value.length
  ? (pickedCategoryIds.value.map(id => findCategoryLabel(id)).filter(Boolean).join('、') || t('输入品牌名'))
  : t('输入品牌名'))
const filterScopeParts = computed(() => {
  const picked = new Set(brandIds.value)
  const brands = brandOptions.value.filter(brand => picked.has(brand.key)).map(brand => brand.name)
  const category = pickedCategoryIds.value.map(id => findCategoryLabel(id)).filter(Boolean).join('、')
  return {
    category,
    brands,
    mode: category ? (brands.length ? 'both' : 'category') : (brands.length ? 'brandOnly' : 'none')
  }
})
const filterScope = computed(() => {
  const { category, brands, mode } = filterScopeParts.value
  if (mode === 'both') return `${category} · ${brands.join('、')}`
  if (mode === 'category') return `${category} · ${t('该分类全部品牌')}`
  if (mode === 'brandOnly') return `${t('仅品牌')} ${brands.join('、')}`
  return ''
})
const scopeChips = computed(() => {
  const { category, brands, mode } = filterScopeParts.value
  const allBrands = brands.join('、')
  const countsSummary = (() => {
    if (!brands.length) return ''
    const picked = new Set(brandIds.value)
    let stocked = 0
    let sold = 0
    let unstocked = 0
    for (const brand of brandOptions.value) {
      if (!picked.has(brand.key)) continue
      const row = brandCounts.value[brand.key]
      if (!row) continue
      stocked += Number(row.stocked) || 0
      sold += Number(row.sold) || 0
      unstocked += Number(row.unstocked) || 0
    }
    return `${t('当前范围件数：在库')} ${formatQty(stocked)}${t('，已售')} ${formatQty(sold)}${t('，待入库')} ${formatQty(unstocked)}`
  })()
  if (mode === 'both') return [
    { key: 'category', label: t('分类'), value: category, full: category },
    { key: 'brand', label: t('品牌'), value: allBrands, full: `${allBrands}${countsSummary ? `\n${countsSummary}` : ''}` }
  ]
  if (mode === 'category') return [
    { key: 'category', label: t('分类'), value: category, full: category },
    { key: 'brand', label: t('品牌'), value: t('该分类全部品牌'), full: t('该分类全部品牌') }
  ]
  if (mode === 'brandOnly') return [
    {
      key: 'brandOnly',
      label: t('仅按品牌'),
      value: `${t('未选分类')} · ${allBrands}`,
      full: `${t('未选分类，按品牌名字统计')}：${allBrands}${countsSummary ? `\n${countsSummary}` : ''}`
    }
  ]
  return []
})
const rangeChip = computed(() => ({
  key: 'range',
  label: t('统计区间'),
  value: `${rangeLabel.value} · ${t('已售出看整段，库存看结束日')}`,
  full: `${rangeLabel.value}\n${t('已售出按这段出库完成时间。未入库、已入库按结束当天：已入库用库存统计同一天的快照，未入库看那天之前有没有进过库。')}`
}))
const chartScopeMixin = computed(() => (hasRange.value ? [rangeChip.value] : []))
const brandMixNote = computed(() => {
  if (pickedCategoryIds.value.length || !focusId.value || !brandIds.value.length) return []
  const picked = new Set(brandIds.value)
  return brandOptions.value.filter(brand => picked.has(brand.key))
})
function chartTitle(name) {
  if (!filterScope.value) return t(name)
  const { category, brands, mode } = filterScopeParts.value
  if (mode === 'both') return `${t(name)} | ${t('分类')}：${category} | ${t('品牌')}：${brands.join('、')}`
  if (mode === 'category') return `${t(name)} | ${t('分类')}：${category} | ${t('品牌')}：${t('该分类全部品牌')}`
  return `${t(name)} | ${t('仅按品牌')}（${t('未选分类')}）：${brands.join('、')}`
}
const selectedBrandIds = computed(() => {
  const picked = new Set(brandIds.value)
  return brandOptions.value.filter(brand => picked.has(brand.key)).flatMap(brand => brand.ids)
})
const rooms = ref([])
const missingNames = ref([])
const mixEl = ref(null)
const compareEl = ref(null)
const mixMeasure = ref('qty')
const compareMeasure = ref('qty')
const compareSort = ref('default')
const compareSortOptions = [
  { id: 'default', label: '默认顺序', hint: '按直播间原来的先后顺序排：Ebay1 到 Ebay4，再 TK1 到 TK3，最后 WN。' },
  { id: 'unstocked', label: '按未入库', hint: '按未入库从多到少排，最多的几间排在最左边。' },
  { id: 'stocked', label: '按已入库', hint: '按已入库从多到少排，最多的几间排在最左边。' },
  { id: 'sold', label: '按已售出', hint: '按已售出从多到少排，最多的几间排在最左边。' }
]
const compareSortHint = computed(() => compareSortOptions.find(option => option.id === compareSort.value).hint)
function compareField(key) {
  if (compareMeasure.value !== 'amount') return key
  if (key === 'unstocked') return 'unstockedCost'
  if (key === 'stocked') return 'stockedCost'
  if (key === 'sold') return 'soldAmount'
  return key
}
const compareTable = computed(() => {
  if (focusId.value !== 'compare' || compareSort.value === 'default') return []
  const key = compareField(compareSort.value)
  const height = room => statusValue(room, 'unstocked', compareMeasure.value)
    + statusValue(room, 'stocked', compareMeasure.value)
    + statusValue(room, 'sold', compareMeasure.value)
  return rooms.value
    .map((room, index) => ({ id: room.id, name: room.name, index, value: Number(room[key]) || 0, height: height(room) }))
    .sort((a, b) => b.value - a.value || b.height - a.height || a.index - b.index)
    .map(room => ({ id: room.id, name: room.name, value: room.value }))
})
const compareTableTitle = computed(() => {
  const option = compareSortOptions.find(item => item.id === compareSort.value)
  return option ? `${t(option.label)}${t('明细')}` : ''
})
const mixSideRows = computed(() => {
  const rooms = shownRooms.value
  if (!rooms.length) return []
  const measure = mixMeasure.value
  const sum = key => rooms.reduce((total, room) => total + statusValue(room, key, measure), 0)
  const totalsOf = { unstocked: sum('unstocked'), stocked: sum('stocked'), sold: sum('sold') }
  const pct = (value, base) => base > 0 ? `${(value / base * 100).toFixed(1)}%` : '--'
  return rooms
    .map((room, index) => ({ room, index }))
    .sort((a, b) => statusValue(b.room, 'stocked', measure) - statusValue(a.room, 'stocked', measure) || a.index - b.index)
    .map(({ room }) => ({
      id: room.id,
      name: room.name,
      unstocked: pct(statusValue(room, 'unstocked', measure), totalsOf.unstocked),
      stocked: pct(statusValue(room, 'stocked', measure), totalsOf.stocked),
      sold: pct(statusValue(room, 'sold', measure), totalsOf.sold)
    }))
})
const profitPieRows = computed(() => {
  if (focusId.value === 'profit' && profitMode.value !== 'sold') return []
  if (!shownRooms.value.some(room => room.pricesVisible)) return []
  return shownRooms.value
    .map(room => ({ id: room.id, name: room.name, value: Number(room.soldProfit) || 0 }))
    .filter(row => row.value > 0)
})
const profitPieEl = ref(null)
/**
 * 售罄率排名放大时的饼图：按各直播间售罄率的相对高低分配占比。
 * 口径 = 该间售罄率 ÷ 所有直播间售罄率之和，与左侧柱子的排序口径一致，
 * 所以饼图里靠前的扇区就是左图排在上面的那几间。
 */
const rateRankPieRows = computed(() => {
  if (focusId.value !== 'rateRank') return []
  return shownRooms.value
    .map(room => ({ id: room.id, name: room.name, value: sellRate(room) || 0 }))
    .filter(row => row.value > 0)
})
const rateRankPieEl = ref(null)
/** 已售出数量排名放大时的饼图：各直播间已售出件数占全部已售出的比例。 */
const rankPieRows = computed(() => {
  if (focusId.value !== 'rank') return []
  return shownRooms.value
    .map(room => ({ id: room.id, name: room.name, value: Number(room.sold) || 0 }))
    .filter(row => row.value > 0)
})
const rankPieEl = ref(null)
/** 在库成本放大时的饼图：各直播间占用资金的占比。 */
const costPieRows = computed(() => {
  if (focusId.value !== 'cost') return []
  if (!shownRooms.value.some(room => room.costVisible)) return []
  return shownRooms.value
    .map(room => ({ id: room.id, name: room.name, value: Number(room.stockedCost) || 0 }))
    .filter(row => row.value > 0)
})
const costPieEl = ref(null)
const rankEl = ref(null)
const rateRankEl = ref(null)
const profitEl = ref(null)
const costEl = ref(null)
const profitMode = ref('sold')
const orient = ref({ rank: 'h', rateRank: 'h', profit: 'h', cost: 'h' })
function setOrient(id, value) {
  if (orient.value[id] === value) return
  orient.value = { ...orient.value, [id]: value }
}
const profitModes = [
  { id: 'sold', label: '已售出', hint: '只算已经卖掉的货。一件的利润 = 售价 − 成本价，再按件数相加。售价或成本价没填的不计。' },
  { id: 'stockedSold', label: '已售出 + 已入库', hint: '已售出是已经拿到的利润。已入库是这些货如果按现在的售价全部卖掉，还能再拿到的利润。' },
  { id: 'all', label: '未入库 + 已入库 + 已售出', hint: '在上面的基础上，再把未入库也按同样的售价算进去。这是货到了并且卖掉之后的利润。' }
]
const profitFormulas = [
  '每件利润 = 售价 − 成本价',
  '已售出：实际已经拿到的利润',
  '已入库：按现在的售价，假设这些货全部卖掉后还能拿到的利润',
  '未入库：按现在的售价，假设货到了并且卖掉后还能拿到的利润',
  '售价或成本价没填的货不计入利润'
]
const profitView = ref('value')
const profitViews = [
  { id: 'value', label: '按金额', hint: '按总金额排序，钱最多的一间排在最前。看哪一间实际和潜在的利润最高。' },
  { id: 'percent', label: '按比例', hint: '每间都画满 100%，只比较各部分占多少，再按你选的排序项从高到低排。' }
]
const profitSortBy = ref('soldProfit')
const profitSortOptions = computed(() => {
  const keys = profitParts(profitMode.value)
  return [
    { id: 'soldProfit', label: '已售出占比' },
    { id: 'stockedProfit', label: '已入库占比' },
    { id: 'unstockedProfit', label: '未入库占比' }
  ].filter(option => keys.includes(option.id))
})
watch(profitMode, mode => {
  if (mode === 'sold' && profitView.value === 'percent') profitView.value = 'value'
  const keys = profitParts(mode)
  if (!keys.includes(profitSortBy.value)) profitSortBy.value = keys[0]
})
const profitHint = computed(() => {
  const mode = profitModes.find(item => item.id === profitMode.value)
  if (!mode) return ''
  if (profitView.value === 'percent') {
    const sort = profitSortOptions.value.find(item => item.id === profitSortBy.value)
    if (!sort) return t(mode.hint)
    return `${t(mode.hint)} ${t('画满 100% 对比比例，按')}${t(sort.label)}${t('从高到低排。')}`
  }
  return t(mode.hint)
})
const profitRulesOpen = ref(false)

const chartNote = computed(() => ({
  mix: mixMeasure.value === 'amount'
    ? '未入库、已入库、已售出按金额占三种状态合计的比例。未入库和已入库用成本价，已售出用售价。三种口径可能重叠，比例加起来是 100%，但和上面 8 张卡片不能互相加总。右边分类图和下方子仓库图都跟这个数量/金额开关走。'
    : '未入库、已入库、已售出，各占三种状态合计的比例。三件货可能重叠：比如一件已经卖掉的货，也可能同时被算进「已入库」，所以三个比例加起来一定等于 100%，但三张卡片的数字不能互相加总。下方的小饼图按同样的算法拆到每一间。可用右上角切换成按金额。',
  compare: compareMeasure.value === 'amount'
    ? '每一间一条柱子，未入库金额、已入库金额、已售出金额分别堆叠。未入库和已入库用成本，已售出用售价。柱子高度只是三种金额摆在一起对比，不代表这间一共有多少钱。'
    : '每一间一条柱子，未入库、已入库、已售出分别堆叠。三种口径互相独立，柱子的高度只是这三种口径摆在一起对比，不代表这间一共有多少件货。可用右上角切换成按金额。',
  rank: '按已售出件数从多到少排序。已售出指已完成销售的出库，和上面「已售出数量排名」的口径一致。',
  rateRank: hasRange.value
    ? `${t('统计区间')} ${rangeLabel.value} ${t('内：售罄率 = 区间已售出 ÷（区间已售出 + 结束日已入库）。已入库按结束当天的库存快照，和库存统计选同一天一样。')}`
    : '售罄率 = 已售出 ÷（已入库 + 已售出）。按这个比例从高到低排序。已入库或已售出都为 0 的直播间，比例按 0 排在最后。右侧饼图把这些售罄率相加作为分母，看每一间占的比重。',
  cost: hasRange.value
    ? '成本 = 成本价 × 结束日还在库的件数。已入库按结束当天的库存快照，和库存统计选同一天一样。成本价没填的货不计入。'
    : '成本 = 成本价 × 件数，只统计「已入库」这一项。成本价没填的货不计入。它表示这间里还压着多少钱的货，不是利润。',
  price: '按售价（没有售价时用成本价）把货分到四个价位。柱子是未入库、已入库、已售出件数，三种口径互相独立，不能加总。'
}))
const splitUnstockedEl = ref(null)
const splitStockedEl = ref(null)
const splitSoldEl = ref(null)
const mixCategoryEl = ref(null)
const priceEl = ref(null)
/** 放大时的每个直播间价格区间子图：warehouseId -> canvas 元素 */
const priceRoomEls = new Map()

function setPriceRoomEl(id, el) {
  if (el) priceRoomEls.set(id, el)
  else priceRoomEls.delete(id)
}

/** 放大视图里要画子图的直播间：只画当前筛选命中的那几间。 */
const priceRoomCharts = computed(() => {
  if (focusId.value !== 'price') return []
  const order = shownRooms.value.map(room => room.id)
  const byId = new Map()
  for (const row of priceBandsByRoom.value || []) {
    if (row.warehouseId == null) continue
    if (!byId.has(row.warehouseId)) byId.set(row.warehouseId, { id: row.warehouseId, name: row.roomName, rows: [] })
    byId.get(row.warehouseId).rows.push(row)
  }
  return order.filter(id => byId.has(id)).map(id => byId.get(id))
})
const brandSplit = ref([])
const roomBrandSplit = ref([])
const categorySplitRows = ref([])
const priceBands = ref([])
/** 按直播间拆分的价格区间；放大视图里每个直播间一张子图。 */
const priceBandsByRoom = ref([])
const splitLoading = ref(false)
let splitToken = 0
const SPLIT_COLORS = ['#2f6fe0', '#1298b0', '#e989c8', '#7a5bd0', '#f08a24', '#1b9a5a', '#5c86f6', '#d46eae', '#8eaddf', '#3ed6e6', '#f6b4d8', '#6aa4ff']
/**
 * 8 个直播间的固定配色，顺序与 ROOM_NAMES 一一对应。
 * 特意挑色相跨度大的颜色（蓝、青、粉、紫、橙、绿、黄、玫红），
 * 避免蓝/紫/浅蓝这类相近色在小圆点里分不出来。
 */
const ROOM_PALETTE = [
  '#2f6fe0', // Ebay1 蓝
  '#1298b0', // Ebay2 青
  '#e989c8', // Ebay3 粉
  '#7a5bd0', // Ebay4 紫
  '#f08a24', // TK1 橙
  '#1b9a5a', // TK2 绿
  '#c9a227', // TK3 金
  '#d64545'  // WN 红（原来用玫红，和 Ebay3 的粉太接近，换成明确的红）
]
/** 「其他」合并项专用中性灰，不参与直播间取色，避免与任何直播间撞色。 */
const OTHERS_COLOR = '#b0b8c4'
/**
 * 直播间固定配色：按 ROOM_NAMES 的顺序锁定，同一间在饼图、图例、明细表里永远是同一个颜色，
 * 不随当前选中了几间、排序如何而变。新增直播间时按顺序往后取色。
 */
const ROOM_COLOR_MAP = (() => {
  const map = new Map()
  ROOM_NAMES.forEach((name, index) => {
    map.set(name.trim().toLowerCase(), ROOM_PALETTE[index % ROOM_PALETTE.length])
  })
  return map
})()
function roomColor(name) {
  const key = String(name || '').trim().toLowerCase()
  if (!key) return SPLIT_COLORS[0]
  if (ROOM_COLOR_MAP.has(key)) return ROOM_COLOR_MAP.get(key)
  // 「其他」是合并项，不是真实直播间，固定用中性灰，避免和任何直播间的颜色撞色
  if (key === t('其他').trim().toLowerCase() || key === '其他' || key === 'other') return OTHERS_COLOR
  // 名字不在 8 个直播间里（例如以后新增的），按名字散列到一个稳定颜色
  let hash = 0
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 1000003
  return SPLIT_COLORS[hash % SPLIT_COLORS.length]
}
const pieEls = new Map()
const charts = []

const shownRooms = computed(() => roomIds.value.length ? rooms.value.filter(room => roomIds.value.includes(room.id)) : rooms.value)
const totals = computed(() => shownRooms.value.reduce((sum, room) => ({
  unstocked: sum.unstocked + room.unstocked,
  stocked: sum.stocked + room.stocked,
  sold: sum.sold + room.sold
}), { unstocked: 0, stocked: 0, sold: 0 }))
const totalSoldProfit = computed(() => shownRooms.value.reduce((sum, room) => sum + (Number(room.soldProfit) || 0), 0))
const totalUnstockedCost = computed(() => shownRooms.value.reduce((sum, room) => sum + (Number(room.unstockedCost) || 0), 0))
const totalStockedCost = computed(() => shownRooms.value.reduce((sum, room) => sum + (Number(room.stockedCost) || 0), 0))
const totalSoldCost = computed(() => shownRooms.value.reduce((sum, room) => sum + (Number(room.soldCost) || 0), 0))
const totalSoldAmount = computed(() => shownRooms.value.reduce((sum, room) => sum + (Number(room.soldAmount) || 0), 0))
const totalCostVisible = computed(() => shownRooms.value.some(room => room.costVisible))
const totalPricesVisible = computed(() => shownRooms.value.some(room => room.pricesVisible))
const amountModeReady = computed(() => totalCostVisible.value && totalPricesVisible.value)
const soldProfitText = computed(() => totalPricesVisible.value ? moneyText(totalSoldProfit.value) : '--')
const costText = value => (totalCostVisible.value ? moneyText(value) : '--')
const saleText = value => (totalPricesVisible.value ? moneyText(value) : '--')

const PLACE = {
  item: { name: '商品管理', to: '/basic/item' },
  overview: { name: '仓库商品总览', to: '/warehouse-products' },
  map: { name: '采购人仓库映射' },
  inventory: { name: '库存统计', to: '/inventory' },
  ops: { name: '库存操作' },
  shipment: { name: '出库', to: '/wms/order/shipmentOrder' }
}
const metricCards = computed(() => [
  {
    key: 'unstocked', title: '未入库', icon: Van, value: formatQty(totals.value.unstocked),
    brief: hasRange.value
      ? '已归属本直播间、结束日之前已经存在、且到结束日仍没有任何仓库库存记录的预计数量'
      : '已归属本直播间、但系统中尚无库存记录的待入库商品数量',
    lines: [
      { label: '统计口径', parts: [
        { text: hasRange.value
          ? '统计对象：结束日之前已经建档、已通过采购人仓库映射归属到本直播间、且到结束日在系统任意仓库均无库存记录的商品。结束日之后才新增的商品不计入。计量单位：件。数量取'
          : '统计对象：已通过采购人仓库映射归属到本直播间、且在系统任意仓库均无库存记录的商品。计量单位：件。数量取' }, PLACE.item, { text: '中登记的预计数量，不按收发货差额推算。' }
      ] },
      { label: '数据来源', parts: [
        { text: '采购人及预计数量取自' }, PLACE.item, { text: '；仓库归属取自' }, PLACE.overview, { text: '中的' }, PLACE.map,
        { text: '。未完成归属映射的商品不计入任何直播间。' }
      ] }
    ],
    note: hasRange.value
      ? '选了区间时，时间在结束日当天冻结：结束日之后才新增的商品不算未入库。结束日之前已有、当时还没进过库的，即使后来入库了，在这段里仍算未入库。'
      : '「无库存记录」按系统全部仓库判定，不限于本页汇总的 8 个直播间。其他仓库只要产生过库存记录，即使当前数量为零，该商品也不再计为未入库。'
  },
  {
    key: 'stocked', title: '已入库', icon: Box, value: formatQty(totals.value.stocked),
    brief: hasRange.value
      ? `${t('统计区间结束日')} ${rangeLabel.value.split('~').pop()?.trim() || rangeLabel.value} ${t('日终，本直播间库存数量大于零的合计，与库存统计同一天快照一致')}`
      : '本直播间当前在库、库存数量大于零的商品数量合计',
    lines: [
      { label: '统计口径', parts: [{ text: hasRange.value
        ? '选了区间时，已入库看结束那天日终还在这个直播间的库存，数量大于 0。和库存统计把库存日期选成结束日是同一套流水还原。结束日之后才入库的不算。'
        : '统计范围为当前直播间内库存数量大于零的商品，计量单位为件，按数量求和，库存数量为零的不计入。仅存放在上级仓库、未分配至直播间的库存不计入本直播间。' }] },
      { label: '数据来源', parts: [{ text: '取自' }, PLACE.inventory, { text: hasRange.value ? '中该直播间在结束日的库存快照。' : '中该直播间当前的库存数量。' }] }
    ]
  },
  {
    key: 'sold', title: '已售出', icon: ShoppingBag, value: formatQty(totals.value.sold),
    brief: hasRange.value
      ? `${t('统计区间')} ${rangeLabel.value} ${t('内，由本直播间出库且销售出库单已完成的商品数量合计')}`
      : '由本直播间出库、且销售出库单已完成的商品数量合计',
    lines: [
      { label: '统计口径', parts: [
        { text: '统计对象：出库类型为销售出库、单据状态为已完成、且出库仓库为本直播间的出库单商品，计量单位为件，按明细数量求和。未完成的出库单不计入。' },
        ...(hasRange.value ? [{ text: ` ${t('已选择统计区间')} ${rangeLabel.value}${t('，只统计该区间内完成的出库，按出库单完成时间判断，起止日期都包含当天。')}` }] : [])
      ] },
      { label: '数据来源', parts: [
        { text: '取自左侧菜单' }, PLACE.ops, { text: '下的' }, PLACE.shipment,
        { text: '。不取自平台订单，也不取自开播时手工填写的销售额。' }
      ] }
    ]
  },
  {
    key: 'soldCost', title: '已售出成本', icon: Money, value: costText(totalSoldCost.value),
    brief: hasRange.value
      ? `${t('统计区间')} ${rangeLabel.value} ${t('内，已完成销售出库的商品按成本价合计')}`
      : '已完成销售出库的商品按成本价合计',
    lines: [
      { label: '统计口径', parts: [
        { text: '与「已售出」件数同一批货。金额 = 出库数量 × 商品管理成本价。成本价没填的货不计入。' },
        ...(hasRange.value ? [{ text: ` ${t('已选择统计区间')} ${rangeLabel.value}${t('，只统计该区间内完成的出库。')}` }] : [])
      ] },
      { label: '数据来源', parts: [{ text: '成本价取自' }, PLACE.item, { text: '；出库数量取自左侧菜单' }, PLACE.ops, { text: '下的' }, PLACE.shipment, { text: '。' }] }
    ]
  },
  {
    key: 'unstockedAmount', title: '未入库金额', icon: Wallet, value: costText(totalUnstockedCost.value),
    brief: hasRange.value
      ? '到区间结束日仍无库存记录的未入库商品，按成本价合计'
      : '已归属本直播间、但系统中尚无库存记录的待入库商品，按成本价合计',
    lines: [
      { label: '统计口径', parts: [{ text: '与「未入库」件数同一批货。金额 = 预计件数 × 商品管理成本价。成本价没填的货不计入。' }] },
      { label: '数据来源', parts: [{ text: '成本价取自' }, PLACE.item, { text: '；归属与件数口径与上方「未入库」卡片相同。' }] }
    ]
  },
  {
    key: 'stockedAmount', title: '已入库金额', icon: Coin, value: costText(totalStockedCost.value),
    brief: hasRange.value
      ? '区间结束日还在这个直播间的库存，按成本价合计'
      : '本直播间当前在库商品按成本价合计',
    lines: [
      { label: '统计口径', parts: [{ text: '与「已入库」件数同一批货。金额 = 在库数量 × 商品管理成本价。成本价没填的货不计入。它表示这间里还压着多少钱的货。' }] },
      { label: '数据来源', parts: [{ text: '取自' }, PLACE.inventory, { text: '中该直播间当前库存，以及' }, PLACE.item, { text: '中的成本价。' }] }
    ]
  },
  {
    key: 'soldAmount', title: '已售出金额', icon: Ticket, value: saleText(totalSoldAmount.value),
    brief: hasRange.value
      ? `${t('统计区间')} ${rangeLabel.value} ${t('内，已完成销售出库的商品按售价合计')}`
      : '已完成销售出库的商品按售价合计',
    lines: [
      { label: '统计口径', parts: [
        { text: '与「已售出」件数同一批货。金额 = 出库数量 × 商品管理销售价。售价没填的货不计入。' },
        ...(hasRange.value ? [{ text: ` ${t('已选择统计区间')} ${rangeLabel.value}${t('，只统计该区间内完成的出库。')}` }] : [])
      ] },
      { label: '数据来源', parts: [{ text: '售价取自' }, PLACE.item, { text: '；出库数量取自左侧菜单' }, PLACE.ops, { text: '下的' }, PLACE.shipment, { text: '。' }] }
    ]
  },
  {
    key: 'soldProfit', title: '已售出利润', icon: Money, value: soldProfitText.value,
    brief: hasRange.value
      ? `${t('统计区间')} ${rangeLabel.value} ${t('内，已售出商品按 售价 − 成本价 计算出的利润合计')}`
      : '已售出商品按 售价 − 成本价 计算出的利润合计',
    lines: [
      { label: '统计口径', parts: [
        { text: '统计对象：与「已售出」口径一致的销售出库商品明细。单件利润 = 售价 − 成本价，再乘以出库数量后求和。售价或成本价缺失的商品不计入利润。' },
        ...(hasRange.value ? [{ text: ` ${t('已选择统计区间')} ${rangeLabel.value}${t('，只统计该区间内完成的出库所产生的利润。')}` }] : [])
      ] },
      { label: '数据来源', parts: [
        { text: '成本价与售价取自' }, PLACE.inventory, { text: '中对应商品的成本价与销售价；销售出库数量取自左侧菜单' }, PLACE.ops,
        { text: '下的' }, PLACE.shipment, { text: '。该数字随当前库存价格变动，不是出库当时锁定的成交价。' }
      ] }
    ],
    note: '当前账号没有查看价格的权限时，此卡不显示金额。利润按当前商品资料中的售价与成本价计算，商品改价后重新进入本页即会变化。'
  }
])
const activeMetric = computed(() => metricCards.value.find(card => card.key === explainKey.value))

const rateText = (stocked, sold) => {
  const base = Number(stocked || 0) + Number(sold || 0)
  if (base <= 0) return '--'
  return `${((Number(sold || 0) / base) * 100).toFixed(1)}%`
}

function formatQty(value) {
  return Number(value || 0).toLocaleString()
}

function formatCreateTime(value) {
  if (value === null || value === undefined || value === '') return '--'
  return String(value).replace('T', ' ').slice(0, 19)
}
function chartClass(id) {
  return { 'is-on': focusId.value === id, 'is-mini': focusId.value && focusId.value !== id }
}
function focusLabel(id) {
  return t(focusId.value === id ? '点击收回' : '点击放大')
}
function focusChart(id) {
  const next = focusId.value === id ? '' : id
  focusId.value = next
  if (next !== 'mix') enlargedRoomId.value = ''
}
const enlargedRoomId = ref('')
const enlargedRoom = computed(() => shownRooms.value.find(room => room.id === enlargedRoomId.value) || null)
const roomFocusStatusEl = ref(null)
const roomFocusBrandEl = ref(null)
function enlargeRoom(id) {
  enlargedRoomId.value = enlargedRoomId.value === id ? '' : id
}
function syncEnlargedRoom() {
  if (!enlargedRoomId.value) return
  if (!shownRooms.value.some(room => room.id === enlargedRoomId.value)) enlargedRoomId.value = ''
}
function resetAll() {
  roomIds.value = []
  soldRange.value = []
  categoryMode.value = 'all'
  categoryIds.value = []
  brandIds.value = []
  categoryBrandRows.value = null
  focusId.value = ''
  explainKey.value = ''
  compareSort.value = 'default'
  profitView.value = 'value'
  profitMode.value = 'sold'
  profitSortBy.value = 'soldProfit'
  profitRulesOpen.value = false
  mixMeasure.value = 'qty'
  compareMeasure.value = 'qty'
  enlargedRoomId.value = ''
  orient.value = { rank: 'h', rateRank: 'h', profit: 'h', cost: 'h' }
  // 明细表的定位/筛选也一起还原，否则重置后表格还是过滤状态
  skuFind.value = ''
  activeSku.value = ''
  itemNameFind.value = ''
  activeItemName.value = ''
  detailSortBy.value = 'stocked'
  detailSortOrder.value = 'desc'
  detailPage.value = 1
  load()
}
const brandPieEls = new Map()
function setPieEl(id, el) {
  if (el) pieEls.set(id, el)
  else pieEls.delete(id)
}
function setBrandPieEl(id, el) {
  if (el) brandPieEls.set(id, el)
  else brandPieEls.delete(id)
}
function statusValue(room, key, measure = mixMeasure.value) {
  if (measure === 'amount') {
    if (key === 'unstocked') return Number(room.unstockedCost) || 0
    if (key === 'stocked') return Number(room.stockedCost) || 0
    return Number(room.soldAmount) || 0
  }
  return Number(room[key]) || 0
}
function roomStatusText(room, key) {
  return mixMeasure.value === 'amount' ? moneyText(statusValue(room, key, 'amount')) : formatQty(statusValue(room, key, 'qty'))
}
function slices(room, measure = mixMeasure.value) {
  return [
    { name: t('未入库'), value: statusValue(room, 'unstocked', measure), itemStyle: { color: paint('unstocked') } },
    { name: t('已入库'), value: statusValue(room, 'stocked', measure), itemStyle: { color: paint('stocked') } },
    { name: t('已售出'), value: statusValue(room, 'sold', measure), itemStyle: { color: paint('sold') } }
  ]
}
function pieOption(room, compact, measure = mixMeasure.value) {
  const data = slices(room, measure)
  const empty = data.every(item => Number(item.value) <= 0)
  const format = measure === 'amount' ? moneyText : formatQty
  return {
    tooltip: { trigger: 'item', formatter: params => `${params.name}<br/>${format(params.value)} · ${params.percent}%` },
    graphic: empty ? [{ type: 'text', left: 'center', top: 'middle', style: { text: t(measure === 'amount' ? '暂无金额' : '暂无数量'), fill: '#98a2b3', fontSize: 12 } }] : [],
    series: [{
      type: 'pie',
      selectedMode: false,
      legendHoverLink: false,
      center: compact ? ['50%', '52%'] : ['50%', '58%'],
      radius: compact ? ['46%', '72%'] : ['38%', '60%'],
      itemStyle: { borderColor: '#fff', borderWidth: compact ? 2 : 3 },
      label: { show: !compact && !empty, formatter: '{b}\n{d}%' },
      data: empty ? [] : data
    }]
  }
}
function keep(chart, el) {
  if (!el) return null
  const existing = echarts.getInstanceByDom(el) || echarts.init(el)
  if (!charts.includes(existing)) charts.push(existing)
  return existing
}
function moneyText(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '--'
  return `$${number.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
function sellRate(room) {
  const base = Number(room.stocked || 0) + Number(room.sold || 0)
  if (base <= 0) return null
  return Number(room.sold || 0) / base * 100
}
function profitParts(mode) {
  if (mode === 'all') return ['soldProfit', 'stockedProfit', 'unstockedProfit']
  if (mode === 'stockedSold') return ['soldProfit', 'stockedProfit']
  return ['soldProfit']
}
function profitTotal(room, mode) {
  return profitParts(mode).reduce((sum, key) => sum + (Number(room[key]) || 0), 0)
}
function gradient(from, to, vertical) {
  const stops = Array.isArray(from)
    ? from.map((color, index) => ({ offset: from.length > 1 ? index / (from.length - 1) : 0, color }))
    : [{ offset: 0, color: from }, { offset: 1, color: to }]
  return new echarts.graphic.LinearGradient(0, 0, vertical ? 0 : 1, vertical ? 1 : 0, stops)
}
/** 柱子从 0 开始会压住纵轴，用一条最上层的线把 0 位置重新描出来。 */
function axisLineAtZero(vertical) {
  return {
    silent: true, symbol: 'none', animation: false,
    label: { show: false },
    lineStyle: { color: '#94a3b8', width: 1, type: 'solid' },
    data: [vertical ? { yAxis: 0 } : { xAxis: 0 }]
  }
}
function rankBar(el, rows, colors, format, vertical) {
  const ordered = vertical ? rows : [...rows].reverse()
  keep(null, el)?.setOption({
    tooltip: { trigger: 'axis', valueFormatter: value => format(value) },
    grid: vertical
      ? { left: 56, right: 20, top: 24, bottom: 48 }
      : { left: 72, right: 24, top: 28, bottom: 24 },
    xAxis: vertical
      ? { type: 'category', data: ordered.map(row => row.name), axisLabel: { interval: 0, rotate: ordered.length > 6 ? 30 : 0 } }
      : { type: 'value' },
    yAxis: vertical
      ? { type: 'value' }
      : { type: 'category', data: ordered.map(row => row.name) },
    series: [{
      type: 'bar',
      data: ordered.map(row => row.value),
      barMaxWidth: vertical ? 26 : 22,
      markLine: axisLineAtZero(vertical),
      itemStyle: { color: gradient(colors, null, vertical), borderRadius: 0 }
    }]
  }, true)
}
function emptyChart(el, text) {
  keep(null, el)?.setOption({
    graphic: [{ type: 'text', left: 'center', top: 'middle', style: { text, fill: '#98a2b3', fontSize: 12 } }],
    xAxis: { show: false }, yAxis: { show: false }, series: []
  }, true)
}
/**
 * 饼图配置。
 * - 品牌饼图（默认）：项数超过 6 个时只画前 5 名，其余合并成「其他」，悬停「其他」可看明细。
 * - 直播间饼图（options.all = true）：8 个直播间全部画出，不合并，每间固定配色。
 * options.format：数值格式化，默认按件数；金额类传 moneyText。
 * options.color：取色函数；直播间饼图传 roomColor 保证与明细表一致。
 */
function splitPie(rows, options = {}) {
  const compact = options.compact === true
  const formatValue = typeof options.format === 'function' ? options.format : formatQty
  const showAll = options.all === true
  const MAX_SLICES = 6
  const TOP = MAX_SLICES - 1
  const ranked = rows
    .filter(row => Number(row.value) > 0)
    .sort((a, b) => Number(b.value) - Number(a.value))
  const total = ranked.reduce((sum, row) => sum + Number(row.value), 0)
  const share = value => (total > 0 ? (Number(value) / total * 100).toFixed(1) : '0.0')
  // 品牌饼图超出 6 项才合并；直播间饼图始终全画
  const merge = !showAll && ranked.length > MAX_SLICES
  const head = merge ? ranked.slice(0, TOP) : ranked
  const tail = merge ? ranked.slice(TOP) : []
  const items = head.map(row => ({ name: row.name, value: Number(row.value) }))
  if (tail.length) {
    items.push({
      name: t('其他'),
      value: tail.reduce((sum, row) => sum + Number(row.value), 0),
      others: tail.map(row => ({ name: row.name, value: Number(row.value), share: share(row.value) }))
    })
  }
  const colorOf = typeof options.color === 'function' ? options.color : null
  const data = items.map((item, index) => ({
    name: item.name,
    value: item.value,
    itemStyle: { color: colorOf ? colorOf(item.name, index) : SPLIT_COLORS[index % SPLIT_COLORS.length] }
  }))
  const othersByName = new Map(items.filter(item => item.others).map(item => [item.name, item.others]))
  return {
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: params => {
        const detail = othersByName.get(params.name)
        const title = `<b>${params.name}</b><br/>${formatValue(params.value)} · ${share(params.value)}%`
        if (!detail || !detail.length) return title
        // 「其他」里有哪些品牌全部列出来，不再截断，避免出现「还有 N 个」这种看不懂的话
        const lines = detail.map(item => `${item.name} ${formatValue(item.value)} · ${item.share}%`)
        return `${title}<br/><span style="color:#98a2b3">${t('包含')}：</span><br/>${lines.join('<br/>')}`
      }
    },
    legend: compact
      ? {
          type: 'scroll', bottom: 0, itemWidth: 8, itemHeight: 8, itemGap: 6,
          selectedMode: false,
          textStyle: { fontSize: 11 }, pageIconSize: 8, pageTextStyle: { fontSize: 10 }
        }
      : { type: 'scroll', bottom: 0, selectedMode: false },
    graphic: data.length ? [] : [{ type: 'text', left: 'center', top: 'middle', style: { text: t('暂无数量'), fill: '#98a2b3', fontSize: 12 } }],
    series: [{
      type: 'pie',
      selectedMode: false,
      legendHoverLink: false,
      radius: compact ? ['38%', '62%'] : ['34%', '52%'],
      center: compact ? ['50%', '42%'] : ['50%', '44%'],
      label: { show: !compact && data.length > 0, formatter: '{b}\n{d}%', fontSize: 11, lineHeight: 14 },
      labelLine: { show: !compact && data.length > 0, length: 8, length2: 8 },
      itemStyle: { borderColor: '#fff', borderWidth: 2 },
      data
    }]
  }
}
function renderSplits() {
  const amount = mixMeasure.value === 'amount'
  const pick = (row, qtyKey, amountKey) => amount ? (Number(row[amountKey]) || 0) : (Number(row[qtyKey]) || 0)
  const format = amount ? moneyText : formatQty
  keep(null, splitUnstockedEl.value)?.setOption(splitPie(brandSplit.value.map(row => ({ name: row.name, value: pick(row, 'unstocked', 'unstockedAmount') })), { format }), true)
  keep(null, splitStockedEl.value)?.setOption(splitPie(brandSplit.value.map(row => ({ name: row.name, value: pick(row, 'stocked', 'stockedAmount') })), { format }), true)
  keep(null, splitSoldEl.value)?.setOption(splitPie(brandSplit.value.map(row => ({ name: row.name, value: pick(row, 'sold', 'soldAmount') })), { format }), true)
}
async function loadBrandSplit() {
  const token = ++splitToken
  const targets = shownRooms.value
  if (!singleCategory.value || !targets.length) {
    brandSplit.value = []
    roomBrandSplit.value = []
    return
  }
  splitLoading.value = true
  try {
    const response = await warehouseProductBrandSplit({
      warehouseIds: targets.map(room => room.id).join(','),
      byWarehouse: true,
      itemCategory: categoryQuery(),
      itemBrand: selectedBrandIds.value.length ? selectedBrandIds.value : undefined,
      ...soldRangeParams()
    })
    if (token !== splitToken) return
    const rows = (response?.data || []).map(row => ({
      warehouseId: row.warehouseId,
      name: row.brandName,
      unstocked: Number(row.unstocked) || 0,
      stocked: Number(row.stocked) || 0,
      sold: Number(row.sold) || 0,
      unstockedAmount: Number(row.unstockedAmount) || 0,
      stockedAmount: Number(row.stockedAmount) || 0,
      soldAmount: Number(row.soldAmount) || 0
    }))
    roomBrandSplit.value = rows
    const merged = new Map()
    for (const row of rows) {
      const key = String(row.name || '').toLowerCase()
      const item = merged.get(key) || { name: row.name, unstocked: 0, stocked: 0, sold: 0, unstockedAmount: 0, stockedAmount: 0, soldAmount: 0 }
      item.unstocked += row.unstocked
      item.stocked += row.stocked
      item.sold += row.sold
      item.unstockedAmount += row.unstockedAmount
      item.stockedAmount += row.stockedAmount
      item.soldAmount += row.soldAmount
      merged.set(key, item)
    }
    brandSplit.value = [...merged.values()]
    await nextTick()
    renderSplits()
  } catch (_) {
    if (token === splitToken) {
      brandSplit.value = []
      roomBrandSplit.value = []
    }
  } finally {
    if (token === splitToken) splitLoading.value = false
  }
}
function render() {
  if (mixMeasure.value === 'amount' && !amountModeReady.value) {
    emptyChart(mixEl.value, t('没有价格权限'))
  } else {
    keep(null, mixEl.value)?.setOption(pieOption({
      unstockedCost: totalUnstockedCost.value,
      stockedCost: totalStockedCost.value,
      soldAmount: totalSoldAmount.value,
      unstocked: totals.value.unstocked,
      stocked: totals.value.stocked,
      sold: totals.value.sold
    }, false, mixMeasure.value), true)
  }
  const compareKey = compareField(compareSort.value)
  const compareOrdered = compareSort.value === 'default'
    ? shownRooms.value
    : [...shownRooms.value]
      .map((room, index) => {
        const height = statusValue(room, 'unstocked', compareMeasure.value)
          + statusValue(room, 'stocked', compareMeasure.value)
          + statusValue(room, 'sold', compareMeasure.value)
        return { room, index, height }
      })
      .sort((a, b) => (Number(b.room[compareKey]) || 0) - (Number(a.room[compareKey]) || 0)
        || b.height - a.height
        || a.index - b.index)
      .map(item => item.room)
  if (compareMeasure.value === 'amount' && !amountModeReady.value) {
    emptyChart(compareEl.value, t('没有价格权限'))
  } else {
    const compareFormat = compareMeasure.value === 'amount' ? moneyText : formatQty
    keep(null, compareEl.value)?.setOption({
      tooltip: { trigger: 'axis', valueFormatter: value => compareFormat(value) },
      legend: { data: [t('未入库'), t('已入库'), t('已售出')], top: 12, selectedMode: false },
      grid: { left: 48, right: 16, top: 52, bottom: 24 },
      xAxis: { type: 'category', data: compareOrdered.map(room => room.name) },
      yAxis: { type: 'value' },
      series: ['unstocked', 'stocked', 'sold'].map(key => ({
        name: t(key === 'unstocked' ? '未入库' : key === 'stocked' ? '已入库' : '已售出'),
        type: 'bar', stack: 'rooms', data: compareOrdered.map(room => statusValue(room, key, compareMeasure.value)),
        markLine: key === 'unstocked' ? axisLineAtZero(true) : undefined,
        itemStyle: { color: paint(key), borderRadius: 0 }
      }))
    }, true)
  }
  const ranked = [...shownRooms.value].sort((a, b) => b.sold - a.sold)
  rankBar(rankEl.value, ranked.map(room => ({ name: room.name, value: room.sold })), ['#6AA4FF', '#5C9BFF', '#F3A8D0'], value => formatQty(value), orient.value.rank === 'v')
  const rated = [...shownRooms.value].sort((a, b) => (sellRate(b) || -1) - (sellRate(a) || -1))
  rankBar(rateRankEl.value, rated.map(room => ({ name: room.name, value: sellRate(room) || 0 })), ['#7FE3EE', '#3ED6E6', '#1298B0'], value => `${Number(value || 0).toFixed(1)}%`, orient.value.rateRank === 'v')
  const mode = focusId.value === 'profit' ? profitMode.value : 'sold'
  renderProfit(mode)
  if (!shownRooms.value.some(room => room.costVisible)) emptyChart(costEl.value, t('没有价格权限'))
  else {
    const costed = [...shownRooms.value].sort((a, b) => (b.stockedCost || 0) - (a.stockedCost || 0))
    rankBar(costEl.value, costed.map(room => ({ name: room.name, value: room.stockedCost || 0 })), ['#A9C6FF', '#5C9BFF', '#2459C0'], moneyText, orient.value.cost === 'v')
  }
  if (focusId.value === 'mix') {
    shownRooms.value.forEach(room => {
      const el = pieEls.get(room.id)
      if (el) keep(null, el)?.setOption(pieOption(room, true, mixMeasure.value), true)
      if (singleCategory.value) {
        const brandEl = brandPieEls.get(room.id)
        if (brandEl) {
          keep(null, brandEl)?.setOption(splitPie(roomBrandRows(room.id), {
            compact: true,
            format: mixMeasure.value === 'amount' ? moneyText : formatQty
          }), true)
        }
      }
    })
    if (showMixCategoryPie.value) {
      keep(null, mixCategoryEl.value)?.setOption(splitPie(mixCategoryRows.value, {
        format: mixMeasure.value === 'amount' ? moneyText : formatQty
      }), true)
    }
    if (enlargedRoom.value) {
      keep(null, roomFocusStatusEl.value)?.setOption(pieOption(enlargedRoom.value, false, mixMeasure.value), true)
      if (singleCategory.value) {
        keep(null, roomFocusBrandEl.value)?.setOption(splitPie(roomBrandRows(enlargedRoom.value.id), {
          format: mixMeasure.value === 'amount' ? moneyText : formatQty
        }), true)
      }
    } else if (singleCategory.value) {
      renderSplits()
    }
  }
  const PRICE_BANDS = [
    { id: 'lt1000', label: t('$1,000 以下') },
    { id: '1000_2000', label: t('$1,000 – $2,000') },
    { id: '2000_5000', label: t('$2,000 – $5,000') },
    { id: 'gte5000', label: t('$5,000 及以上') }
  ]
  const priceSeries = map => ['unstocked', 'stocked', 'sold'].map(key => ({
    name: t(key === 'unstocked' ? '未入库' : key === 'stocked' ? '已入库' : '已售出'),
    type: 'bar',
    data: PRICE_BANDS.map(band => Number(map.get(band.id)?.[key]) || 0),
    itemStyle: { color: paint(key), borderRadius: 0 }
  }))
  const priceMap = new Map((priceBands.value || []).map(row => [row.band, row]))
  keep(null, priceEl.value)?.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: [t('未入库'), t('已入库'), t('已售出')], top: 12, selectedMode: false },
    grid: { left: 48, right: 16, top: 52, bottom: 24 },
    xAxis: { type: 'category', data: PRICE_BANDS.map(band => band.label) },
    yAxis: { type: 'value' },
    series: priceSeries(priceMap)
  }, true)
  // 放大时：每个命中的直播间各画一张同口径的小图
  if (focusId.value === 'price') {
    // 子图很窄，标签拆成两行，避免 ECharts 自动隔一个藏一个
    const bandLabels = [
      t('$1,000\n以下'),
      t('$1,000\n– $2,000'),
      t('$2,000\n– $5,000'),
      t('$5,000\n及以上')
    ]
    for (const room of priceRoomCharts.value) {
      const el = priceRoomEls.get(room.id)
      if (!el) continue
      const map = new Map(room.rows.map(row => [row.band, row]))
      keep(null, el)?.setOption({
        tooltip: { trigger: 'axis' },
        grid: { left: 38, right: 10, top: 14, bottom: 44 },
        xAxis: {
          type: 'category',
          data: bandLabels,
          axisTick: { alignWithLabel: true, interval: 0 },
          axisLine: { lineStyle: { color: '#d7e2f2' } },
          axisLabel: { interval: 0, fontSize: 10, lineHeight: 12, margin: 4, hideOverlap: false },
          splitLine: { show: true, interval: 0, lineStyle: { color: '#e7edf6', type: 'dashed' } },
          // 交替底色：相邻价位不同底色，空柱子的位置也能看出属于哪一档
          splitArea: { show: true, interval: 0, areaStyle: { color: ['#fbfcfe', '#f4f7fc'] } }
        },
        yAxis: { type: 'value', axisLabel: { fontSize: 10 }, minInterval: 1, splitLine: { lineStyle: { color: '#eef2f6' } } },
        series: priceSeries(map).map(series => ({
          ...series,
          barGap: '10%',
          barCategoryGap: '42%'
        }))
      }, true)
    }
  }
  // 三张按直播间的饼图：8 间全画不合并，统一用固定配色
  if (rankPieRows.value.length) {
    keep(null, rankPieEl.value)?.setOption(splitPie(rankPieRows.value, { all: true, color: name => roomColor(name) }), true)
  }
  if (profitPieRows.value.length) {
    keep(null, profitPieEl.value)?.setOption(splitPie(profitPieRows.value, { all: true, color: name => roomColor(name) }), true)
  }
  if (rateRankPieRows.value.length) {
    // 这里的值是售罄率百分比，不是件数，tooltip 要按百分比显示并标明原值
    keep(null, rateRankPieEl.value)?.setOption(splitPie(rateRankPieRows.value, {
      all: true,
      color: name => roomColor(name),
      format: value => `${Number(value || 0).toFixed(1)}%`
    }), true)
  }
  if (costPieRows.value.length) {
    keep(null, costPieEl.value)?.setOption(splitPie(costPieRows.value, { all: true, format: moneyText, color: name => roomColor(name) }), true)
  }
  nextTick(() => charts.forEach(chart => chart.resize()))
}
function renderProfit(mode) {
  const rooms = shownRooms.value
  if (!rooms.some(room => room.pricesVisible)) {
    emptyChart(profitEl.value, t('没有价格权限'))
    return
  }
  const keys = profitParts(mode)
  // 收回后的缩略图只算「已售出」，按比例画每根都是 100%，没有比较意义，
  // 所以只有展开时才按比例，收回一律按金额。
  const percent = focusId.value === 'profit' && profitView.value === 'percent' && keys.length > 1
  const activeSort = keys.includes(profitSortBy.value) ? profitSortBy.value : keys[0]
  const sortValue = room => percent
    ? (profitTotal(room, mode) > 0 ? Number(room[activeSort] || 0) / profitTotal(room, mode) : -1)
    : profitTotal(room, mode)
  const ranked = [...rooms].sort((a, b) => sortValue(b) - sortValue(a)).reverse()
  const names = { soldProfit: t('已售出'), stockedProfit: t('已入库'), unstockedProfit: t('未入库') }
  const keyColors = { soldProfit: ['#F6B4D8', '#E989C8', '#D46EAE'], stockedProfit: ['#A9C6FF', '#5C9BFF', '#2459C0'], unstockedProfit: ['#7FE3EE', '#3ED6E6', '#1298B0'] }
  const vertical = orient.value.profit === 'v'
  const shown = vertical ? [...ranked].reverse() : ranked
  const percentValue = (room, key) => {
    const total = profitTotal(room, mode)
    return total > 0 ? Number(room[key] || 0) / total * 100 : 0
  }
  const valueAxis = percent ? { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } } : { type: 'value' }
  const sortKey = percent ? activeSort : ''
  const labelOf = key => (sortKey && key === sortKey
    ? `<b style="color:#d92d20">${names[key]}</b><b style="color:#d92d20"> ${t('（排序依据）')}</b>`
    : names[key])
  keep(null, profitEl.value)?.setOption({
    tooltip: {
      trigger: 'axis',
      formatter: params => {
        const list = Array.isArray(params) ? params : [params]
        const room = ranked.find(item => item.name === list[0]?.name)
        if (!room) return list[0]?.name || ''
        const total = profitTotal(room, mode)
        const single = keys.length === 1
        const lines = keys.map(key => {
          const value = Number(room[key] || 0)
          if (single) return `${labelOf(key)} ${moneyText(value)}`
          const share = total > 0 ? `${(value / total * 100).toFixed(1)}%` : '--'
          return `${labelOf(key)} ${moneyText(value)}（${share}）`
        })
        if (!single) lines.push(`${t('合计')} ${moneyText(total)}`)
        return [`${list[0]?.name || ''}`, ...lines].join('<br/>')
      }
    },
    legend: keys.length > 1 ? { top: 8, data: keys.map(key => names[key]), selectedMode: false } : undefined,
    grid: vertical
      ? { left: 56, right: 20, top: keys.length > 1 ? 48 : 28, bottom: 48 }
      : { left: 72, right: 24, top: keys.length > 1 ? 42 : 28, bottom: 24 },
    xAxis: vertical
      ? { type: 'category', data: shown.map(room => room.name), axisLabel: { interval: 0, rotate: shown.length > 6 ? 30 : 0 } }
      : valueAxis,
    yAxis: vertical
      ? valueAxis
      : { type: 'category', data: shown.map(room => room.name) },
    series: keys.map(key => ({
      name: names[key], type: 'bar', stack: 'profit',
      barMaxWidth: vertical ? 26 : 22,
      itemStyle: { color: gradient(keyColors[key], null, vertical) },
      markLine: keys.indexOf(key) === 0 ? axisLineAtZero(vertical) : undefined,
      data: shown.map(room => percent ? percentValue(room, key) : Number(room[key] || 0))
    }))
  }, true)
}
function matchRoom(nodes, name) {
  const wanted = name.trim().toLowerCase()
  const named = nodes.filter(node => String(node.roomName || node.warehouseName || '').trim().toLowerCase() === wanted)
  return named.find(node => String(node.rootWarehouseName || '').toUpperCase().includes('DTLA') && Number(node.warehouseLevel) === 2)
    || named.find(node => Number(node.warehouseLevel) === 2)
    || named[0]
}
async function load() {
  loading.value = true
  try {
    if (!wmsStore.itemCategoryTreeList.length) await wmsStore.getItemCategoryTreeList()
    if (!wmsStore.itemBrandList.length) await wmsStore.getItemBrandList()
    const response = await warehouseOptions({})
    const nodes = response.data || []
    const found = []
    const missing = []
    ROOM_NAMES.forEach(name => {
      const node = matchRoom(nodes, name)
      if (node) found.push(node)
      else missing.push(name)
    })
    missingNames.value = missing
    const ids = found.map(node => node.id)
    const snapshotResponse = await warehouseProductRoomSnapshots({
      warehouseIds: ids.join(','),
      itemCategory: categoryQuery(),
      itemBrand: selectedBrandIds.value,
      ...soldRangeParams()
    })
    const snapshotMap = new Map()
    for (const item of snapshotResponse.data || []) {
      snapshotMap.set(String(item.warehouseId), item)
    }
    const amount = value => {
      const number = Number(value)
      return Number.isFinite(number) ? number : 0
    }
    const summaries = found.map(node => {
      const snap = snapshotMap.get(String(node.id)) || {}
      return {
        id: node.id,
        name: node.roomName || snap.roomName || node.warehouseName,
        unstocked: amount(snap.unstocked),
        stocked: amount(snap.stocked),
        sold: amount(snap.sold),
        costVisible: snap.costVisible === true,
        pricesVisible: snap.pricesVisible === true,
        unstockedCost: amount(snap.unstockedCost),
        stockedCost: amount(snap.stockedCost),
        soldCost: amount(snap.soldCost),
        unstockedProfit: amount(snap.unstockedProfit),
        stockedProfit: amount(snap.stockedProfit),
        soldProfit: amount(snap.soldProfit),
        soldAmount: amount(snap.soldAmount)
      }
    })
    rooms.value = summaries
    const available = new Set(summaries.map(room => room.id))
    if (roomIds.value.length) roomIds.value = roomIds.value.filter(id => available.has(id))
    syncEnlargedRoom()
    const targets = roomIds.value.length ? summaries.filter(room => roomIds.value.includes(room.id)) : summaries
    await Promise.all([
      loadBrandCounts(targets),
      loadCategorySplit(targets),
      loadPriceBands(targets),
      singleCategory.value ? loadBrandSplit() : Promise.resolve()
    ])
    // 明细表在页面底部，滚动到附近再加载；已滚到附近则马上按当前筛选重查
    detailPage.value = 1
    if (detailVisible.value) await loadDetails()
    else detailPending.value = true
    await nextTick()
    render()
  } catch (error) {
    proxy?.$modal?.msgError(error?.message || t('加载失败'))
  } finally {
    loading.value = false
  }
}
let categoryChangeTimer = 0
async function onCategoryChange() {
  await loadCategoryBrands()
  const keys = new Set(brandOptions.value.map(brand => brand.key))
  const next = brandIds.value.filter(key => keys.has(key))
  if (next.length !== brandIds.value.length) brandIds.value = next
  window.clearTimeout(categoryChangeTimer)
  categoryChangeTimer = window.setTimeout(() => { load() }, 220)
}
function onResize() { charts.forEach(chart => chart.resize()) }

watch(profitMode, async () => { await nextTick(); render() })
watch(profitView, async () => { await nextTick(); render() })
watch(profitSortBy, async () => { await nextTick(); render() })
watch(compareSort, async () => { await nextTick(); render() })
watch(mixMeasure, async () => { await nextTick(); render(); renderSplits() })
watch(enlargedRoomId, async () => {
  await nextTick()
  render()
  await nextTick()
  if (!enlargedRoomId.value && singleCategory.value) renderSplits()
})
watch(compareMeasure, async () => { await nextTick(); render() })
/** 放大时直播间子图是后挂载的，等 DOM 就绪后再画一次，避免空白。 */
watch(priceRoomCharts, async () => { await nextTick(); render() }, { deep: true })
watch(orient, async () => { await nextTick(); render() }, { deep: true })
watch([roomIds, focusId, categoryIds, brandIds], async () => {
  syncEnlargedRoom()
  await nextTick()
  render()
  if (focusId.value === 'mix' && singleCategory.value) await loadBrandSplit()
  else splitToken += 1
}, { deep: true })
watch([roomIds, categoryIds, brandIds], () => {
  detailPage.value = 1
  if (detailVisible.value) loadDetails()
  else detailPending.value = true
}, { deep: true })
const lastSyncAt = ref('')
let autoSyncTimer = null
const AUTO_SYNC_MS = 5 * 60 * 1000
/** 同步时间统一按美西时间显示，带年月日时分；中英切换由模板里的 t() 负责。 */
function pacificNow() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(new Date())
  const pick = type => parts.find(part => part.type === type)?.value || ''
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`
}
function stampSync() {
  lastSyncAt.value = pacificNow()
}
async function refreshNow() {
  await load()
  stampSync()
  proxy?.$modal?.msgSuccess(t('已拉取最新数据'))
}
onMounted(async () => {
  window.addEventListener('resize', onResize)
  if (pickedCategoryIds.value.length) await loadCategoryBrands()
  await load()
  stampSync()
  observeDetailBlock()
  autoSyncTimer = window.setInterval(() => {
    load().then(stampSync)
  }, AUTO_SYNC_MS)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  if (autoSyncTimer) window.clearInterval(autoSyncTimer)
  if (categoryChangeTimer) window.clearTimeout(categoryChangeTimer)
  if (detailObserver) detailObserver.disconnect()
  charts.forEach(chart => chart.dispose())
})
</script>

<style scoped>
.live-rooms { display: flex; flex-direction: column; gap: 16px; }
.live-rooms :deep(.el-card) { overflow: visible; border: 1px solid #ebeef5; border-radius: 4px; box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1); }
.live-rooms__head, .room header, .chart header { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.live-rooms__head { padding-bottom: 16px; margin-bottom: 16px; border-bottom: 1px solid #eef2f6; }
.live-rooms__actions { display: inline-flex; align-items: center; gap: 8px; flex: none; }
.live-rooms__sync {
  display: inline-flex; align-items: center; gap: 4px; margin-right: 4px;
  color: #98a2b3; font-size: 12px; white-space: nowrap;
}
.live-rooms__sync em { font-style: normal; color: #b0b8c4; }
.live-rooms__dot {
  width: 6px; height: 6px; border-radius: 50%; background: #22c55e; flex: none;
  animation: live-rooms-pulse 2s ease-in-out infinite;
}
@keyframes live-rooms-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
.live-rooms__title { display: flex; align-items: center; gap: 12px; min-width: 0; }
.live-rooms__logo {
  width: 44px; height: 44px; border-radius: 12px; flex: none;
  display: inline-flex; align-items: center; justify-content: center; color: #fff;
  background: #2f6fe0;
}
.live-rooms__head h2 { margin: 0; font-size: 22px; line-height: 28px; font-weight: 700; color: #2f6fe0; }
.live-rooms__head p { margin: 2px 0 0; font-size: 13px; line-height: 18px; color: #98a2b3; }
.live-rooms__filters {
  display: flex; flex-wrap: wrap; align-items: end; gap: 12px 16px;
  padding: 14px 16px; background: #f7f9fc; border-radius: 10px;
  overflow: visible;
}
.detail-block .live-rooms__filters {
  margin: 0 0 12px;
}
.live-rooms__filters > .filter-field { flex: 0 0 220px; max-width: 220px; }
.live-rooms__filters > .filter-field.is-category { flex: 0 0 220px; max-width: 220px; }
.live-rooms__filters > .filter-field.is-category.has-tree { flex: 1 1 420px; min-width: 360px; max-width: 480px; }
.filter-pair { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; min-width: 0; align-items: center; }
.is-category.has-tree .filter-pair { grid-template-columns: 148px minmax(0, 1fr); }
.filter-pair :deep(.el-select),
.filter-pair :deep(.el-tree-select) { width: 100%; min-width: 0; }
.live-rooms__filters > .filter-field.is-range { flex: 0 1 330px; max-width: 360px; }
.live-rooms__filters .filter-field {
  display: grid; grid-template-rows: 26px auto; row-gap: 6px;
  min-width: 0; color: #667085; font-size: 13px;
}
.filter-name-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; height: 26px; }
.filter-head { display: flex; align-items: center; gap: 4px; height: 26px; }
.filter-switch {
  display: inline-flex; align-items: center; gap: 4px; flex: none;
  padding: 1px 8px; border-radius: 999px; cursor: pointer;
  border: 1px solid #d7e2f2; background: #fff; color: #667085;
  font-size: 12px; line-height: 18px;
}
.filter-switch.is-on { border-color: #2f6fe0; background: #eef4ff; color: #2f6fe0; font-weight: 600; }
.filter-range :deep(.el-date-editor) { width: 100%; min-width: 0; }
.live-rooms__filters .filter-field:nth-child(4) { grid-column: auto; }
.filter-name { display: inline-flex; align-items: center; gap: 4px; width: fit-content; cursor: help; }
.filter-tip {
  width: 14px; height: 14px; border-radius: 50%; border: 1px solid #c5d0e0; color: #7b8798;
  font-size: 10px; font-style: normal; line-height: 12px; text-align: center;
}
.live-rooms__filters :deep(.el-select) { width: 100%; min-width: 0; }
.live-rooms__filters :deep(.el-tree-select) { width: 100%; min-width: 0; }
.live-rooms__filters :deep(.el-select .el-input),
.live-rooms__filters :deep(.el-tree-select .el-input) { height: 32px; }
.live-rooms__filters :deep(.el-select .el-input__wrapper),
.live-rooms__filters :deep(.el-tree-select .el-input__wrapper) { height: 32px; }
.live-rooms__filters :deep(.el-select__input) { min-width: 48px; flex: 1; }
.brand-option { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.brand-option__name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.brand-option__count { flex: none; color: #98a2b3; font-size: 12px; }
.live-rooms__filters :deep(.el-select__tags) { flex-wrap: nowrap; align-items: center; max-width: calc(100% - 28px); pointer-events: none; }
.live-rooms__filters :deep(.el-select__tags .el-tag__close) { pointer-events: auto; }
.live-rooms__filters :deep(.el-select__tags > span) { min-width: 0; max-width: 100%; display: flex; align-items: center; overflow: hidden; }
.live-rooms__filters :deep(.el-select__tags > span > .el-tag) { min-width: 0; max-width: 100%; }
.live-rooms__filters :deep(.el-select__tags .el-tag) { justify-content: flex-start; overflow: hidden; padding: 0 6px; max-width: 100%; }
.live-rooms__filters :deep(.el-select__tags .el-tag > span) { min-width: 0; display: block; overflow: hidden; }
.live-rooms__filters :deep(.el-select__tags .el-tag__content) { min-width: 0; max-width: 100%; }
.live-rooms__filters :deep(.el-select__tags-text) {
  display: block; min-width: 0; max-width: 100%;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  text-align: left; vertical-align: bottom;
}
.live-rooms__filters :deep(.el-input__inner),
.live-rooms__filters :deep(.el-select__placeholder) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.metric-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.metric {
  position: relative;
  display: flex; flex-direction: column; align-items: flex-start; gap: 4px;
  min-height: 132px; padding: 12px 14px 10px 16px; text-align: left; cursor: pointer;
  font: inherit; color: inherit;
  border: 1px solid #e7eef8; border-left-width: 4px; border-radius: 16px;
  box-shadow: 0 10px 24px rgba(47, 90, 160, 0.06);
  transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
}
.metric:hover { transform: translateY(-2px); }
.metric.is-unstocked { border-left-color: #1298b0; background: linear-gradient(160deg, #f2fdfe, #fff 58%, #fbfeff); }
.metric.is-stocked { border-left-color: #2f6fe0; background: linear-gradient(160deg, #f3f7ff, #fff 58%, #fbfdff); }
.metric.is-sold { border-left-color: #e989c8; background: linear-gradient(160deg, #fef6fb, #fff 58%, #fffbfd); }
.metric.is-soldProfit { border-left-color: #8eaddf; background: linear-gradient(160deg, #f7f9ff, #fff 58%, #fff7fb); }
.metric.is-unstockedAmount { border-left-color: #1298b0; background: linear-gradient(160deg, #f2fdfe, #fff 58%, #fbfeff); }
.metric.is-stockedAmount { border-left-color: #2f6fe0; background: linear-gradient(160deg, #f3f7ff, #fff 58%, #fbfdff); }
.metric.is-soldAmount { border-left-color: #e989c8; background: linear-gradient(160deg, #fef6fb, #fff 58%, #fffbfd); }
.metric.is-soldCost { border-left-color: #8eaddf; background: linear-gradient(160deg, #f7f9ff, #fff 58%, #fff7fb); }
.metric.is-unstocked.is-on { background: #f3fcfd; box-shadow: 0 0 0 2px #1298b0, 0 14px 28px rgba(18, 152, 176, 0.18); }
.metric.is-stocked.is-on { background: #f3f7ff; box-shadow: 0 0 0 2px #2f6fe0, 0 14px 28px rgba(47, 111, 224, 0.18); }
.metric.is-sold.is-on { background: #fff5fa; box-shadow: 0 0 0 2px #e989c8, 0 14px 28px rgba(233, 137, 200, 0.22); }
.metric.is-soldProfit.is-on { background: linear-gradient(160deg, #f7f9ff, #fff 58%, #fff7fb); box-shadow: 0 0 0 2px #7aa0e0, 0 14px 28px rgba(90, 130, 210, 0.18); }
.metric.is-unstockedAmount.is-on { background: #f3fcfd; box-shadow: 0 0 0 2px #1298b0, 0 14px 28px rgba(18, 152, 176, 0.18); }
.metric.is-stockedAmount.is-on { background: #f3f7ff; box-shadow: 0 0 0 2px #2f6fe0, 0 14px 28px rgba(47, 111, 224, 0.18); }
.metric.is-soldAmount.is-on { background: #fff5fa; box-shadow: 0 0 0 2px #e989c8, 0 14px 28px rgba(233, 137, 200, 0.22); }
.metric.is-soldCost.is-on { background: linear-gradient(160deg, #f7f9ff, #fff 58%, #fff7fb); box-shadow: 0 0 0 2px #7aa0e0, 0 14px 28px rgba(90, 130, 210, 0.18); }
.metric__watching {
  position: absolute; top: 12px; right: 12px;
  padding: 2px 8px; border-radius: 999px; color: #fff; font-size: 12px; font-weight: 700;
}
.metric.is-unstocked .metric__watching { background: #1298b0; }
.metric.is-stocked .metric__watching { background: #2f6fe0; }
.metric.is-sold .metric__watching { background: #d46eae; }
.metric.is-soldProfit .metric__watching { background: #5c86f6; }
.metric.is-unstockedAmount .metric__watching { background: #1298b0; }
.metric.is-stockedAmount .metric__watching { background: #2f6fe0; }
.metric.is-soldAmount .metric__watching { background: #d46eae; }
.metric.is-soldCost .metric__watching { background: #5c86f6; }
.metric__top {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 12px 4px 8px; border-radius: 999px;
}
.metric__icon { display: inline-flex; align-items: center; justify-content: center; }
.metric__mark { font-size: 14px; font-weight: 700; }
.metric.is-unstocked .metric__top { color: #0e7f96; background: #e7f8fb; }
.metric.is-stocked .metric__top { color: #245dcc; background: #eaf1ff; }
.metric.is-sold .metric__top { color: #c45b96; background: #fdeef6; }
.metric.is-soldProfit .metric__top { color: #3d62b5; background: #eef3ff; }
.metric.is-unstockedAmount .metric__top { color: #0e7f96; background: #e7f8fb; }
.metric.is-stockedAmount .metric__top { color: #245dcc; background: #eaf1ff; }
.metric.is-soldAmount .metric__top { color: #c45b96; background: #fdeef6; }
.metric.is-soldCost .metric__top { color: #3d62b5; background: #eef3ff; }
.metric strong { font-size: 26px; line-height: 1.1; }
.metric.is-unstocked strong { color: #1287a3; }
.metric.is-stocked strong { color: #2f6fe0; }
.metric.is-sold strong { color: #d46eae; }
.metric.is-soldProfit strong,
.metric.is-soldCost strong {
  background: linear-gradient(90deg, #5c86f6, #e989c8);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.metric.is-unstockedAmount strong { color: #1287a3; }
.metric.is-stockedAmount strong { color: #2f6fe0; }
.metric.is-soldAmount strong { color: #d46eae; }
.metric em {
  color: #4b4560; font-style: normal; font-size: 12px; line-height: 1.3;
  max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.metric small { margin-top: auto; border-radius: 999px; padding: 5px 12px; font-size: 15px; font-weight: 700; }
.metric small.is-open { color: #3d62b5; background: #f4f7fb; border: 1px solid #d5e0f0; }
.metric.is-unstocked small.is-close { color: #fff; background: #1298b0; }
.metric.is-stocked small.is-close { color: #fff; background: #2f6fe0; }
.metric.is-sold small.is-close { color: #fff; background: #d46eae; }
.metric.is-soldProfit small.is-close { color: #fff; background: #5c86f6; }
.metric.is-unstockedAmount small.is-close { color: #fff; background: #1298b0; }
.metric.is-stockedAmount small.is-close { color: #fff; background: #2f6fe0; }
.metric.is-soldAmount small.is-close { color: #fff; background: #d46eae; }
.metric.is-soldCost small.is-close { color: #fff; background: #5c86f6; }
.metric-note { margin-top: 12px; padding: 18px 20px 20px; background: #fff; border: 1px solid #e7eef8; border-top-width: 3px; border-radius: 16px; font-size: 16px; }
.metric-note.is-unstocked { border-top-color: #1298b0; }
.metric-note.is-stocked { border-top-color: #2f6fe0; }
.metric-note.is-sold { border-top-color: #e989c8; }
.metric-note.is-soldProfit { border-top-color: #8eaddf; }
.metric-note.is-unstockedAmount { border-top-color: #1298b0; }
.metric-note.is-stockedAmount { border-top-color: #2f6fe0; }
.metric-note.is-soldAmount { border-top-color: #e989c8; }
.metric-note.is-soldCost { border-top-color: #8eaddf; }
.metric-note h3 { margin: 0; font-size: 18px; }
.metric-note p { margin: 12px 0 0; color: #3f3a4d; line-height: 1.75; }
.metric-note b { margin-right: 8px; color: #2f6fe0; }
.menu-tag {
  display: inline-block; margin: 0 4px; padding: 1px 8px; border-radius: 8px;
  background: #eaf1ff; color: #245dcc; font-weight: 700; line-height: 1.7;
  border: 1px solid #c5d7ff; text-decoration: none; vertical-align: baseline;
}
.menu-tag.is-spot { background: #fff; border-style: dashed; }
.metric-note__warn {
  padding: 10px 12px; border-radius: 10px; background: #f4fbff; color: #245dcc;
}
.chart, .room { background: #fff; border: 1px solid #ece7f4; border-radius: 14px; }
.chart, .room { position: relative; overflow: hidden; }
.chart::before, .room::before {
  content: ''; position: absolute; left: 0; right: 0; top: 0; height: 3px;
  background: linear-gradient(90deg, #6aa4ff, #5c9bff, #f3a8d0);
}
.live-rooms__stage { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; align-items: stretch; grid-auto-rows: 1fr; }
.live-rooms__stage.is-focus .chart.is-on { grid-column: 1 / -1; }
.live-rooms__stage.is-focus .chart.is-mini { display: none; }
.chart {
  display: flex; flex-direction: column; height: 100%;
  padding: 12px 12px 8px; background: #fff; border: 1px solid #e7eef8; border-radius: 12px;
}
.chart__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 26px; margin-bottom: 10px; flex: none; }
.chart__plot { flex: none; height: 240px; display: flex; align-items: stretch; }
.chart__plot.has-side { gap: 16px; }
.chart__plot.has-cat { gap: 16px; }
.chart__pie.is-mix-cat { flex: 0 0 32%; min-width: 220px; }
.live-rooms__stage:not(.is-focus) .chart.is-price-band { grid-column: 1 / -1; }
.live-rooms__stage:not(.is-focus) .chart.is-price-band .chart__plot { height: 220px; }
.chart__plot > .chart__canvas { flex: 1 1 auto; min-width: 0; height: 100%; }
.live-rooms__stage.is-focus .chart.is-on .chart__plot { height: 400px; }
.chart__focus {
  border: 0; background: none; padding: 0; cursor: pointer;
  color: #98a2b3; font-size: 12px; font-style: normal;
}
.chart__focus:hover { color: #2f6fe0; }
.chart__tools { display: inline-flex; align-items: center; gap: 10px; margin-left: auto; flex: none; }
.chart__orient { display: inline-flex; border: 1px solid #d7e2f2; border-radius: 8px; overflow: hidden; }
.chart__orient button {
  border: 0; background: #fff; color: #667085; cursor: pointer;
  padding: 2px 8px; font-size: 12px; line-height: 18px;
}
.chart__orient button + button { border-left: 1px solid #d7e2f2; }
.chart__orient button.is-on { background: #eef4ff; color: #2f6fe0; font-weight: 600; }
.chart__name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chart__scope {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
  margin: 0 0 10px; padding: 6px 8px; min-height: 34px; flex: none;
  background: #f7f9fc; border: 1px solid #eef2f8; border-radius: 8px;
  font-size: 12px; line-height: 18px; color: #667085;
}
/** 没有筛选条件时也保留一条同样高的占位，保证六张图的绘图区起点对齐。 */
.chart__scope.is-empty { background: #fbfcfe; border-style: dashed; }
.chart__scope-empty { color: #b0b8c4; }
.chart__scope-item {
  display: inline-flex; align-items: center; gap: 6px; max-width: 100%;
  padding: 2px 8px; border-radius: 6px; background: #fff;
  border: 1px solid #dbe6f7; color: #344054;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.chart__scope-item i { flex: none; font-style: normal; color: #98a2b3; }
.chart__scope-item.is-category { border-color: #cfe0ff; }
.chart__scope-item.is-brandOnly { border-color: #dcd1ff; background: #f8f5ff; color: #4b3a86; }
.chart__scope-item.is-brandOnly i { color: #7a5bd0; }
.chart__scope-item.is-live { border-color: #d8e3f0; background: #f4f6f9; color: #5b6b7f; }
.chart__scope-item.is-live i { color: #8494a7; }
.chart__scope-item.is-range { border-color: #ffe0b2; background: #fff8ef; color: #8a5a17; }
.chart__scope-item.is-range i { color: #b4762a; }
.chart-scope-tip__inner { display: flex; flex-direction: column; gap: 4px; max-width: 340px; line-height: 1.6; }
.chart-scope-tip__inner b { color: #98c1ff; font-weight: 700; }
.chart-scope-tip__inner span { color: #fff; word-break: break-word; white-space: pre-line; }
.split-board { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 12px; margin-bottom: 12px; }
.split-board article { padding: 12px 12px 10px; background: #fff; border: 1px solid #e7eef8; border-radius: 12px; }
.split-board header { font-weight: 700; color: #1d2939; margin-bottom: 4px; }
.split-board p { margin: 6px 0 0; color: #98a2b3; font-size: 12px; line-height: 1.5; }
.split-board__canvas { height: 280px; }
.chart-mix { margin-top: 12px; padding: 14px 16px; border: 1px solid #e7eef8; border-radius: 12px; background: #f7f9ff; }
.chart-mix h3 { margin: 0; font-size: 15px; color: #2f6fe0; }
.chart-mix p { margin: 8px 0 0; color: #667085; line-height: 1.6; }
.chart-mix ul { margin: 10px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; }
.chart-mix li { display: flex; gap: 12px; align-items: baseline; }
.chart-mix strong { flex: none; color: #1d2939; }
.chart-mix span { color: #475467; line-height: 1.5; }
.chart__panel {
  margin: 0 0 14px; padding: 16px 20px 14px;
  background: #f7f9fc; border: 1px solid #e7eef8; border-radius: 12px;
}
.chart__dims { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 16px 44px; }
.chart__dim { display: flex; flex-direction: column; gap: 8px; }
.chart__dim.is-inline { flex-direction: row; align-items: center; gap: 14px; flex-wrap: wrap; }
.chart__inline-hint { color: #667085; font-size: 14px; line-height: 1.6; }
.chart__label { color: #667085; font-size: 14px; font-weight: 600; letter-spacing: 1px; }
.chart__group { display: inline-flex; padding: 3px; gap: 3px; background: #e8eef7; border-radius: 999px; }
.chart__group .chart__pill { border: 0; background: none; border-radius: 999px; padding: 7px 18px; }
.chart__group .chart__pill.is-on { background: #fff; color: #2f6fe0; font-weight: 600; box-shadow: 0 1px 4px rgba(47, 111, 224, 0.28); }
.chart__pill {
  border: 1px solid #d7e2f2; background: #fff; color: #475467; border-radius: 999px;
  padding: 7px 18px; font-size: 14px; cursor: pointer;
}
.chart__pill.is-on { background: #2f6fe0; border-color: #2f6fe0; color: #fff; }
.chart__pill:disabled { opacity: 0.45; cursor: not-allowed; }
.chart__hint { margin: 0; color: #475467; font-size: 14px; line-height: 1.8; }
.chart__foot { display: flex; align-items: flex-start; gap: 16px; margin-top: 14px; padding-top: 12px; border-top: 1px dashed #dfe7f2; }
.chart__more {
  flex: none; border: 1px solid #cfe0ff; background: #fff; border-radius: 999px;
  padding: 6px 16px; color: #2f6fe0; font-size: 14px; font-weight: 600; cursor: pointer;
}
.chart__rules { margin: 10px 0 0; padding-left: 20px; color: #475467; font-size: 14px; line-height: 2; }
.chart__note {
  margin: 0 0 12px; padding: 12px 16px; border-radius: 10px;
  background: #f7f9fc; border: 1px solid #e7eef8;
  color: #475467; font-size: 14px; line-height: 1.8;
}
.chart__side {
  flex: 0 0 248px; align-self: stretch;
  display: flex; flex-direction: column;
  padding: 14px 16px;
  background: #fff;
  border: 1px solid #e7eef8; border-radius: 12px;
  overflow: auto;
}
.chart__side header { display: flex; flex-direction: column; gap: 3px; margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eef2f8; }
.chart__side header span { color: #2f6fe0; font-size: 14px; font-weight: 700; }
.chart__side ol { flex: 1; display: flex; flex-direction: column; justify-content: space-between; margin: 0; padding: 0; list-style: none; }
.chart__side li {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 5px 0; font-size: 13px; color: #475467;
}
.chart__side-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chart__side strong { color: #101828; font-weight: 600; font-variant-numeric: tabular-nums; }
.room__pie { height: 140px; min-height: 140px; }
.chart__pie { flex: 0 0 34%; min-width: 200px; display: flex; flex-direction: column; }
.chart__pie header { flex: none; margin-bottom: 4px; color: #2f6fe0; font-size: 13px; font-weight: 700; }
.chart__pie-canvas { flex: 1 1 auto; min-height: 200px; }
.chart__side.is-mix { flex: 0 0 260px; }
.chart__side-head { display: grid; grid-template-columns: 1.2fr repeat(3, 1fr); gap: 6px; padding-bottom: 6px; border-bottom: 1px dashed #e2e9f4; }
.chart__side-head em { color: #98a2b3; font-style: normal; font-size: 11px; text-align: right; }
.chart__side.is-mix ol { flex: 1; }
.chart__side.is-mix li { display: grid; grid-template-columns: 1.2fr repeat(3, 1fr); gap: 6px; }
.chart__side.is-mix li em { color: #475467; font-style: normal; font-size: 13px; text-align: right; font-variant-numeric: tabular-nums; }
.room-focus {
  margin-top: 12px; padding: 16px 18px 14px;
  background: #fff; border: 1px solid #e7eef8; border-radius: 12px;
}
.room-focus > header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 12px; }
.room-focus > header p { margin: 6px 0 0; color: #667085; font-size: 13px; line-height: 1.6; }
.room-focus__plots { display: grid; grid-template-columns: 1fr; gap: 12px; height: 320px; }
.room-focus__plots.has-brand { grid-template-columns: 1fr 1fr; }
.room-focus__plots article { min-width: 0; display: flex; flex-direction: column; }
.room-focus__plots header { color: #2f6fe0; font-size: 13px; font-weight: 700; margin-bottom: 4px; }
.room-focus__canvas { flex: 1; min-height: 260px; }
.room-focus ul { display: flex; gap: 24px; margin: 8px 0 0; padding: 0; list-style: none; color: #475467; font-size: 13px; }
.room-focus ul i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }
.live-rooms__cards-wrap { margin-top: 12px; }
.room-toolbar {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  margin-bottom: 10px; color: #667085; font-size: 13px;
}
.room-toolbar__copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.room-toolbar__copy strong { color: #1d2939; font-size: 14px; }
.room-toolbar__copy span { color: #667085; font-size: 12px; line-height: 18px; }
.room__zoom {
  display: inline-flex; align-items: center; justify-content: center;
  gap: 6px; flex: none; height: 28px; padding: 0 12px; border-radius: 999px;
  border: 1px solid #c5d7ff; background: #eef4ff; color: #2f6fe0;
  font: 600 12px/1 inherit; white-space: nowrap; cursor: pointer;
}
.room__zoom :deep(.el-icon),
.room__zoom :deep(i.el-icon) {
  width: 14px; height: 14px; margin: 0; flex: none;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 14px; line-height: 1; border-radius: 0; background: none;
}
.room__zoom :deep(.el-icon svg) { display: block; width: 14px; height: 14px; }
.room__zoom span { display: block; line-height: 14px; }
.room__zoom:hover { background: #dbe7ff; border-color: #2f6fe0; }
.room__zoom.is-on { background: #2f6fe0; border-color: #2f6fe0; color: #fff; }
.live-rooms__cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.room__plots { display: grid; grid-template-columns: 1fr; gap: 4px; }
.room.has-brand .room__plots { grid-template-columns: 1fr 1fr; }
.room__status, .room__brand { min-width: 0; }
.room__status small, .room__brand small {
  display: block; text-align: center; color: #98a2b3; font-size: 11px; line-height: 16px;
}
.detail-block__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 12px; }
.detail-block__head h3 { margin: 0; font-size: 16px; font-weight: 700; color: #2f6fe0; }
.detail-block__head p { margin: 4px 0 0; max-width: 760px; color: #98a2b3; font-size: 12px; line-height: 1.6; }
.detail-block__count { flex: none; color: #667085; font-size: 13px; }
.detail-block__title { min-width: 0; }
.detail-block__tools { display: flex; align-items: center; gap: 10px; flex: none; }
.detail-block__sort { width: 148px; }
/* 排序下拉里的每一项：左边名字，右边小问号，悬停解释这一项按什么排 */
.sort-option { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.sort-option__label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sort-option__tip {
  flex: none; width: 15px; height: 15px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: #eef2f6; color: #98a2b3;
  font-size: 10px; font-style: normal; line-height: 1;
  cursor: help; user-select: none;
}
.sort-option__tip:hover { background: #2f6fe0; color: #fff; }.detail-block__order { width: 92px; }
.detail-block__reset { margin-left: 2px; }
.detail-block__resethover { display: inline-flex; }
.detail-block__item {
  display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: #101828; font-weight: 600; line-height: 1.4;
}
/* 价格区间放大后的各直播间子图 */
.price-room-board { margin-top: 14px; }
.price-room-board__head h3 { margin: 0; color: #1d2939; font-size: 14px; font-weight: 700; }
.price-room-board__grid {
  display: grid; gap: 12px; margin-top: 12px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
@media (max-width: 1400px) {
  .price-room-board__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 1100px) {
  .price-room-board__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
.price-room-chart {
  padding: 10px 12px 6px; border-radius: 10px;
  background: #fff; border: 1px solid #eef2f6;
}
.price-room-chart > header { display: flex; align-items: center; gap: 6px; }
.price-room-chart__dot { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.price-room-chart__name { color: #344054; font-size: 12px; font-weight: 600; }
.price-room-chart__canvas { height: 200px; margin-top: 4px; }
/* 商品名 + 缩略图同一格：图片固定 40×40，名字过长省略 */
.detail-block__item-cell { display: flex; align-items: center; gap: 8px; min-width: 0; }
.detail-block__item-cell .detail-block__item { min-width: 0; }
.detail-block__thumb {
  flex: none; width: 40px; height: 40px; border-radius: 4px;
  background: #f2f4f7; border: 1px solid #eef2f6;
  display: flex; align-items: center; justify-content: center; overflow: hidden;
  cursor: zoom-in;
}
.detail-block__thumb.is-empty { cursor: default; }
.detail-block__thumb-empty { color: #98a2b3; font-size: 11px; }
.detail-block__sku {
  display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: #98a2b3; font-size: 12px; line-height: 1.4;
}
.detail-block__table :deep(.el-table__header th) { background: #f7f9fc; color: #667085; font-weight: 600; }
.detail-block__profit-neg { color: #d92d20; }
.detail-block__foot { display: flex; justify-content: flex-end; margin-top: 12px; }
.detail-block__table :deep(.sku-highlight-row > td) { background: #fffbe6 !important; }
.detail-block__table :deep(.sku-highlight-row .detail-block__sku) { color: #b45309; font-weight: 700; }
/* 直播间色块：整块填充该直播间的固定配色，颜色与饼图完全一致 */
.room-chip {
  display: inline-block; padding: 2px 10px; border-radius: 4px;
  background: var(--room-color); color: #fff;
  font-size: 12px; font-weight: 600; line-height: 1.6; white-space: nowrap;
}
.live-rooms__filters > .filter-field.is-sku { flex: 0 1 190px; min-width: 160px; max-width: 200px; }
.room { padding: 12px; text-align: left; }
.room.is-on { border-color: #b9d0ff; box-shadow: 0 8px 24px rgba(47, 111, 224, 0.16); background: linear-gradient(180deg, #f5f8ff, #fff); }
.room ul, .room-focus ul { margin: 0; padding: 0; list-style: none; color: #344054; }
.room li { display: flex; align-items: center; gap: 8px; margin-top: 6px; }
.room ul i, .room-focus ul i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex: none; }
.room ul i.is-unstocked, .room-focus ul i.is-unstocked { background: linear-gradient(135deg, #3ed6e6, #1298b0); }
.room ul i.is-stocked, .room-focus ul i.is-stocked { background: linear-gradient(135deg, #5c9bff, #2f6fe0); }
.room ul i.is-sold, .room-focus ul i.is-sold { background: linear-gradient(135deg, #e989c8, #f6b4d8); }
@media (max-width: 1100px) {
  .metric-grid, .live-rooms__stage, .live-rooms__cards { grid-template-columns: 1fr 1fr; }
  .metric-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
<style>
.live-room-filter-popper { z-index: 4000 !important; }
/* 排序项的说明气泡：在弹层外，用普通浅色样式，避免跟深色图表气泡混在一起 */
.sort-option-tip {
  max-width: 300px;
  padding: 10px 12px !important;
  border-radius: 8px !important;
  background: #1d2939 !important;
  border: none !important;
}
.sort-option-tip__inner { display: flex; flex-direction: column; gap: 4px; line-height: 1.6; }
.sort-option-tip__inner b { color: #98c1ff; font-weight: 700; }
.sort-option-tip__inner span { color: #fff; }
.sort-option-tip__inner em { color: #98a2b3; font-style: normal; font-size: 11px; }
.live-room-range-popper { z-index: 4000 !important; }
.live-room-range-popper .el-date-range-picker.has-sidebar {
  width: 756px !important;
}
.live-room-range-popper .el-picker-panel__body {
  position: relative;
  width: 646px;
  min-width: 513px;
  max-width: 646px;
  overflow: hidden;
}
.live-room-range-popper .el-picker-panel__shortcut:nth-last-child(2) {
  margin-top: 8px;
  padding-top: 10px;
  border-top: 1px dashed #d7e2f2;
}
.live-room-range-popper.is-range-explain .el-picker-panel__shortcut:nth-last-child(2),
.live-room-range-popper.is-range-logic .el-picker-panel__shortcut:last-child {
  color: #2f6fe0;
  font-weight: 600;
  background: #eef4ff;
}
.range-guide {
  position: absolute;
  top: 0; right: 0; bottom: 0; left: 0;
  z-index: 3;
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  padding: 14px 16px 12px;
  background: #fff;
  overflow: auto;
  overflow-wrap: anywhere;
}
.range-guide__head { display: grid; gap: 4px; }
.range-guide__head strong { font-size: 15px; line-height: 22px; color: #1d2939; }
.range-guide__head span { color: #667085; font-size: 12px; line-height: 18px; }
.range-guide__list { margin: 0; padding: 0; list-style: none; display: grid; gap: 8px; }
.range-guide__list li {
  display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 10px; align-items: start;
  padding: 10px 12px; border-radius: 10px; background: #f7f9fc;
}
.range-guide__list b { display: block; color: #1d2939; font-size: 13px; line-height: 18px; }
.range-guide__list p { margin: 4px 0 0; color: #667085; font-size: 12px; line-height: 18px; }
.range-guide__list em {
  display: inline-flex; align-items: center; justify-content: center;
  height: 22px; margin-top: 1px; padding: 0 8px; border-radius: 999px;
  font-size: 12px; font-style: normal; font-weight: 700; line-height: 22px; white-space: nowrap;
}
.range-guide__list em.is-end { background: #eef4ff; color: #2f6fe0; }
.range-guide__list em.is-range { background: #fde8f3; color: #c11574; }
.range-guide__ex {
  padding: 10px 12px; border-radius: 10px;
  border: 1px dashed #d7e2f2; background: #fbfcfe;
}
.range-guide__ex > span { display: block; color: #2f6fe0; font-size: 12px; font-weight: 700; line-height: 18px; }
.range-guide__cases { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-top: 8px; }
.range-guide__cases div {
  display: grid; gap: 2px;
  padding: 8px 10px; border-radius: 8px; background: #fff; border: 1px solid #eef2f6;
}
.range-guide__cases b { color: #344054; font-size: 12px; line-height: 18px; font-weight: 600; }
.range-guide__cases i { color: #2f6fe0; font-size: 12px; font-style: normal; font-weight: 700; line-height: 18px; }
.range-guide__ex.is-skip { border-color: #f5c2c7; background: #fff8f8; }
.range-guide__ex.is-skip > span { color: #c11574; }
.range-guide__ex.is-skip .range-guide__cases i { color: #c11574; }
.range-guide__notes {
  margin: 0; padding-left: 16px; color: #667085; font-size: 12px; line-height: 18px;
}
.range-guide__notes li { margin: 0 0 2px; }
.range-guide__logic {
  padding: 10px 12px; border-radius: 10px;
  background: #f3f6fb; border: 1px solid #e4ebf5;
}
.range-guide__logic > span { display: block; color: #1d2939; font-size: 12px; font-weight: 700; line-height: 18px; }
.range-guide__logic > p { margin: 4px 0 0; color: #667085; font-size: 12px; line-height: 18px; }
.range-guide__logic dl { margin: 8px 0 0; display: grid; gap: 8px; }
.range-guide__logic div { display: grid; gap: 2px; }
.range-guide__logic dt { color: #1d2939; font-size: 12px; font-weight: 700; line-height: 18px; }
.range-guide__logic dd { margin: 0; color: #344054; font-size: 12px; line-height: 18px; }
</style>
