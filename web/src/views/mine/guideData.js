/**
 * 使用说明静态数据
 * 内容与视图分离，后续维护只需修改本文件
 * highlight 字段会在页面上渲染为主色胶囊标签，用于标注真实按钮/字段名称
 */
export const guideTabs = ['功能操作指引', '误操作补救方法', '常见问题排查']

/**
 * Tab 1：功能操作指引
 * 按业务主线排序
 */
export const guideModules = [
  {
    id: 'billing',
    icon: 'edit-1',
    title: '批发开单',
    flow: [
      { icon: 'shop', label: '选商品' },
      { icon: 'palette', label: '选规格数量' },
      { icon: 'user', label: '选客户/散客' },
      { icon: 'check-circle', label: '结算' },
      { icon: 'layers', label: '库存自动扣减' }
    ],
    steps: [
      { text: '进入开单页，点击商品卡片跳转', highlight: '选择规格' },
      { text: '勾选颜色尺码并填写数量，点击', highlight: '加入购物车' },
      { text: '购物车中需先选择客户，未选客户时所有支付状态禁用、无法结算，点击结算会提示', highlight: '请先选择客户或散客' },
      { text: '选择散客后支付状态自动设为', highlight: '已结清' },
      { text: '散客订单必须选择已结清，选择其他状态会拦截提示' },
      { text: '给记账客户开单时可选全部付清、未付款、部分付款；部分付款需填写已付金额，剩余金额自动计入欠款' },
      { text: '支持整单折扣与抹零金额，确认无误后点击', highlight: '结算' },
      { text: '开单成功后库存自动扣减，无需手动修改库存' }
    ]
  },
  {
    id: 'return',
    icon: 'rollback',
    title: '客户退货',
    flow: [
      { icon: 'shop', label: '选商品' },
      { icon: 'rollback', label: '勾退货数量' },
      { icon: 'cart', label: '退货清单' },
      { icon: 'user', label: '关联客户' },
      { icon: 'check-circle', label: '提交' }
    ],
    steps: [
      { text: '在退货页搜索商品（支持按名称、供应商搜索），点击商品卡片' },
      { text: '勾选退货规格和数量，退货数量不受库存限制，最大 9999' },
      { text: '点击', highlight: '添加退货商品', textAfter: '，商品进入退货清单' },
      { text: '在退货清单中确认明细，关联客户后提交' },
      { text: '退货金额自动从利润中扣除，商品不收回、库存不回增' }
    ]
  },
  {
    id: 'product',
    icon: 'shop',
    title: '商品管理',
    flow: [
      { icon: 'edit', label: '填名称价格' },
      { icon: 'palette', label: '批量加规格' },
      { icon: 'save', label: '保存' },
      { icon: 'cart', label: '采购入库增库存' }
    ],
    steps: [
      { text: '商品页点击添加按钮进入添加商品' },
      { text: '填写商品名称（全局唯一，重复会被拦截）、分类、统一售价，选择供应商' },
      { text: '批量添加规格：输入颜色（逗号分隔）和尺码（逗号分隔）；尺码支持快捷按钮 170-190、105-125 一键追加连续尺码，多次点击叠加不覆盖' },
      { text: '新添加的商品各规格库存为 0，需通过采购入库增加库存' },
      { text: '成本价不可手动填写，由采购订单自动按加权平均计算' },
      { text: '编辑商品时成本价不可修改，只能通过采购调整' },
      { text: '删除商品为永久删除，同时清除商品图片；历史订单和采购记录不受影响' }
    ]
  },
  {
    id: 'purchase',
    icon: 'cart',
    title: '采购管理',
    flow: [
      { icon: 'cart', label: '新增采购' },
      { icon: 'save', label: '提交' },
      { icon: 'time', label: '待入库' },
      { icon: 'check-circle', label: '入库' },
      { icon: 'refresh', label: '库存+成本更新' }
    ],
    steps: [
      { text: '在供应商管理中先添加供应商，点击供应商进入详情页' },
      { text: '详情页点击', highlight: '新增采购', textAfter: '，选择商品勾选规格' },
      { text: '规格数量非必填：未填数量的规格不保存、不计入库存，但至少一项规格需填写数量' },
      { text: '提交后采购订单为待入库状态，点击', highlight: '入库', textAfter: '后库存增加，成本价自动按加权平均重算' },
      { text: '已入库订单可撤回：库存和成本自动回滚至入库前状态' }
    ]
  },
  {
    id: 'inventory',
    icon: 'layers',
    title: '库存管理',
    flow: [
      { icon: 'layers', label: '查看库存' },
      { icon: 'edit', label: '盘点修正' },
      { icon: 'error-circle', label: '预警≤3' },
      { icon: 'cart', label: '采购补货' }
    ],
    steps: [
      { text: '库存页展示所有商品规格的实时库存，销售自动减、采购自动加' },
      { text: '点击', highlight: '库存盘点', textAfter: '，录入实际清点数量，保存后系统按差异自动修正库存' },
      { text: '库存数量小于等于 3 件的商品进入', highlight: '库存预警', textAfter: '列表，建议及时采购补货' }
    ]
  },
  {
    id: 'customer',
    icon: 'user',
    title: '客户管理',
    flow: [
      { icon: 'user-add', label: '添加客户' },
      { icon: 'edit-1', label: '开单/退货' },
      { icon: 'chart-bar', label: '对账' },
      { icon: 'edit', label: '订单可编辑' }
    ],
    steps: [
      { text: '客户页添加客户：姓名必填，手机号、备注选填；散客自动置顶显示无需添加' },
      { text: '点击客户进入详情页，可查看订单记录、利润统计和欠款情况' },
      { text: '详情页点击', highlight: '对账', textAfter: '，核对一段时间内的销售、退货、欠款明细' },
      { text: '订单填错可在客户详情中点击订单进入', highlight: '编辑订单', textAfter: '，修改后库存、利润、账目自动同步更新' },
      { text: '欠款核对页集中查看所有未付清客户的欠款明细' }
    ]
  },
  {
    id: 'accounts',
    icon: 'chart-bar',
    title: '数据统计',
    flow: [
      { icon: 'chart-bar', label: '汇总数据' },
      { icon: 'shop', label: '商品盈亏' },
      { icon: 'user', label: '客户利润' },
      { icon: 'arrow-right', label: '利润详情' }
    ],
    formulas: [
      {
        title: '商品盈亏明细利润',
        chips: [
          { t: '销售额' }, { op: '−' }, { t: '库存成本' }, { op: '−' }, { t: '退货金额' }, { op: '=' }, { t: '利润', result: true }
        ]
      },
      {
        title: '客户利润统计',
        chips: [
          { t: '销售额' }, { op: '−' }, { t: '销售成本' }, { op: '−' }, { t: '退货金额' }, { op: '=' }, { t: '利润', result: true }
        ]
      },
      {
        title: '成本价（加权平均）',
        chips: [
          { t: '已入库采购总金额' }, { op: '÷' }, { t: '总数量' }, { op: '=' }, { t: '成本价', result: true }
        ]
      }
    ],
    steps: [
      { text: '数据统计页查看销售额、利润、退货等汇总数据' },
      { text: '商品盈亏明细：利润 = 销售额 - 库存成本 - 退货金额' },
      { text: '客户利润统计：利润 = 销售额 - 销售成本 - 退货金额' },
      { text: '成本价 = 所有已入库采购总金额 ÷ 总数量（加权平均），采购变动后自动重算' },
      { text: '点击商品可进入利润详情查看每个规格的销售、成本、利润明细' }
    ]
  },
  {
    id: 'record',
    icon: 'history',
    title: '操作记录',
    flow: [
      { icon: 'edit-1', label: '日常操作' },
      { icon: 'save', label: '自动记录' },
      { icon: 'history', label: '查单据详情' }
    ],
    steps: [
      { text: '所有销售、退货、采购、盘点操作均自动记录，含操作时间和数据变化' },
      { text: '首页近期操作模块点击记录可查看单据详情，销售单详情含利润显示' },
      { text: '首页', highlight: '今日销售额', textAfter: '卡片可进入今日销售单列表，查看当日订单数、销售额和利润汇总' }
    ]
  }
]

