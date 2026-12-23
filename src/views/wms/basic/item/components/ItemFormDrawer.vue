<template>
    <el-drawer
      class="item-form-drawer"
      :title="dialog.title"
      v-model="dialog.visible"
      size="80%"
      append-to-body
      :close-on-click-modal="false"
    >
      <div v-loading="skuLoading" class="item-form-drawer__body">
        <el-card>
          <el-form
            ref="itemFormRef"
            :class="{ 'is-en': isEn }"
            :model="form"
            :rules="rules"
            :label-width="isEn ? '176px' : '120px'"
            :validate-on-rule-change="false"
          >
            <!-- 1.商品名称 2.商品分类 -->
            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item :label="tr('商品名称')" prop="itemName">
                  <div class="item-name-with-tag">
                    <el-input v-model="form.itemName" :placeholder="tr('请输入名称')" class="item-name-input"/>
                    <el-button type="primary" link :title="tr('预处理标签')" @click="emit('open-name-tag-drawer')" class="name-tag-btn">
                      <el-icon><Ticket /></el-icon><span class="name-tag-btn-text">{{ tr('标签') }}</span>
                    </el-button>
                  </div>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item :label="tr('商品分类')" prop="itemCategory">
                  <div class="category-field">
                    <el-tree-select
                      v-model="form.itemCategory"
                      :data="itemCategoryTreeSelectList"
                      :props="{ value: 'id', label: 'label', children: 'children' }"
                      value-key="id"
                      :placeholder="tr('请选择最末级分类')"
                      expand-on-click-node
                      class="category-select"
                      @change="emit('category-change', $event)"
                    />
                    <el-button
                      link
                      icon="Plus"
                      type="primary"
                      class="add-category-btn"
                      v-hasPermi="['wms:item:edit']"
                      @click="emit('add-category')"
                    >{{ tr('新增分类') }}</el-button>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 3.SKU编码 4.商品品牌 -->
            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item :label="tr('SKU编码')" prop="skuCode">
                  <el-input v-model="form.skuCode" :placeholder="tr('请输入SKU编码')" @blur="form.skuCode = String(form.skuCode ?? '').trim()"/>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item :label="tr('商品品牌')" prop="itemBrand">
                  <el-select
                    v-model="form.itemBrand"
                    clearable
                    filterable
                    :placeholder="form.itemCategory ? tr('请选择品牌') : tr('请先选择最末级分类')"
                    :disabled="!form.itemCategory"
                    :loading="formBrandLoading"
                    style="width: 100%!important;"
                  >
                    <el-option
                      v-for="item in formBrandOptions"
                      :key="String(item.id)"
                      :label="item.brandName"
                      :value="String(item.id)"
                    ></el-option>
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 5.成色 6.年份 -->
            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item :label="tr('成色')" prop="itemCondition">
                  <el-select v-model="form.itemCondition" :placeholder="tr('请选择成色')" clearable style="width: 100%">
                    <el-option v-for="item in ITEM_CONDITION_OPTIONS" :key="item" :label="item" :value="item"/>
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item :label="tr('年份')" prop="year">
                  <el-input-number v-model="form.year" :min="0" :max="9999" :controls="false" style="width: 100%" />
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 7.成本价 8.数量 -->
            <el-row :gutter="24">
              <el-col :span="12" v-if="canViewCostPrice">
                <el-form-item prop="costPrice">
                  <template #label>
                    <span class="price-field-label">{{ tr('成本价') }}
                      <el-tooltip :content="tr('单个商品成本价')" placement="top" effect="dark">
                        <el-icon class="price-info-icon" tabindex="0" :aria-label="tr('单个商品成本价')"><InfoFilled /></el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                  <el-input-number v-model="form.costPrice" :disabled="!canEditCostPrice" :min="0" :precision="2" :controls="false" style="width: 100%" @change="emit('cost-price-change', $event)"/>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item :label="tr('数量')" prop="defaultQty">
                  <el-input-number v-model="form.defaultQty" :min="0" :controls="false" style="width: 100%" />
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 9.销售价 10.鉴定机构 -->
            <el-row :gutter="24">
              <el-col :span="12" v-if="canViewSellingPrice">
                <el-form-item prop="sellingPrice">
                  <template #label>
                    <span class="price-field-label">{{ tr('销售价') }}
                      <el-tooltip :content="tr('单个商品销售价')" placement="top" effect="dark">
                        <el-icon class="price-info-icon" tabindex="0" :aria-label="tr('单个商品销售价')"><InfoFilled /></el-icon>
                      </el-tooltip>
                    </span>
                  </template>
                  <el-input-number v-model="form.sellingPrice" :disabled="!canEditSellingPrice" :min="0" :precision="2" :controls="false" style="width: 100%"/>
                  <div class="price-hint">{{ tr('填写成本价后，系统会按成本价 × 1.8 自动计算销售价（保留两位小数）；也可以自行改成更高价格。') }}</div>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item :label="tr('鉴定机构')" prop="authAgency">
                  <el-select
                    v-model="form.authAgency"
                    multiple
                    :placeholder="tr('请选择鉴定机构（可多选）')"
                    clearable
                    style="width: 100%"
                  >
                    <el-option v-for="item in AUTH_AGENCY_OPTIONS" :key="item" :label="item" :value="item"/>
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 11.包型 12.材质 -->
            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item :label="tr('包型')" prop="modelId">
                  <el-select
                    v-model="form.modelId"
                    :placeholder="tr('请选择包型')"
                    clearable
                    filterable
                    :loading="formModelLoading"
                    class="image-select"
                    popper-class="image-select-popper"
                    :disabled="!hasItemModelContext"
                    style="width: 100%"
                  >
                    <template v-if="selectedItemModel" #prefix>
                      <span class="image-select-prefix">
                        <img v-if="selectedItemModel.imageUrl" :src="selectedItemModel.imageUrl" alt="" />
                        <span v-else class="image-select-empty"></span>
                      </span>
                    </template>
                    <el-option
                      v-for="item in filteredItemModelList"
                      :key="String(item.id)"
                      :label="item.modelName"
                      :value="String(item.id)"
                    >
                      <div class="image-option" :class="{ 'is-selected': String(form.modelId) === String(item.id) }">
                        <span class="image-option-thumb">
                          <img v-if="item.imageUrl" :src="item.imageUrl" alt="" />
                          <span v-else class="image-option-empty"></span>
                        </span>
                        <span class="image-option-name">{{ item.modelName }}</span>
                        <el-icon v-if="String(form.modelId) === String(item.id)" class="image-option-check"><Check /></el-icon>
                      </div>
                    </el-option>
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item :label="tr('材质')" prop="materialId">
                  <el-select
                    v-model="form.materialId"
                    :placeholder="tr('请选择材质')"
                    clearable
                    filterable
                    :loading="formMaterialLoading"
                    class="image-select"
                    popper-class="image-select-popper"
                    :disabled="!hasItemMaterialContext"
                    style="width: 100%"
                    @change="emit('material-change', $event)"
                  >
                    <template v-if="selectedItemMaterial" #prefix>
                      <span class="image-select-prefix">
                        <img v-if="selectedItemMaterial.imageUrl" :src="selectedItemMaterial.imageUrl" alt="" />
                        <span v-else class="image-select-empty"></span>
                      </span>
                    </template>
                    <el-option
                      v-for="item in filteredItemMaterialList"
                      :key="String(item.id)"
                      :label="item.materialName"
                      :value="String(item.id)"
                    >
                      <div class="image-option" :class="{ 'is-selected': String(form.materialId) === String(item.id) }">
                        <span class="image-option-thumb">
                          <img v-if="item.imageUrl" :src="item.imageUrl" alt="" />
                          <span v-else class="image-option-empty"></span>
                        </span>
                        <span class="image-option-name">{{ item.materialName }}</span>
                        <el-icon v-if="String(form.materialId) === String(item.id)" class="image-option-check"><Check /></el-icon>
                      </div>
                    </el-option>
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item :label="tr('外观材质')" prop="exteriorMaterial">
                  <el-select
                    v-model="form.exteriorMaterial"
                    multiple
                    filterable
                    :placeholder="tr('请选择外观材质')"
                    class="exterior-material-select"
                    style="width: 100%"
                  >
                    <el-option
                      v-for="item in EXTERIOR_MATERIAL_OPTIONS"
                      :key="item.value"
                      :label="item.value"
                      :value="item.value"
                    >
                      {{ formatExteriorMaterialLabel(item) }}
                    </el-option>
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item :label="tr('产地')" prop="countryOfOrigin">
                  <el-select v-model="form.countryOfOrigin" :placeholder="tr('请选择产地')" clearable filterable style="width: 100%">
                    <el-option
                      v-for="item in COUNTRY_OF_ORIGIN_OPTIONS"
                      :key="item.value"
                      :label="item.value"
                      :value="item.value"
                    >
                      {{ formatCountryOfOriginLabel(item) }}
                    </el-option>
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 13.瑕疵 -->
            <el-row :gutter="24">
              <el-col :span="24">
                <el-form-item :label="tr('瑕疵')" prop="defect">
                  <el-input
                    v-model="form.defect"
                    type="textarea"
                    :rows="2"
                    :placeholder="tr('点击下方标签，或输入英文成色说明')"
                  />
                  <div class="accessory-tags mt8" :class="{ 'is-expanded': defectTagsExpanded }">
                    <el-tooltip
                      v-for="tag in DEFECT_TAG_OPTIONS"
                      :key="tag.value"
                      :content="formatDefectTagTooltip(tag)"
                      placement="top"
                      :show-after="200"
                    >
                      <el-tag
                        class="accessory-tag defect-tag"
                        type="info"
                        effect="plain"
                        @click="emit('append-defect-tag', tag.value)"
                      >
                        <span class="defect-tag-code">{{ tag.code }}</span>
                        <span>{{ formatDefectTagLabel(tag, defectTagsExpanded) }}</span>
                      </el-tag>
                    </el-tooltip>
                  </div>
                  <el-button class="defect-toggle" type="primary" link @click="defectTagsExpanded = !defectTagsExpanded">
                    {{ defectTagsExpanded ? tr('收起') : tr('展开全文') }}
                  </el-button>
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 是否已护理 -->
            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item :label="tr('是否已护理')">
                  <el-switch
                    v-model="form.cared"
                    active-text="Cared"
                    inactive-text="Not Cared"
                  />
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 配件（多行，下方可点 tag 快速填入） -->
            <el-row :gutter="24">
              <el-col :span="24">
                <el-form-item :label="tr('配件')" prop="accessories">
                  <el-input
                    v-model="form.accessories"
                    type="textarea"
                    :rows="2"
                    :placeholder="tr('请输入配件信息，或点击下方标签快速填入')"
                  />
                  <div class="accessory-tags mt8">
                    <el-tooltip
                      v-for="tag in ACCESSORY_TAG_OPTIONS"
                      :key="tag.value"
                      :content="formatAccessoryTagLabel(tag)"
                      placement="top"
                      :show-after="200"
                    >
                      <el-tag
                        class="accessory-tag"
                        type="info"
                        effect="plain"
                        @click="emit('append-accessory-tag', tag.value)"
                      >
                        {{ formatAccessoryTagLabel(tag) }}
                      </el-tag>
                    </el-tooltip>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>
            <!-- Size -->
            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item :label="tr('尺寸')" prop="size">
                  <el-select v-model="form.size" :placeholder="tr('请选择尺寸')" clearable style="width: 100%">
                    <el-option
                      v-for="item in ITEM_SIZE_OPTIONS"
                      :key="item.value"
                      :label="formatItemSizeLabel(item.value)"
                      :value="item.value"
                    />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 长 / 宽 / 高 同一行，label-width 跟表单一致，左边和 Size 对齐 -->
            <el-row :gutter="24" class="bag-dim-row">
              <el-col :span="8">
                <el-form-item :label="bagDimLabels.length" prop="bagWidth">
                  <div class="inch-field">
                    <el-input-number v-model="form.bagWidth" :min="0" :precision="2" :controls="false" style="width: 100%" />
                    <span class="inch-unit">{{ tr('厘米') }}</span>
                  </div>
                  <div v-if="formatBagInchHint(form.bagWidth)" class="price-hint">{{ formatBagInchHint(form.bagWidth) }}</div>
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item :label="bagDimLabels.width" prop="bagDepth">
                  <div class="inch-field">
                    <el-input-number v-model="form.bagDepth" :min="0" :precision="2" :controls="false" style="width: 100%" />
                    <span class="inch-unit">{{ tr('厘米') }}</span>
                  </div>
                  <div v-if="formatBagInchHint(form.bagDepth)" class="price-hint">{{ formatBagInchHint(form.bagDepth) }}</div>
                </el-form-item>
              </el-col>
              <el-col :span="8">
                <el-form-item :label="bagDimLabels.height" prop="bagHeight">
                  <div class="inch-field">
                    <el-input-number v-model="form.bagHeight" :min="0" :precision="2" :controls="false" style="width: 100%" />
                    <span class="inch-unit">{{ tr('厘米') }}</span>
                  </div>
                  <div v-if="formatBagInchHint(form.bagHeight)" class="price-hint">{{ formatBagInchHint(form.bagHeight) }}</div>
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 采购人：从固定选项中选择；编辑历史商品时保留旧值。 -->
            <el-row :gutter="24">
              <el-col :span="12">
                <el-form-item :label="tr('采购人')" prop="consignInfo">
                  <el-select
                    v-model="form.consignInfo"
                    :placeholder="tr('请选择采购人')"
                    clearable
                    style="width: 100%"
                  >
                    <el-option v-for="item in PURCHASER_OPTIONS" :key="item" :label="item" :value="item" />
                    <el-option
                      v-if="form.id && form.consignInfo && !PURCHASER_OPTIONS.includes(form.consignInfo)"
                      :label="form.consignInfo"
                      :value="form.consignInfo"
                      disabled
                    />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 12.备注 -->
            <el-row :gutter="24">
              <el-col :span="24">
                <el-form-item :label="tr('备注')" prop="remark">
                  <el-input
                    v-model="form.remark"
                    type="textarea"
                    :rows="2"
                    :placeholder="tr('请输入备注信息')"
                  />
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 供应商归属（仅 Luxeaf 后台可见） -->
            <el-row :gutter="24" v-if="!isSupplierUser">
              <el-col :span="12">
                <el-form-item :label="tr('供应商')">
                  <el-select v-model="form.supplierId" :placeholder="tr('请选择供应商（不选归 Luxeaf）')" clearable style="width: 100%">
                    <el-option :label="tr('Luxeaf 自有')" :value="null" />
                    <el-option v-for="s in supplierOptions" :key="s.id" :label="s.supplierName" :value="s.id" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>
            <!-- 13.商品图片 -->
            <el-row :gutter="24">
              <el-col :span="24">
                <el-form-item :label="tr('商品图片')" prop="imageList">
                  <div class="item-image-upload">
                    <!-- 图片列表（仅展示已关联到商品的图片状态） -->
                    <div class="image-list" v-if="form.id && form.imageList && form.imageList.length">
                      <div
                        class="image-item"
                        v-for="(img, idx) in form.imageList"
                        :key="img.tempId || img.imageId || img.id || idx"
                        draggable="true"
                        @dragstart="emit('image-drag-start', 'uploaded', idx)"
                        @dragover.prevent
                        @drop="emit('image-drop', 'uploaded', idx)"
                      >
                        <el-image
                          :src="img.thumbUrl || img.url"
                          :preview-src-list="uploadedImagePreviewList"
                          :initial-index="idx"
                          preview-teleported
                          fit="cover"
                          class="thumb"
                        />
                        <span v-if="idx === 0" class="main-tag">{{ tr('主图') }}</span>
                        <span v-if="img.uploadStatus === 'uploading'" class="status-tag status-uploading">{{ tr('上传中') }}</span>
                        <span v-else-if="img.uploadStatus === 'failed'" class="status-tag status-failed">{{ tr('上传失败') }}</span>
                        <el-button
                          v-if="img.uploadStatus === 'failed'"
                          type="warning"
                          link
                          class="btn-retry"
                          @click="emit('retry-image', img, idx)"
                        >
                          {{ tr('重试') }}
                        </el-button>
                        <el-button type="danger" link class="btn-remove" icon="Delete" @click="emit('remove-image', idx)" />
                      </div>
                    </div>
                    <!-- 新增时待上传的图片预览 -->
                    <div class="image-list" v-if="!form.id && pendingImageFiles.length">
                      <div
                        class="image-item"
                        v-for="(item, idx) in pendingImageFiles"
                        :key="idx"
                        draggable="true"
                        @dragstart="emit('image-drag-start', 'pending', idx)"
                        @dragover.prevent
                        @drop="emit('image-drop', 'pending', idx)"
                      >
                        <el-image
                          :src="item.url"
                          :preview-src-list="pendingImagePreviewList"
                          :initial-index="idx"
                          preview-teleported
                          fit="cover"
                          class="thumb"
                        />
                        <el-button type="danger" link class="btn-remove" icon="Delete" @click="emit('remove-pending-image', idx)" />
                      </div>
                    </div>
                    <!-- 统一上传区域：支持拖拽 + 点击选择 -->
                    <el-upload
                      ref="itemImageUploadRef"
                      v-show="(form.id ? (form.imageList?.length || 0) : pendingImageFiles.length) < IMAGE_LIMIT"
                      class="upload-unified"
                      drag
                      multiple
                      :auto-upload="false"
                      :limit="IMAGE_LIMIT"
                      :on-exceed="(...args) => emit('image-exceed', ...args)"
                      :on-change="(...args) => emit('pending-image-change', ...args)"
                      :show-file-list="false"
                      accept="image/*"
                    >
                      <el-icon class="avatar-uploader-icon"><Plus /></el-icon>
                      <div class="upload-main-text">{{ tr('将图片拖拽到此处，或点击上传') }}</div>
                      <div class="upload-tip-text">
                        {{ tr('请上传大小不超过 20MB 的图片，格式 png/jpg/jpeg，最多上传{0}张图片。').replace('{0}', IMAGE_LIMIT) }}
                        <br />
                        {{ tr('支持拖拽调整顺序，点击图片预览原图') }}
                      </div>
                    </el-upload>
                    <div class="image-rule-tip">
                      {{ tr('图片上传规则：主图必须清晰展示商品正面，不得包含水印、拼图、无关背景或遮挡；如商品包含 COA 证书，必须上传清晰完整的 COA 图片且把 COA 图片放置为最后一张。') }}
                    </div>
                    <div v-if="form.id && hasUploadingImages" class="upload-state-tip">
                      {{ tr('当前有 {0} 张图片上传中，上传完成后才可保存。').replace('{0}', uploadingImageCount) }}
                    </div>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>
          </el-form>
        </el-card>
      </div>
      <template #footer>
        <div class="dialog-footer">
          <el-button :loading="buttonLoading" :disabled="hasUploadingImages" type="primary" class="action-btn" @click="emit('submit')">{{ tr('\u786e\u8ba4') }}</el-button>
          <el-button class="action-btn" @click="emit('cancel')">{{ tr('\u53d6\u6d88') }}</el-button>
        </div>
      </template>
    </el-drawer>
