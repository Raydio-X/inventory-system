<template>
  <div class="page purchase-add-page">
    <!-- 顶部导航栏 -->
    <navbar :title="isEditMode ? '修改采购订单' : '新增采购'" />

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-wrapper">
      <t-icon name="loading" class="loading-icon" />
      <span class="loading-text">加载中...</span>
    </div>

    <template v-else>
      <!-- 供应商选择 -->
      <div class="info-card">
        <div class="card-header">
          <t-icon name="store" class="header-icon" />
          <span class="header-title">供应商</span>
        </div>
        <div class="form-group">
          <div class="form-item">
            <label class="form-label">选择供应商</label>
            <t-select
              v-model="order.supplierId"
              :options="supplierOptions"
              placeholder="请选择供应商"
              clearable
              class="category-select"
            />
          </div>
          <div class="form-item">
            <label class="form-label">进货入库时间</label>
            <t-date-picker
              v-model="order.stockInTime"
              enable-time-picker
              format="YYYY-MM-DD HH:mm"
              :clearable="false"
              allow-input
              class="category-select"
              placeholder="选择进货入库时间"
            />
          </div>
          <div class="form-item">
            <label class="form-label">备注</label>
            <input
              v-model="order.remark"
              type="text"
              class="form-input"
              placeholder="备注信息（可选）"
            />
          </div>
        </div>
      </div>

      <!-- 采购商品 -->
      <div class="info-card">
        <div class="card-header">
          <t-icon name="cart" class="header-icon" />
          <span class="header-title">采购商品</span>
        </div>

        <div v-if="order.items.length === 0" class="empty-items">
          <t-icon name="view-list" class="empty-icon" />
          <span class="empty-text">暂未添加采购商品</span>
          <t-button
            theme="primary"
            size="small"
            variant="outline"
            class="add-product-btn"
            @click="showProductPicker = true"
          >
            <template #icon><t-icon name="add" /></template>
            选择商品
          </t-button>
        </div>

        <div v-else class="items-list">
          <!-- 按商品分组显示 -->
          <div
            v-for="group in groupedItems"
            :key="group.productId"
            class="product-group"
          >
            <!-- 商品组头部：商品名 + 统一采购价 -->
            <div class="group-header">
              <div class="group-top-row">
                <div class="group-name">{{ group.productName }}</div>
                <t-icon
                  name="close-circle-filled"
                  class="group-delete-icon"
                  @click="removeGroup(group.productId)"
                />
              </div>
              <div class="group-price-row">
                <div class="price-left">
                  <span class="group-price-label">采购价</span>
                  <div class="price-input-wrap">
                    <span class="price-prefix">¥</span>
                    <input
                      :value="getProductCostPrice(group.productId)"
                      type="number"
                      step="0.01"
                      min="0"
                      class="price-input"
                      @focus="$event.target.select()"
                      @input="updateProductCostPrice(group.productId, Number($event.target.value) || 0)"
                    />
                  </div>
                </div>
                <span class="group-spec-count">共{{ getGroupQuantity(group) }}件</span>
              </div>
            </div>
            <!-- 规格明细列表 -->
            <div
              v-for="(item, index) in group.items"
              :key="item.skuId"
              class="item-card"
            >
              <div class="item-spec">
                <span class="spec-tag">{{ item.color }}</span>
                <span class="spec-tag">{{ item.size }}</span>
                <span class="spec-stock">库存: {{ item.currentStock }}件</span>
              </div>
              <div class="item-row">
                <div class="item-field">
                  <label class="item-label">采购数量</label>
                  <input
                    v-model.number="item.quantity"
                    type="number"
                    class="item-input"
                    placeholder="请输入数量"
                    min="1"
                  />
                </div>
                <div class="item-field total-field">
                  <span class="item-total">¥{{ formatAmount(item.quantity * item.costPrice) }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="add-more-row">
            <t-button
              theme="primary"
              size="small"
              variant="outline"
              @click="showProductPicker = true"
            >
              <template #icon><t-icon name="add" /></template>
              继续添加
            </t-button>
          </div>
        </div>
      </div>

      <!-- 采购类型 -->
      <div class="info-card">
        <div class="card-header">
          <t-icon name="flag" class="header-icon" />
          <span class="header-title">采购类型</span>
        </div>
        <div class="purchase-type-options">
          <label class="purchase-type-option" :class="{ active: order.isFirstPurchase }" @click="order.isFirstPurchase = true">
            <t-icon :name="order.isFirstPurchase ? 'check-circle-filled' : 'circle'" class="type-radio-icon" />
            <span>首次采购</span>
            <span class="type-hint">仅记录成本，不累加库存</span>
          </label>
          <label class="purchase-type-option" :class="{ active: !order.isFirstPurchase }" @click="order.isFirstPurchase = false">
            <t-icon :name="!order.isFirstPurchase ? 'check-circle-filled' : 'circle'" class="type-radio-icon" />
            <span>非首次采购</span>
            <span class="type-hint">记录成本并累加库存</span>
          </label>
        </div>
      </div>

      <!-- 金额汇总 -->
      <div v-if="order.items.length > 0" class="info-card summary-card">
        <div class="summary-row">
          <span class="summary-label">采购商品数</span>
          <span class="summary-value">{{ order.items.length }} 项</span>
        </div>
        <div class="summary-row total-row">
          <span class="summary-label">采购总金额</span>
          <span class="summary-value total-amount">¥{{ formatAmount(totalAmount) }}</span>
        </div>
      </div>
    </template>

    <!-- 商品选择弹窗 -->
    <t-dialog
      v-model:visible="showProductPicker"
      header="选择采购商品"
      :footer="false"
      :closeBtn="false"
      placement="center"
      :attach="false"
      width="480px"
      class="product-picker-dialog"
    >
      <div class="picker-container">
        <!-- 搜索 -->
        <div class="picker-search">
          <t-input
            v-model="productSearchKeyword"
            placeholder="搜索商品名称"
            clearable
          />
        </div>

        <!-- 商品列表 -->
        <div class="picker-list">
          <div
            v-for="product in filteredProducts"
            :key="product.id"
            class="picker-product"
          >
            <div class="picker-product-name">{{ product.name }}</div>
            <div class="picker-sku-list">
              <div
                v-for="sku in product.skus"
                :key="sku.id"
                class="picker-sku-item"
                :class="{ selected: isSkuSelected(sku.id) }"
                @click="addSkuToItems(product, sku)"
              >
                <span class="sku-color">{{ sku.color }}</span>
                <span class="sku-size">{{ sku.size }}</span>
                <span class="sku-stock">库存:{{ sku.stock }}</span>
                <t-icon v-if="isSkuSelected(sku.id)" name="check-circle-filled" class="sku-check" />
              </div>
            </div>
          </div>

          <div v-if="filteredProducts.length === 0" class="picker-empty">
            <t-icon name="search" class="picker-empty-icon" />
            <span>暂无匹配商品</span>
          </div>
        </div>

        <div class="picker-footer">
          <t-button theme="default" size="large" @click="showProductPicker = false">完成</t-button>
        </div>
      </div>
    </t-dialog>

    <!-- 底部操作按钮 -->
    <div class="action-bar">
      <t-button
        theme="default"
        size="large"
        class="cancel-btn"
        @click="goBack"
      >
        取消
      </t-button>
      <t-button
        theme="primary"
        size="large"
        class="save-btn"
        :disabled="!canSave"
        @click="submitOrder"
      >
        <t-icon name="check" />
        <span>{{ isEditMode ? '保存修改' : '创建采购单' }}</span>
      </t-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { MessagePlugin } from 'tdesign-vue-next'
import Navbar from '@/components/Navbar.vue'
import { useProductStore } from '@/store/product'
import { usePurchaseStore } from '@/store/purchase'
import api from '@/utils/api'

const router = useRouter()
const route = useRoute()
const productStore = useProductStore()
const purchaseStore = usePurchaseStore()

const loading = ref(false)
const showProductPicker = ref(false)
const productSearchKeyword = ref('')

// 编辑模式
const editOrderId = ref(null)
const isEditMode = computed(() => !!editOrderId.value)

// 新商品入库标识（用于自动设置已入库状态）
const isNewProduct = ref(false)

// 供应商列表
const suppliers = ref([])

const supplierOptions = computed(() =>
  suppliers.value.map(s => ({
    label: s.name,
    value: s.id
  }))
)

// 当前时间格式化（用于进货入库时间默认值）
const formatNowDateTime = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// 采购订单数据
const order = ref({
  supplierId: null,
  remark: '',
  isFirstPurchase: false,
  stockInTime: formatNowDateTime(),
  items: []
})

// 计算总金额
const totalAmount = computed(() =>
  order.value.items.reduce((sum, item) => sum + (item.quantity || 0) * (item.costPrice || 0), 0)
)

// 是否可保存（数量非必填，至少有一项填写了数量）
const canSave = computed(() =>
  order.value.supplierId &&
  order.value.items.length > 0 &&
  order.value.items.some(item => item.quantity > 0 && item.costPrice > 0)
)

// 搜索过滤商品
const filteredProducts = computed(() => {
  let products = productStore.products.filter(p => p.status === 'active')
  if (productSearchKeyword.value) {
    const keyword = productSearchKeyword.value.toLowerCase()
    products = products.filter(p => p.name.toLowerCase().includes(keyword))
  }
  return products
})

// 按商品分组采购项
const groupedItems = computed(() => {
  const groups = {}
  order.value.items.forEach(item => {
    const key = item.productId
    if (!groups[key]) {
      groups[key] = {
        productId: item.productId,
        productName: item.productName,
        items: []
      }
    }
    groups[key].items.push(item)
  })
  return Object.values(groups)
})

// 更新商品统一采购价
const updateProductCostPrice = (productId, newPrice) => {
  const group = groupedItems.value.find(g => g.productId === productId)
  if (group) {
    group.items.forEach(item => {
      item.costPrice = newPrice
    })
  }
}

// 获取商品当前采购价（取第一个规格的价格）
const getProductCostPrice = (productId) => {
  const group = groupedItems.value.find(g => g.productId === productId)
  return group && group.items.length > 0 ? group.items[0].costPrice : 0
}

// 获取商品组的总数量
const getGroupQuantity = (group) => {
  return group.items.reduce((sum, item) => sum + (item.quantity || 0), 0)
}

// 移除整个商品组
const removeGroup = (productId) => {
  order.value.items = order.value.items.filter(item => item.productId !== productId)
}

// 判断SKU是否已被选中
const isSkuSelected = (skuId) => {
  return order.value.items.some(item => item.skuId === skuId)
}

// 添加SKU到采购列表
const addSkuToItems = (product, sku) => {
  const existIndex = order.value.items.findIndex(item => item.skuId === sku.id)
  if (existIndex >= 0) {
    // 已存在则移除
    order.value.items.splice(existIndex, 1)
  } else {
    // 添加新项
    order.value.items.push({
      productId: product.id,
      skuId: sku.id,
      productName: product.name,
      color: sku.color,
      size: sku.size,
      currentStock: sku.stock,
      quantity: null,
      costPrice: null
    })
  }
}

// 格式化金额
const formatAmount = (amount) => {
  if (!amount || isNaN(amount)) return '0.00'
  return Number(amount).toFixed(2)
}

// 提交采购订单
const submitOrder = async () => {
  // 校验供应商
  if (!order.value.supplierId) {
    MessagePlugin.warning('请选择供应商')
    return
  }

  if (order.value.items.length === 0) {
    MessagePlugin.warning('请添加采购商品')
    return
  }

  // 数量非必填：过滤掉未填写数量的规格，只提交有数量的项
  const validItems = order.value.items.filter(item => item.quantity && item.quantity > 0)

  if (validItems.length === 0) {
    MessagePlugin.warning('请至少填写一项采购数量')
    return
  }

  // 验证有效项的单价
  for (const item of validItems) {
    if (!item.costPrice || item.costPrice <= 0) {
      MessagePlugin.warning(`商品「${item.productName}」的采购单价必须大于0`)
      return
    }
  }

  try {
    const orderData = {
      supplierId: order.value.supplierId || null,
      remark: order.value.remark || '',
      isNewProduct: isNewProduct.value, // 传递新商品标识
      isFirstPurchase: order.value.isFirstPurchase,
      stockInTime: order.value.stockInTime || null,
      items: validItems.map(item => ({
        productId: item.productId,
        skuId: item.skuId,
        productName: item.productName,
        color: item.color,
        size: item.size,
        quantity: item.quantity,
        costPrice: item.costPrice
      }))
    }

    if (isEditMode.value) {
      // 编辑模式：调用更新接口
      await purchaseStore.updatePurchaseOrder(editOrderId.value, orderData)
      MessagePlugin.success('采购订单修改成功')
    } else {
      // 创建模式：调用创建接口
      await purchaseStore.createPurchaseOrder(orderData)
      MessagePlugin.success('采购订单创建成功')
    }
    router.back()
  } catch (error) {
    MessagePlugin.error(error.message || (isEditMode.value ? '修改采购订单失败' : '创建采购订单失败'))
  }
}

const goBack = () => {
  router.back()
}

// 加载供应商列表
const fetchSuppliers = async () => {
  try {
    const res = await api.get('/suppliers')
    if (res.success) {
      suppliers.value = res.data
    }
  } catch (e) {
    // 静默处理
  }
}

// 加载现有订单数据（编辑模式）
const loadOrderData = async (orderId) => {
  try {
    const res = await purchaseStore.fetchPurchaseOrder(orderId)
    if (res) {
      order.value.supplierId = res.supplierId || null
      order.value.remark = res.remark || ''
      order.value.isFirstPurchase = res.isFirstPurchase || false
      order.value.stockInTime = res.stockInTime ? String(res.stockInTime).slice(0, 16) : formatNowDateTime()
      order.value.items = (res.items || []).map(item => ({
        productId: item.productId,
        skuId: item.skuId,
        productName: item.productName,
        color: item.color,
        size: item.size,
        currentStock: item.currentStock || 0,
        quantity: item.quantity,
        costPrice: item.costPrice
      }))
    }
  } catch (e) {
    MessagePlugin.error('加载订单数据失败')
  }
}

onMounted(async () => {
  loading.value = true
  try {
    await productStore.initData()
    await fetchSuppliers()

    // 接收新商品入库标识
    if (route.query.isNewProduct === 'true') {
      isNewProduct.value = true
      order.value.isFirstPurchase = true
    }

    // 检查是否为编辑模式
    if (route.query.orderId) {
      editOrderId.value = route.query.orderId
      // 加载现有订单数据
      await loadOrderData(editOrderId.value)
    } else if (route.query.productId) {
      // 如果路由带有预填充参数（从添加商品页面跳转）
      const productId = route.query.productId
      const product = productStore.products.find(p => p.id === productId)
      if (product && product.skus) {
        // 预填充供应商
        if (product.supplierId) {
          order.value.supplierId = product.supplierId
        }

        // 预填充SKU
        const preselectedSkuIds = route.query.skuIds ? route.query.skuIds.split(',') : []
        const preselectedStocks = route.query.stocks ? route.query.stocks.split(',') : []

        for (const sku of product.skus) {
          if (preselectedSkuIds.length === 0 || preselectedSkuIds.includes(sku.id)) {
            const stockIndex = preselectedSkuIds.indexOf(sku.id)
            const stock = stockIndex >= 0 && preselectedStocks[stockIndex]
              ? Number(preselectedStocks[stockIndex])
              : sku.stock

            if (stock > 0 || preselectedSkuIds.length > 0) {
              order.value.items.push({
                productId: product.id,
                skuId: sku.id,
                productName: product.name,
                color: sku.color,
                size: sku.size,
                currentStock: sku.stock,
                quantity: stock > 0 ? stock : null,
                costPrice: product.costPrice || null
              })
            }
          }
        }
      }
    }

    // 如果路由带有供应商ID参数（从供应商详情页跳转）
    if (route.query.supplierId && !order.value.supplierId) {
      order.value.supplierId = route.query.supplierId
    }
  } catch (error) {
    MessagePlugin.error('加载数据失败')
  } finally {
    loading.value = false
  }
})
</script>

<style lang="scss" scoped>
.purchase-add-page {
  min-height: 100vh;
  background: linear-gradient(180deg, #f5f5f5 0%, #ffffff 100%);
  padding-top: calc(44px + $safe-area-top);
  padding-bottom: calc(80px + $safe-area-bottom);

  // 加载状态
  .loading-wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 400px;

    .loading-icon {
      font-size: 48px;
      color: $primary-color;
      animation: spin 1s linear infinite;
    }

    .loading-text {
      font-size: $font-md;
      color: $text-secondary;
      margin-top: $spacing-md;
    }
  }

  // 信息卡片通用样式
  .info-card {
    background: #fff;
    border-radius: $radius-lg;
    padding: $spacing-lg;
    margin: 0 $spacing-lg $spacing-md;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);

    .card-header {
      display: flex;
      align-items: center;
      margin-bottom: $spacing-lg;
      padding-bottom: $spacing-md;
      border-bottom: 1px solid rgba(0, 0, 0, 0.06);

      .header-icon {
        font-size: 20px;
        color: $warning-color;
        margin-right: $spacing-sm;
      }

      .header-title {
        font-size: $font-lg;
        color: $text-primary;
        font-weight: 600;
      }
    }
  }

  // 表单样式
  .form-group {
    .form-item {
      margin-bottom: $spacing-lg;

      &:last-child {
        margin-bottom: 0;
      }

      .form-label {
        display: block;
        font-size: $font-sm;
        color: $text-secondary;
        margin-bottom: $spacing-sm;
        font-weight: 500;
      }

      .form-input {
        width: 100%;
        height: 48px;
        padding: $spacing-md $spacing-lg;
        border: 1px solid rgba(0, 0, 0, 0.1);
        border-radius: $radius-md;
        font-size: $font-md;
        color: $text-primary;
        background: #fafafa;
        transition: all 0.3s ease;

        &:focus {
          border-color: $primary-color;
          background: #fff;
          box-shadow: 0 0 0 3px rgba(255, 87, 34, 0.1);
          outline: none;
        }

        &::placeholder {
          color: $text-placeholder;
        }
      }

      .category-select {
        width: 100%;

        :deep(.t-select) {
          width: 100%;
          height: 48px;
        }

        :deep(.t-input) {
          height: 48px;
          border: 1px solid rgba(0, 0, 0, 0.1);
          border-radius: $radius-md;
          background: #fafafa;
          transition: all 0.3s ease;
          padding: $spacing-md $spacing-lg;

          &:hover {
            border-color: rgba(0, 0, 0, 0.2);
          }

          &:focus-within {
            border-color: $primary-color;
            background: #fff;
            box-shadow: 0 0 0 3px rgba(255, 87, 34, 0.1);
          }
        }

        :deep(.t-input__inner) {
          font-size: $font-md;
          color: $text-primary;
        }

        :deep(.t-input__placeholder) {
          color: $text-placeholder;
        }
      }
    }
  }

  // 空状态
  .empty-items {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: $spacing-xl;
    color: $text-placeholder;

    .empty-icon {
      font-size: 48px;
      margin-bottom: $spacing-md;
      opacity: 0.5;
    }

    .empty-text {
      font-size: $font-sm;
      margin-bottom: $spacing-md;
    }

    .add-product-btn {
      margin-top: $spacing-sm;
    }
  }

  // 采购商品列表
  .items-list {
    display: flex;
    flex-direction: column;
    gap: $spacing-md;

    // 商品分组
    .product-group {
      background: #fafafa;
      border-radius: $radius-md;
      border: 1px solid rgba(0, 0, 0, 0.06);
      overflow: hidden;

      // 分组头部
      .group-header {
        display: flex;
        flex-direction: column;
        gap: $spacing-sm;
        padding: $spacing-md;
        background: #f5f5f5;
        border-bottom: 1px solid rgba(0, 0, 0, 0.06);

        // 顶部行：商品名称 + 删除图标
        .group-top-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: $spacing-sm;

          .group-name {
            flex: 1;
            font-size: $font-md;
            color: $text-primary;
            font-weight: 600;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .group-delete-icon {
            flex-shrink: 0;
            font-size: 18px;
            color: $text-placeholder;
            cursor: pointer;
            transition: color 0.2s;

            &:hover {
              color: $error-color;
            }
          }
        }

        // 底部行：采购价输入 + 数量统计
        .group-price-row {
          display: flex;
          align-items: center;
          gap: $spacing-sm;

          .price-left {
            display: flex;
            align-items: center;
            gap: $spacing-sm;
            flex: 1;
            min-width: 0;

            .group-price-label {
              flex-shrink: 0;
              font-size: $font-sm;
              color: $text-secondary;
              white-space: nowrap;
            }

            .price-input-wrap {
              display: flex;
              align-items: center;
              background: #fff;
              border: 1px solid rgba(0, 0, 0, 0.1);
              border-radius: $radius-sm;
              padding: 0 $spacing-sm;
              height: 32px;
              min-width: 80px;
              max-width: 120px;

              .price-prefix {
                flex-shrink: 0;
                font-size: $font-sm;
                color: $text-secondary;
                margin-right: 2px;
              }

              .price-input {
                flex: 1;
                border: none;
                outline: none;
                font-size: $font-md;
                color: $text-primary;
                background: transparent;
                text-align: left;
                min-width: 0;

                &::placeholder {
                  color: $text-placeholder;
                }

                &:focus {
                  outline: none;
                }

                // 隐藏数字输入框的箭头
                &::-webkit-outer-spin-button,
                &::-webkit-inner-spin-button {
                  -webkit-appearance: none;
                  margin: 0;
                }

                &[type='number'] {
                  -moz-appearance: textfield;
                }
              }
            }
          }

          .group-spec-count {
            flex-shrink: 0;
            font-size: $font-sm;
            color: $text-secondary;
            white-space: nowrap;
          }
        }
      }

      // 规格卡片
      .item-card {
        padding: $spacing-md;
        border-bottom: 1px solid rgba(0, 0, 0, 0.04);

        &:last-child {
          border-bottom: none;
        }

        .item-spec {
          display: flex;
          align-items: center;
          gap: $spacing-sm;
          margin-bottom: $spacing-md;

          .spec-tag {
            padding: 2px 8px;
            border-radius: 3px;
            font-size: $font-xs;
            background: rgba(0, 0, 0, 0.04);
            color: $text-secondary;
          }

          .spec-stock {
            font-size: $font-xs;
            color: $text-placeholder;
          }
        }

        .item-row {
          display: flex;
          gap: $spacing-md;

          .item-field {
            flex: 1;

            .item-input {
              width: 100%;
              height: 36px;
              padding: $spacing-sm $spacing-md;
              border: 1px solid rgba(0, 0, 0, 0.1);
              border-radius: $radius-sm;
              font-size: $font-sm;
              color: $text-primary;
              background: #fff;
              transition: all 0.3s ease;

              &:focus {
                border-color: $primary-color;
                box-shadow: 0 0 0 2px rgba(255, 87, 34, 0.1);
                outline: none;
              }

              &::placeholder {
                color: $text-placeholder;
                font-size: $font-xs;
              }
            }
          }

          .total-field {
            display: flex;
            flex-direction: column;
            justify-content: flex-end;

            .item-total {
              font-size: $font-md;
              color: $text-primary;
              font-weight: 600;
              text-align: right;
              height: 36px;
              line-height: 36px;
            }
          }
        }
      }
    }

    .add-more-row {
      display: flex;
      justify-content: center;
      padding: $spacing-md 0;
    }
  }

  // 采购类型选项
  .purchase-type-options {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .purchase-type-option {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    border-radius: 8px;
    border: 1px solid rgba(0, 0, 0, 0.08);
    background: #fafafa;
    cursor: pointer;
    transition: all 0.2s ease;

    .type-radio-icon {
      font-size: 20px;
      color: #d9d9d9;
      transition: color 0.2s;
      flex-shrink: 0;
    }

    span {
      font-size: 14px;
      color: #333;
      white-space: nowrap;
    }

    .type-hint {
      font-size: 12px;
      color: #999;
      margin-left: auto;
      white-space: nowrap;
    }

    &.active {
      border-color: #ff9800;
      background: rgba(255, 152, 0, 0.04);

      .type-radio-icon {
        color: #ff9800;
      }
    }
  }

  // 汇总卡片
  .summary-card {
    .summary-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: $spacing-sm 0;

      .summary-label {
        font-size: $font-sm;
        color: $text-secondary;
      }

      .summary-value {
        font-size: $font-md;
        color: $text-primary;
        font-weight: 500;
      }
    }

    .total-row {
      border-top: 1px solid rgba(0, 0, 0, 0.06);
      padding-top: $spacing-md;
      margin-top: $spacing-sm;

      .total-amount {
        font-size: $font-xl;
        color: $warning-color;
        font-weight: 700;
      }
    }
  }

  // 底部操作栏
  .action-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: #fff;
    padding: $spacing-md $spacing-lg;
    padding-bottom: calc($spacing-md + $safe-area-bottom);
    display: flex;
    gap: $spacing-md;
    box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.04);
    z-index: 100;

    .cancel-btn {
      flex: 1;
      border-radius: $radius-md;
      font-size: $font-md;
      font-weight: 500;
    }

    .save-btn {
      flex: 2;
      border-radius: $radius-md;
      font-size: $font-md;
      font-weight: 500;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: $spacing-sm;
      background: linear-gradient(135deg, $warning-color 0%, rgba($warning-color, 0.8) 100%);
      box-shadow: 0 2px 8px rgba(255, 152, 0, 0.3);
      transition: all 0.3s ease;

      :deep(.t-button__text) {
        display: flex;
        align-items: center;
        gap: $spacing-sm;
      }

      &:not(:disabled):hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(255, 152, 0, 0.4);
      }

      &:disabled {
        opacity: 0.5;
        box-shadow: none;
      }
    }
  }

  // 商品选择弹窗
  .product-picker-dialog {
    :deep(.t-dialog__content) {
      background: $bg-white;
      border-radius: $radius-lg;
      padding: 0;
    }

    :deep(.t-dialog__header) {
      padding: $spacing-md $spacing-lg;
      font-size: $font-md;
      font-weight: 600;
      color: $text-primary;
      border-bottom: 1px solid $border-light;
    }

    :deep(.t-dialog__body) {
      padding: 0;
    }

    :deep(.t-dialog__close) {
      display: none;
    }
  }

  .picker-container {
    width: 100%;

    .picker-search {
      padding: $spacing-md $spacing-lg;
      border-bottom: 1px solid $border-lighter;
    }

    .picker-list {
      max-height: 400px;
      overflow-y: auto;
      padding: $spacing-md;

      .picker-product {
        margin-bottom: $spacing-md;

        .picker-product-name {
          font-size: $font-md;
          font-weight: 500;
          color: $text-primary;
          margin-bottom: $spacing-sm;
        }

        .picker-sku-list {
          display: flex;
          flex-wrap: wrap;
          gap: $spacing-sm;

          .picker-sku-item {
            display: flex;
            align-items: center;
            gap: 4px;
            padding: 6px 12px;
            border-radius: $radius-md;
            border: 1px solid rgba(0, 0, 0, 0.08);
            background: #fafafa;
            cursor: pointer;
            transition: all 0.2s ease;

            .sku-color,
            .sku-size {
              font-size: $font-xs;
              color: $text-secondary;
            }

            .sku-stock {
              font-size: 10px;
              color: $text-placeholder;
            }

            .sku-check {
              font-size: 16px;
              color: $warning-color;
              margin-left: 4px;
            }

            &:active {
              background: rgba(255, 152, 0, 0.05);
            }

            &.selected {
              border-color: $warning-color;
              background: rgba(255, 152, 0, 0.05);
            }
          }
        }
      }

      .picker-empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 40px 0;
        color: $text-placeholder;
        font-size: $font-sm;

        .picker-empty-icon {
          font-size: 32px;
          margin-bottom: $spacing-sm;
          opacity: 0.5;
        }
      }
    }

    .picker-footer {
      display: flex;
      padding: $spacing-md $spacing-lg;
      border-top: 1px solid $border-lighter;

      .t-button {
        flex: 1;
        border-radius: $radius-md;
      }
    }
  }
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