/**
 * Tab 2：误操作补救方法
 */
export const rescueScenarios = [
  {
    id: 'rescue-purchase',
    icon: 'error-circle',
    title: '采购订单已入库，发现填错了',
    flow: [
      { icon: 'rollback', label: '点击撤回' },
      { icon: 'layers', label: '库存回滚' },
      { icon: 'calculator', label: '成本恢复' },
      { icon: 'time', label: '订单回待入库' }
    ],
    desc: [
      '进入对应供应商详情页，找到该采购订单点击「撤回」。',
      '系统自动回滚：库存恢复至入库前数量（不足部分自动修正为 0，不会出现负数），成本价恢复至入库前水平。',
      '撤回后订单显示为待入库状态，可直接删除或重新入库。'
    ],
    tag: { text: '可撤回', type: 'success' }
  },
  {
    id: 'rescue-purchase-pending',
    icon: 'delete',
    title: '采购订单还没入库，填错了',
    flow: [
      { icon: 'delete', label: '直接删除' },
      { icon: 'check-circle', label: '库存成本无影响' }
    ],
    desc: [
      '待入库订单直接删除即可，不影响库存、成本和账目，无任何副作用。'
    ],
    tag: { text: '直接删除', type: 'success' }
  },
  {
    id: 'rescue-order',
    icon: 'edit',
    title: '销售订单数量或客户填错了',
    flow: [
      { icon: 'edit', label: '进入编辑订单' },
      { icon: 'save', label: '保存修改' },
      { icon: 'refresh', label: '库存利润账目自动同步' }
    ],
    desc: [
      '进入客户详情页，找到对应订单点击「编辑」。',
      '修改商品数量或规格后保存，系统自动同步修正库存、利润和账目数据，无需手动调整。'
    ],
    tag: { text: '可编辑', type: 'success' }
  },
  {
    id: 'rescue-return',
    icon: 'rollback',
    title: '退货录错了数量或商品',
    flow: [
      { icon: 'rollback', label: '退货已录入' },
      { icon: 'edit-1', label: '重新开单冲正' },
      { icon: 'check-circle', label: '利润自动修正' }
    ],
    desc: [
      '退货数量不受库存限制（最大 9999），录入错误不会损坏库存数据。',
      '重新开一笔正确的销售订单冲正即可；退货金额只影响利润统计，不改库存。'
    ],
    tag: { text: '冲正处理', type: 'warning' }
  },
  {
    id: 'rescue-product-delete',
    icon: 'shop',
    title: '商品误删了怎么办',
    flow: [
      { icon: 'delete', label: '商品删除' },
      { icon: 'image', label: '图片清除' },
      { icon: 'error-circle', label: '无法恢复' }
    ],
    desc: [
      '商品删除为永久删除（含商品图片），无法恢复，删除前请确认。',
      '历史销售订单和采购记录不受影响，单据中的商品名称和规格仍正常显示。',
      '如需继续销售该商品，重新添加商品并补录采购入库即可。'
    ],
    tag: { text: '不可恢复', type: 'danger' }
  },
  {
    id: 'rescue-stock',
    icon: 'layers',
    title: '库存数不对了',
    flow: [
      { icon: 'layers', label: '库存盘点' },
      { icon: 'edit', label: '录实际数量' },
      { icon: 'refresh', label: '差异自动修正' }
    ],
    desc: [
      '优先使用「库存盘点」功能：录入实际清点数量，系统自动按差异修正。',
      '盘点记录会写入操作记录，可追溯修正历史。'
    ],
    tag: { text: '盘点修正', type: 'success' }
  }
]