</template>

<script setup>
import { ref, watch } from 'vue'
import { Check, InfoFilled, Plus, Ticket } from '@element-plus/icons-vue'
import { PURCHASER_OPTIONS } from '@/utils/itemPurchaser'

const props = defineProps({
  dialog: { type: Object, required: true },
  skuLoading: { type: Boolean, default: false },
  form: { type: Object, required: true },
  rules: { type: Object, required: true },
  itemCategoryTreeSelectList: { type: Array, default: () => [] },
  formBrandOptions: { type: Array, default: () => [] },
  formBrandLoading: { type: Boolean, default: false },
  formModelLoading: { type: Boolean, default: false },
  formMaterialLoading: { type: Boolean, default: false },
  ITEM_CONDITION_OPTIONS: { type: Array, default: () => [] },
  AUTH_AGENCY_OPTIONS: { type: Array, default: () => [] },
  ACCESSORY_TAG_OPTIONS: { type: Array, default: () => [] },
  DEFECT_TAG_OPTIONS: { type: Array, default: () => [] },
  ITEM_SIZE_OPTIONS: { type: Array, default: () => [] },
  EXTERIOR_MATERIAL_OPTIONS: { type: Array, default: () => [] },
  COUNTRY_OF_ORIGIN_OPTIONS: { type: Array, default: () => [] },
  formatItemSizeLabel: { type: Function, default: (size) => size },
  formatExteriorMaterialLabel: { type: Function, default: (item) => item?.value || item },
  formatCountryOfOriginLabel: { type: Function, default: (item) => item?.value || item },
  formatAccessoryTagLabel: { type: Function, default: (tag) => tag?.value || tag },
  formatDefectTagLabel: { type: Function, default: (tag, expanded) => (expanded ? tag.value : tag.short) },
  formatDefectTagTooltip: { type: Function, default: (tag) => tag?.value || '' },
  formatBagInchHint: { type: Function, default: () => '' },
  bagDimLabels: { type: Object, default: () => ({ length: '长', width: '宽', height: '高' }) },
  supplierOptions: { type: Array, default: () => [] },
  isSupplierUser: { type: Boolean, default: false },
  canViewCostPrice: { type: Boolean, default: false },
  canEditCostPrice: { type: Boolean, default: false },
  canViewSellingPrice: { type: Boolean, default: false },
  canEditSellingPrice: { type: Boolean, default: false },
  hasItemModelContext: { type: Boolean, default: false },
  selectedItemModel: { type: Object, default: null },
  filteredItemModelList: { type: Array, default: () => [] },
  hasItemMaterialContext: { type: Boolean, default: false },
  selectedItemMaterial: { type: Object, default: null },
  filteredItemMaterialList: { type: Array, default: () => [] },
  pendingImageFiles: { type: Array, default: () => [] },
  IMAGE_LIMIT: { type: Number, required: true },
  uploadedImagePreviewList: { type: Array, default: () => [] },
  pendingImagePreviewList: { type: Array, default: () => [] },
  hasUploadingImages: { type: Boolean, default: false },
  uploadingImageCount: { type: Number, default: 0 },
  buttonLoading: { type: Boolean, default: false },
  isEn: { type: Boolean, default: false },
  tr: { type: Function, required: true }
})

