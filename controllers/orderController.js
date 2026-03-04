const pool = require('../config/db');

const createOrder = async (req, res) => {
  const client = await pool.connect();

  try {
    const userId = req.user.id;
    const { items } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      client.release();
      return res.status(400).json({
        success: false,
        message: 'Order items are required',
        data: null
      });
    }

    await client.query('BEGIN');

    let totalPrice = 0;
    const orderItemsData = [];

    for (const item of items) {
      const { product_id, quantity } = item;
      if (!product_id || !quantity || quantity <= 0) {
        await client.query('ROLLBACK');
        client.release();
        return res.status(400).json({
          success: false,
          message: 'Each item must have valid product_id and quantity',
          data: null
        });
      }

      const productResult = await client.query('SELECT * FROM products WHERE id = $1', [product_id]);
      if (productResult.rows.length === 0) {
        await client.query('ROLLBACK');
        client.release();
        return res.status(404).json({
          success: false,
          message: `Product with id ${product_id} not found`,
          data: null
        });
      }

      const product = productResult.rows[0];

      if (product.stock < quantity) {
        await client.query('ROLLBACK');
        client.release();
        return res.status(400).json({
          success: false,
          message: `Not enough stock for product ${product.name}`,
          data: null
        });
      }

      const price = Number(product.price);
      const itemTotal = price * quantity;
      totalPrice += itemTotal;

      orderItemsData.push({
        product_id,
        quantity,
        price
      });

      const newStock = product.stock - quantity;
      await client.query('UPDATE products SET stock = $1 WHERE id = $2', [newStock, product_id]);
    }

    const orderResult = await client.query(
      'INSERT INTO orders (user_id, total_price, status) VALUES ($1, $2, $3) RETURNING id, user_id, total_price, status, created_at',
      [userId, totalPrice, 'pending']
    );
    const order = orderResult.rows[0];

    const orderItemsResult = [];
    for (const item of orderItemsData) {
      const itemRes = await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4) RETURNING id, order_id, product_id, quantity, price',
        [order.id, item.product_id, item.quantity, item.price]
      );
      orderItemsResult.push(itemRes.rows[0]);
    }

    await client.query('COMMIT');
    client.release();

    return res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: {
        order,
        items: orderItemsResult
      }
    });
  } catch (error) {
    console.error('createOrder error:', error);
    await client.query('ROLLBACK');
    client.release();
    return res.status(500).json({
      success: false,
      message: 'Server error when creating order',
      data: null
    });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const userId = req.user.id;

    const ordersResult = await pool.query(
      'SELECT id, user_id, total_price, status, created_at FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    const orders = ordersResult.rows;

    if (orders.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No orders found for this user',
        data: []
      });
    }

    const orderIds = orders.map(o => o.id);
    const itemsResult = await pool.query(
      'SELECT id, order_id, product_id, quantity, price FROM order_items WHERE order_id = ANY($1::int[])',
      [orderIds]
    );
    const items = itemsResult.rows;

    const ordersWithItems = orders.map(order => ({
      ...order,
      items: items.filter(i => i.order_id === order.id)
    }));

    return res.status(200).json({
      success: true,
      message: 'Orders fetched successfully',
      data: ordersWithItems
    });
  } catch (error) {
    console.error('getMyOrders error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error when fetching user orders',
      data: null
    });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const ordersResult = await pool.query(
      'SELECT id, user_id, total_price, status, created_at FROM orders ORDER BY created_at DESC'
    );
    const orders = ordersResult.rows;

    if (orders.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No orders found',
        data: []
      });
    }

    const orderIds = orders.map(o => o.id);
    const itemsResult = await pool.query(
      'SELECT id, order_id, product_id, quantity, price FROM order_items WHERE order_id = ANY($1::int[])',
      [orderIds]
    );
    const items = itemsResult.rows;

    const ordersWithItems = orders.map(order => ({
      ...order,
      items: items.filter(i => i.order_id === order.id)
    }));

    return res.status(200).json({
      success: true,
      message: 'All orders fetched successfully',
      data: ordersWithItems
    });
  } catch (error) {
    console.error('getAllOrders error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error when fetching all orders',
      data: null
    });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders
};