/**
 * Tab 3：常见问题排查
 */
export const faqs = [
  {
    id: 'faq-cost',
    q: '成本价为什么不能手动修改？',
    formulas: [
      {
        title: '成本价自动计算',
        chips: [
          { t: '已入库采购总金额' }, { op: '÷' }, { t: '总数量' }, { op: '=' }, { t: '成本价', result: true }
        ]
      }
    ],
    a: '成本价由系统按加权平均自动计算：成本价 = 所有已入库采购订单总金额 ÷ 所有已入库采购订单总数量。每次采购入库或撤回后自动重算，手动修改会导致利润统计失真，因此编辑商品时成本价不可改。'
  },
  {
    id: 'faq-profit',
    q: '利润是怎么计算的？',
    formulas: [
      {
        title: '商品盈亏明细',
        chips: [
          { t: '销售额' }, { op: '−' }, { t: '库存成本' }, { op: '−' }, { t: '退货金额' }, { op: '=' }, { t: '利润', result: true }
        ]
      },
      {
        title: '客户利润统计',
        chips: [
          { t: '销售额' }, { op: '−' }, { t: '销售成本' }, { op: '−' }, { t: '退货金额' }, { op: '=' }, { t: '利润', result: true }
        ]
      }
    ],
    a: '两个维度公式不同：商品盈亏明细的利润 = 销售额 - 库存成本（库存数量 × 单位成本价）- 退货金额；客户利润统计的利润 = 销售额 - 销售成本（销售数量 × 成本价）- 退货金额。退货金额从利润中直接扣除。'
  },
  {
    id: 'faq-warning',
    q: '库存预警什么时候触发？',
    a: '商品总库存数量小于等于 3 件时，自动进入库存预警列表。可在库存页点击「库存预警」查看全部预警商品。'
  },
  {
    id: 'faq-walkin',
    q: '散客开单为什么只能选"已结清"？',
    a: '散客没有客户档案，无法挂账追踪欠款，因此散客订单必须为全部付清状态。选择散客后系统自动设为已结清；如需欠款，请先在客户管理中建档再开单。'
  },
  {
    id: 'faq-settle',
    q: '结算按钮点了没反应？',
    a: '未选择客户时支付状态全部禁用、无法结算，点击结算会提示「请先选择客户或散客」。请先在购物车中选择具体客户，或选择散客状态。'
  },
  {
    id: 'faq-name-duplicate',
    q: '保存商品时提示名称已存在？',
    a: '商品名称全局唯一（前后端双重校验，首尾空格不影响判断）。编辑商品时校验会排除当前商品自身，其他商品占用的名称无法使用，请更换名称。'
  },
  {
    id: 'faq-price',
    q: '商品价格和规格价格是什么关系？',
    a: '同一商品所有规格（颜色尺码）统一使用一个售价，在「基本信息」模块中设置，规格库存模块不再单独定价，改价只需改一处。'
  },
  {
    id: 'faq-purchase-qty',
    q: '采购时没填数量的规格去哪了？',
    a: '采购订单中未填写数量的规格不会保存、不计入库存。提交时至少需要一项规格填写数量，否则无法保存。'
  }
]
