/**
 * 数据统计控制器（MySQL版）
 * 从数据库获取销售、退货、利润等统计数据
 */
const db = require('../config/database');

/**
 * 获取数据统计
 * GET /api/accounts/statistics?period=month&offset=0
 * period: month | year
 * offset: 0=当前, -1=上一个, 1=下一个
 */
const getStatistics = async (req, res, next) => {
  try {
    const period = req.query.period || 'month';
    const offset = parseInt(req.query.offset) || 0;

    // 计算时间范围
    const now = new Date();
    let startDate, endDate, label;

    if (period === 'month') {
      const base = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      startDate = new Date(base.getFullYear(), base.getMonth(), 1);
      endDate = new Date(base.getFullYear(), base.getMonth() + 1, 1);
      label = `${base.getFullYear()}年${base.getMonth() + 1}月`;
    } else {
      const year = now.getFullYear() + offset;
      startDate = new Date(year, 0, 1);
      endDate = new Date(year + 1, 0, 1);
      label = `${year}年`;
    }

    const startStr = startDate.toISOString().slice(0, 10);
    const endStr = endDate.toISOString().slice(0, 10);

    // 查询销售订单统计
    const salesResult = await db.query(
      `SELECT 
        COUNT(*) as order_count,
        COALESCE(SUM(total_amount), 0) as sales_amount,
        COALESCE(SUM(paid_amount), 0) as paid_amount,
        COALESCE(SUM(debt_amount), 0) as debt_amount
       FROM sales_orders 
       WHERE created_at >= ? AND created_at < ?`,
      [startStr, endStr]
    );

    // 查询销售商品数量（按销售日期统计，用于展示销量）
    const salesItemsResult = await db.query(
      `SELECT
        COALESCE(SUM(soi.quantity), 0) as sales_count
       FROM sales_order_items soi
       JOIN sales_orders so ON soi.order_id = so.id
       WHERE so.created_at >= ? AND so.created_at < ?`,
      [startStr, endStr]
    );

    // 查询利润归集数据（成本为动态有效成本）
    // 利润归属日期 = MAX(销售日期, 商品进货时间)：提前售卖未来进货的商品时，其销售额与成本归集到进货时间所在期间
    // 销售额按订单实收总额占比折算（保留整单折扣/抹零影响）
    // 性能：进货成本与归属时间按商品预聚合后 JOIN，避免逐行关联子查询导致超时
    const profitBaseResult = await db.query(
      `SELECT
        COALESCE(SUM(soi.quantity * soi.price * (so.total_amount / NULLIF(ot.order_item_total, 0))), 0) as attributed_sales_amount,
        COALESCE(SUM(soi.quantity * COALESCE(pc.avg_cost, p.cost_price)), 0) as attributed_cost_amount
       FROM sales_order_items soi
       JOIN sales_orders so ON soi.order_id = so.id
       JOIN (
         SELECT order_id, SUM(quantity * price) as order_item_total
         FROM sales_order_items
         GROUP BY order_id
       ) ot ON ot.order_id = so.id
       LEFT JOIN skus s ON s.id = soi.sku_id
       LEFT JOIN products p ON p.id = s.product_id
       LEFT JOIN (
         SELECT
           oi2.product_id,
           MIN(o2.stock_in_time) as first_stock_in_time,
           SUM(CASE WHEN o2.stock_in_time IS NULL OR o2.stock_in_time <= NOW() THEN oi2.total_price ELSE 0 END) /
           NULLIF(SUM(CASE WHEN o2.stock_in_time IS NULL OR o2.stock_in_time <= NOW() THEN oi2.quantity ELSE 0 END), 0) as avg_cost
         FROM purchase_order_items oi2
         JOIN purchase_orders o2 ON oi2.order_id = o2.id
         WHERE o2.status = 'completed'
         GROUP BY oi2.product_id
       ) pc ON pc.product_id = s.product_id
       WHERE GREATEST(so.created_at, COALESCE(pc.first_stock_in_time, so.created_at)) >= ?
         AND GREATEST(so.created_at, COALESCE(pc.first_stock_in_time, so.created_at)) < ?`,
      [startStr, endStr]
    );

    // 查询退货统计
    const returnResult = await db.query(
      `SELECT
        COUNT(*) as return_count,
        COALESCE(SUM(total_amount), 0) as return_amount
       FROM return_orders
       WHERE created_at >= ? AND created_at < ?`,
      [startStr, endStr]
    );

    // 查询退货商品数量
    const returnItemsResult = await db.query(
      `SELECT
        COALESCE(SUM(roi.quantity), 0) as return_count
       FROM return_order_items roi
       JOIN return_orders ro ON roi.order_id = ro.id
       WHERE ro.created_at >= ? AND ro.created_at < ?`,
      [startStr, endStr]
    );

    const salesRow = salesResult[0] || {};
    const salesItemsRow = salesItemsResult[0] || {};
    const profitBaseRow = profitBaseResult[0] || {};
    const returnRow = returnResult[0] || {};
    const returnItemsRow = returnItemsResult[0] || {};

    const salesAmount = Number(salesRow.sales_amount) || 0;
    const returnAmount = Number(returnRow.return_amount) || 0;
    // 利润归集口径：按归属日期（MAX(销售日期, 进货时间)）统计的销售额与成本
    const attributedSalesAmount = Number(profitBaseRow.attributed_sales_amount) || 0;
    const costAmount = Number(profitBaseRow.attributed_cost_amount) || 0;
    const salesCount = Number(salesItemsRow.sales_count) || 0;
    const returnItemCount = Number(returnItemsRow.return_count) || 0;

    // 利润 = 归集销售额 - 归集成本 - 退货金额
    // 退货后商品不收回，退货金额作为成本从利润中扣除
    const profit = attributedSalesAmount - costAmount - returnAmount;

    res.json({
      success: true,
      data: {
        period,
        offset,
        label,
        startDate: startStr,
        endDate: endStr,
        profit: profit,
        salesCount: salesCount - returnItemCount,
        salesAmount: salesAmount - returnAmount,
        orderCount: Number(salesRow.order_count) || 0,
        // 明细
        salesAmountGross: salesAmount,
        returnAmount: returnAmount,
        costAmount: costAmount,
        paidAmount: Number(salesRow.paid_amount) || 0,
        debtAmount: Number(salesRow.debt_amount) || 0
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 获取今日数据统计
 * GET /api/accounts/today
 */
const getTodayStatistics = async (req, res, next) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    // 今日销售
    const salesResult = await db.query(
      `SELECT 
        COUNT(*) as order_count,
        COALESCE(SUM(total_amount), 0) as sales_amount
       FROM sales_orders 
       WHERE DATE(created_at) = ?`,
      [today]
    );

    // 今日销售商品数量
    const salesItemsResult = await db.query(
      `SELECT 
        COALESCE(SUM(soi.quantity), 0) as sales_count
       FROM sales_order_items soi
       JOIN sales_orders so ON soi.order_id = so.id
       WHERE DATE(so.created_at) = ?`,
      [today]
    );

    // 今日退货
    const returnResult = await db.query(
      `SELECT 
        COUNT(*) as return_count,
        COALESCE(SUM(total_amount), 0) as return_amount
       FROM return_orders 
       WHERE DATE(created_at) = ?`,
      [today]
    );

    // 今日退货商品数量
    const returnItemsResult = await db.query(
      `SELECT 
        COALESCE(SUM(roi.quantity), 0) as return_count
       FROM return_order_items roi
       JOIN return_orders ro ON roi.order_id = ro.id
       WHERE DATE(ro.created_at) = ?`,
      [today]
    );

    const salesRow = salesResult[0] || {};
    const salesItemsRow = salesItemsResult[0] || {};
    const returnRow = returnResult[0] || {};
    const returnItemsRow = returnItemsResult[0] || {};

    const salesAmount = Number(salesRow.sales_amount) || 0;
    const returnAmount = Number(returnRow.return_amount) || 0;
    const salesCount = Number(salesItemsRow.sales_count) || 0;
    const returnCount = Number(returnItemsRow.return_count) || 0;

    res.json({
      success: true,
      data: {
        salesAmount: salesAmount - returnAmount,
        salesCount: salesCount - returnCount,
        orderCount: Number(salesRow.order_count) || 0
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 获取账目记录列表（保留兼容）
 * GET /api/accounts/records
 */
const getAccountRecords = async (req, res, next) => {
  try {
    const { type, category, startDate, endDate } = req.query;

    let sql = 'SELECT * FROM account_records WHERE 1=1';
    const params = [];

    if (type) {
      sql += ' AND type = ?';
      params.push(type);
    }
    if (category) {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (startDate) {
      sql += ' AND created_at >= ?';
      params.push(startDate);
    }
    if (endDate) {
      sql += ' AND created_at <= ?';
      params.push(endDate);
    }

    sql += ' ORDER BY created_at DESC';

    const records = await db.query(sql, params);

    const totalIncome = records.filter(r => r.type === 'income')
      .reduce((sum, r) => sum + Number(r.amount), 0);
    const totalExpense = records.filter(r => r.type === 'expense')
      .reduce((sum, r) => sum + Number(r.amount), 0);

    res.json({
      success: true,
      data: records,
      total: records.length,
      statistics: {
        totalIncome,
        totalExpense,
        netAmount: totalIncome - totalExpense
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 手动记账
 * POST /api/accounts/records
 */
const createAccountRecord = async (req, res, next) => {
  try {
    const { type, category, amount, remark } = req.body;

    if (!type || !category || !amount) {
      return res.status(400).json({
        success: false,
        error: { message: '类型、分类和金额不能为空' }
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        error: { message: '金额必须大于0' }
      });
    }

    const id = `acc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    await db.query(
      `INSERT INTO account_records (id, type, category, amount, remark, created_at)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [id, type, category, amount, remark || '']
    );

    res.status(201).json({
      success: true,
      data: { id, type, category, amount, remark },
      message: '账目记录创建成功'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 获取商品利润详情（全部历史数据）
 * GET /api/accounts/profit-detail
 */
const getProfitDetail = async (req, res, next) => {
  try {
    // 首先获取所有商品及其SKU信息（含成本价和库存）
    // 有效成本按商品预聚合后 JOIN，避免逐行关联子查询
    const allProducts = await db.query(
      `SELECT
        p.id as product_id,
        p.name as product_name,
        COALESCE(pc.avg_cost, p.cost_price) as product_cost_price,
        s.id as sku_id,
        s.color,
        s.size,
        s.stock
       FROM products p
       LEFT JOIN skus s ON p.id = s.product_id
       LEFT JOIN (
         SELECT
           oi2.product_id,
           SUM(CASE WHEN o2.stock_in_time IS NULL OR o2.stock_in_time <= NOW() THEN oi2.total_price ELSE 0 END) /
           NULLIF(SUM(CASE WHEN o2.stock_in_time IS NULL OR o2.stock_in_time <= NOW() THEN oi2.quantity ELSE 0 END), 0) as avg_cost
         FROM purchase_order_items oi2
         JOIN purchase_orders o2 ON oi2.order_id = o2.id
         WHERE o2.status = 'completed'
         GROUP BY oi2.product_id
       ) pc ON pc.product_id = p.id
       WHERE p.status = 'active'
       ORDER BY p.name, s.color, s.size`
    );

    // 查询每个商品的销售统计（销售额 + 成本）
    // 成本价统一使用动态有效成本（按进货入库时间过滤的简单加权平均，未来入库的订单成本暂不计入），确保与前端显示一致
    // 有效成本按商品预聚合后 JOIN，避免逐行关联子查询导致超时
    const salesDetail = await db.query(
      `SELECT
        soi.product_name,
        soi.color,
        soi.size,
        COALESCE(SUM(soi.quantity), 0) as sales_count,
        COALESCE(SUM(soi.quantity * soi.price), 0) as sales_amount,
        COALESCE(SUM(soi.quantity * COALESCE(pc.avg_cost, p2.cost_price)), 0) as cost_amount
       FROM sales_order_items soi
       JOIN sales_orders so ON soi.order_id = so.id
       LEFT JOIN skus s2 ON s2.id = soi.sku_id
       LEFT JOIN products p2 ON p2.id = s2.product_id
       LEFT JOIN (
         SELECT
           oi2.product_id,
           SUM(CASE WHEN o2.stock_in_time IS NULL OR o2.stock_in_time <= NOW() THEN oi2.total_price ELSE 0 END) /
           NULLIF(SUM(CASE WHEN o2.stock_in_time IS NULL OR o2.stock_in_time <= NOW() THEN oi2.quantity ELSE 0 END), 0) as avg_cost
         FROM purchase_order_items oi2
         JOIN purchase_orders o2 ON oi2.order_id = o2.id
         WHERE o2.status = 'completed'
         GROUP BY oi2.product_id
       ) pc ON pc.product_id = s2.product_id
       GROUP BY soi.product_name, soi.color, soi.size`
    );

    // 查询每个商品的退货统计
    const returnDetail = await db.query(
      `SELECT
        roi.product_name,
        roi.color,
        roi.size,
        COALESCE(SUM(roi.quantity), 0) as return_count,
        COALESCE(SUM(roi.quantity * roi.price), 0) as return_amount
       FROM return_order_items roi
       JOIN return_orders ro ON roi.order_id = ro.id
       GROUP BY roi.product_name, roi.color, roi.size`
    );

    // 初始化所有商品和SKU（确保所有已创建的商品都显示）
    const productMap = new Map();

    // 先添加所有商品及其SKU，并记录单位成本价和库存
    allProducts.forEach(item => {
      if (item.sku_id) {
        const key = `${item.product_name}|${item.color}|${item.size}`;
        const stock = Number(item.stock) || 0;
        const unitCostPrice = Number(item.product_cost_price) || 0;
        productMap.set(key, {
          productName: item.product_name,
          color: item.color,
          size: item.size,
          stock: stock,
          unitCostPrice: unitCostPrice,
          // 库存成本 = 库存数量 × 单位成本价（所有商品都显示）
          stockCostAmount: stock * unitCostPrice,
          // 销售成本（用于计算利润）
          salesCostAmount: 0,
          salesCount: 0,
          salesAmount: 0,
          returnCount: 0,
          returnAmount: 0
        });
      }
    });

    // 处理销售数据
    salesDetail.forEach(item => {
      const key = `${item.product_name}|${item.color}|${item.size}`;
      if (productMap.has(key)) {
        const existing = productMap.get(key);
        existing.salesCount = Number(item.sales_count) || 0;
        existing.salesAmount = Number(item.sales_amount) || 0;
        // 销售成本 = 销售数量 × 单位成本价
        existing.salesCostAmount = existing.salesCount * existing.unitCostPrice;
      }
    });

    // 处理退货数据
    returnDetail.forEach(item => {
      const key = `${item.product_name}|${item.color}|${item.size}`;
      if (productMap.has(key)) {
        const existing = productMap.get(key);
        existing.returnCount = Number(item.return_count) || 0;
        existing.returnAmount = Number(item.return_amount) || 0;
      }
    });

    // 计算利润并按商品名分组
    const productGroups = {};
    productMap.forEach(item => {
      const netSalesCount = item.salesCount - item.returnCount;
      const netSalesAmount = item.salesAmount - item.returnAmount;

      // 利润 = 销售额 - 库存成本 - 退货金额
      const profit = item.salesAmount - item.stockCostAmount - item.returnAmount;

      if (!productGroups[item.productName]) {
        productGroups[item.productName] = {
          productName: item.productName,
          specs: [],
          totalSalesCount: 0,
          totalSalesAmount: 0,
          totalStockCostAmount: 0,
          totalSalesCostAmount: 0,
          totalReturnCount: 0,
          totalReturnAmount: 0,
          totalProfit: 0,
          unitCostPrice: item.unitCostPrice
        };
      }

      productGroups[item.productName].specs.push({
        color: item.color,
        size: item.size,
        stock: item.stock,
        unitCostPrice: item.unitCostPrice,
        salesCount: netSalesCount,
        salesAmount: netSalesAmount,
        stockCostAmount: item.stockCostAmount,
        salesCostAmount: item.salesCostAmount,
        profit: profit
      });

      productGroups[item.productName].totalSalesCount += netSalesCount;
      productGroups[item.productName].totalSalesAmount += netSalesAmount;
      productGroups[item.productName].totalStockCostAmount += item.stockCostAmount;
      productGroups[item.productName].totalSalesCostAmount += item.salesCostAmount;
      productGroups[item.productName].totalReturnCount += item.returnCount;
      productGroups[item.productName].totalReturnAmount += item.returnAmount;
      productGroups[item.productName].totalProfit += profit;
    });

    // 转为数组并按利润排序
    const result = Object.values(productGroups).sort((a, b) => b.totalProfit - a.totalProfit);

    res.json({
      success: true,
      data: {
        products: result,
        summary: {
          totalSalesCount: result.reduce((sum, p) => sum + p.totalSalesCount, 0),
          totalSalesAmount: result.reduce((sum, p) => sum + p.totalSalesAmount, 0),
          totalStockCostAmount: result.reduce((sum, p) => sum + p.totalStockCostAmount, 0),
          totalSalesCostAmount: result.reduce((sum, p) => sum + p.totalSalesCostAmount, 0),
          totalProfit: result.reduce((sum, p) => sum + p.totalProfit, 0)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 获取客户利润统计
 * GET /api/accounts/customer-profit?period=month&offset=0
 */
const getCustomerProfit = async (req, res, next) => {
  try {
    const period = req.query.period || 'month';
    const offset = parseInt(req.query.offset) || 0;

    // 计算时间范围
    const now = new Date();
    let startDate, endDate, label;

    if (period === 'month') {
      const base = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      startDate = new Date(base.getFullYear(), base.getMonth(), 1);
      endDate = new Date(base.getFullYear(), base.getMonth() + 1, 1);
      label = `${base.getFullYear()}年${base.getMonth() + 1}月`;
    } else {
      const year = now.getFullYear() + offset;
      startDate = new Date(year, 0, 1);
      endDate = new Date(year + 1, 0, 1);
      label = `${year}年`;
    }

    const startStr = startDate.toISOString().slice(0, 10);
    const endStr = endDate.toISOString().slice(0, 10);

    // 查询每个客户的销售统计
    // 成本价统一使用动态有效成本（按进货入库时间过滤的简单加权平均，未来入库的订单成本暂不计入），确保与前端显示一致
    // 利润归属日期 = MAX(销售日期, 商品进货时间)；进货成本与归属时间按商品预聚合后 JOIN，避免逐行关联子查询导致超时
    const customerSales = await db.query(
      `SELECT
        so.customer_id,
        so.customer_name,
        COUNT(DISTINCT so.id) as order_count,
        COALESCE(SUM(soi.quantity), 0) as sales_count,
        COALESCE(SUM(soi.quantity * soi.price), 0) as sales_amount,
        COALESCE(SUM(soi.quantity * COALESCE(pc.avg_cost, p.cost_price)), 0) as cost_amount
       FROM sales_orders so
       LEFT JOIN sales_order_items soi ON so.id = soi.order_id
       LEFT JOIN skus s ON s.id = soi.sku_id
       LEFT JOIN products p ON p.id = s.product_id
       LEFT JOIN (
         SELECT
           oi2.product_id,
           MIN(o2.stock_in_time) as first_stock_in_time,
           SUM(CASE WHEN o2.stock_in_time IS NULL OR o2.stock_in_time <= NOW() THEN oi2.total_price ELSE 0 END) /
           NULLIF(SUM(CASE WHEN o2.stock_in_time IS NULL OR o2.stock_in_time <= NOW() THEN oi2.quantity ELSE 0 END), 0) as avg_cost
         FROM purchase_order_items oi2
         JOIN purchase_orders o2 ON oi2.order_id = o2.id
         WHERE o2.status = 'completed'
         GROUP BY oi2.product_id
       ) pc ON pc.product_id = s.product_id
       WHERE GREATEST(so.created_at, COALESCE(pc.first_stock_in_time, so.created_at)) >= ?
         AND GREATEST(so.created_at, COALESCE(pc.first_stock_in_time, so.created_at)) < ?
       GROUP BY so.customer_id, so.customer_name`,
      [startStr, endStr]
    );

    // 查询每个客户的退货统计
    const customerReturns = await db.query(
      `SELECT 
        ro.customer_id,
        COALESCE(SUM(roi.quantity), 0) as return_count,
        COALESCE(SUM(roi.quantity * roi.price), 0) as return_amount
       FROM return_orders ro
       LEFT JOIN return_order_items roi ON ro.id = roi.order_id
       WHERE ro.created_at >= ? AND ro.created_at < ?
       GROUP BY ro.customer_id`,
      [startStr, endStr]
    );

    // 合并数据
    const customerMap = new Map();

    // 处理销售数据
    customerSales.forEach(item => {
      const customerId = item.customer_id || 'walk-in';
      customerMap.set(customerId, {
        customerId,
        customerName: item.customer_name || '散客',
        orderCount: Number(item.order_count) || 0,
        salesCount: Number(item.sales_count) || 0,
        salesAmount: Number(item.sales_amount) || 0,
        costAmount: Number(item.cost_amount) || 0,
        returnCount: 0,
        returnAmount: 0
      });
    });

    // 处理退货数据
    customerReturns.forEach(item => {
      const customerId = item.customer_id || 'walk-in';
      if (customerMap.has(customerId)) {
        const existing = customerMap.get(customerId);
        existing.returnCount = Number(item.return_count) || 0;
        existing.returnAmount = Number(item.return_amount) || 0;
      } else {
        customerMap.set(customerId, {
          customerId,
          customerName: '散客',
          orderCount: 0,
          salesCount: 0,
          salesAmount: 0,
          costAmount: 0,
          returnCount: Number(item.return_count) || 0,
          returnAmount: Number(item.return_amount) || 0
        });
      }
    });

    // 计算利润并转为数组
    const customers = Array.from(customerMap.values()).map(customer => {
      // 利润 = 销售额 - 成本 - 退货金额
      const profit = customer.salesAmount - customer.costAmount - customer.returnAmount;
      return {
        ...customer,
        profit
      };
    }).sort((a, b) => b.profit - a.profit);

    res.json({
      success: true,
      data: {
        period,
        offset,
        label,
        startDate: startStr,
        endDate: endStr,
        customers
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStatistics,
  getTodayStatistics,
  getAccountRecords,
  createAccountRecord,
  getProfitDetail,
  getCustomerProfit
};