const emit = defineEmits([
  'open-name-tag-drawer',
  'add-category',
  'category-change',
  'cost-price-change',
  'material-change',
  'append-accessory-tag',
  'append-defect-tag',
  'image-drag-start',
  'image-drop',
  'retry-image',
  'remove-image',
  'remove-pending-image',
  'image-exceed',
  'pending-image-change',
  'submit',
  'cancel'
])

const itemFormRef = ref(null)
const itemImageUploadRef = ref(null)
const defectTagsExpanded = ref(false)

watch(() => props.dialog.visible, (visible) => {
  if (visible) {
    defectTagsExpanded.value = false
  }
})

defineExpose({
  validate: () => itemFormRef.value?.validate?.(),
  resetFields: () => itemFormRef.value?.resetFields?.(),
  validateField: (field) => itemFormRef.value?.validateField?.(field),
  clearFiles: () => itemImageUploadRef.value?.clearFiles?.()
})
</script>

<style scoped>
.mt8 { margin-top: 8px; }
.item-form-drawer__body {
  min-width: 0;
  overflow-x: hidden;
}
:deep(.el-row) {
  min-width: 0;
}
:deep(.el-col) {
  min-width: 0;
}
:deep(.el-form-item__content) {
  min-width: 0;
}
:deep(.el-form-item__label) {
  line-height: 32px;
  white-space: nowrap;
  flex-wrap: nowrap;
  word-break: keep-all;
  overflow-wrap: normal;
}
.el-form.is-en :deep(.el-form-item__label) {
  justify-content: flex-end;
  padding-right: 12px;
}
.price-field-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.price-info-icon {
  color: var(--el-text-color-placeholder, #a8abb2);
  font-size: 14px;
  cursor: help;
}
.category-field,
.item-name-with-tag {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
}
.category-select,
.item-name-input {
  flex: 1 1 auto;
  min-width: 0;
  width: 100% !important;
}
.category-select :deep(.el-select),
.category-select :deep(.el-select__wrapper) {
  width: 100%;
}
.add-category-btn,
.name-tag-btn {
  flex: 0 0 auto;
  height: 32px !important;
  line-height: 32px !important;
  padding: 0 4px;
  white-space: nowrap;
}
.exterior-material-select :deep(.el-select__wrapper) {
  height: auto;
  min-height: 32px;
}
.exterior-material-select :deep(.el-select__selection) {
  flex-wrap: wrap;
}
.accessory-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.accessory-tag {
  cursor: pointer;
  white-space: normal;
  height: auto;
  line-height: 1.4;
  padding: 4px 8px;
}
.accessory-tag:hover {
  opacity: 0.85;
}
.accessory-tags:not(.is-expanded) {
  flex-wrap: nowrap;
  overflow-x: auto;
}
.defect-tag {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.defect-tag-code {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  margin-right: 2px;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
  background: #f5f7fa;
  color: #606266;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  flex-shrink: 0;
}
.accessory-tags:not(.is-expanded) .defect-tag {
  white-space: nowrap;
  flex-shrink: 0;
}
.defect-toggle {
  margin-top: 4px;
  padding: 0;
}
.inch-field {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
}
.inch-unit {
  color: #909399;
  flex-shrink: 0;
}
.price-hint {
  margin-top: 4px;
  color: #909399;
  font-size: 12px;
  line-height: 1.5;
}
.inch-field :deep(.el-input-number) {
  flex: 1 1 auto;
  min-width: 0;
  width: auto;
}
</style>

<style>
.item-form-drawer .el-drawer__body {
  overflow-x: hidden;
}
</style>
