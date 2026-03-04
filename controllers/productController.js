const pool = require('../config/db');

const getProducts = async (req, res) => {
  try {
    let { page = 1, limit = 10, keyword = '', sort = 'asc' } = req.query;

    page = Number(page) || 1;
    limit = Number(limit) || 10;
    const offset = (page - 1) * limit;

    const sortOrder = sort === 'desc' ? 'DESC' : 'ASC';

    const params = [];
    let whereClause = '';

    if (keyword && keyword.trim() !== '') {
      params.push(`%${keyword}%`);
      whereClause = `WHERE name ILIKE $${params.length}`;
    }

    const countQuery = `SELECT COUNT(*) AS total FROM products ${whereClause}`;
    const countResult = await pool.query(countQuery, params);
    const total = Number(countResult.rows[0].total);

    params.push(limit);
    params.push(offset);
    const productsQuery = `
      SELECT id, name, description, price, stock, image_url, created_at
      FROM products
      ${whereClause}
      ORDER BY price ${sortOrder}
      LIMIT $${params.length - 1}
      OFFSET $${params.length}
    `;
    const productsResult = await pool.query(productsQuery, params);

    return res.status(200).json({
      success: true,
      message: 'Product list fetched successfully',
      data: {
        items: productsResult.rows,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('getProducts error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error when fetching products',
      data: null
    });
  }
};

const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT id, name, description, price, stock, image_url, created_at FROM products WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
        data: null
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Product fetched successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('getProductById error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error when fetching product',
      data: null
    });
  }
};

const createProduct = async (req, res) => {
  try {
    const { name, description, price, stock, image_url } = req.body;

    if (!name || price == null || stock == null) {
      return res.status(400).json({
        success: false,
        message: 'Name, price and stock are required',
        data: null
      });
    }

    const result = await pool.query(
      `INSERT INTO products (name, description, price, stock, image_url)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, description, price, stock, image_url, created_at`,
      [name, description || '', price, stock, image_url || null]
    );

    return res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('createProduct error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error when creating product',
      data: null
    });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, stock, image_url } = req.body;

    const existing = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
        data: null
      });
    }

    const product = existing.rows[0];

    const updated = await pool.query(
      `UPDATE products
       SET name = $1,
           description = $2,
           price = $3,
           stock = $4,
           image_url = $5
       WHERE id = $6
       RETURNING id, name, description, price, stock, image_url, created_at`,
      [
        name || product.name,
        description != null ? description : product.description,
        price != null ? price : product.price,
        stock != null ? stock : product.stock,
        image_url != null ? image_url : product.image_url,
        id
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: updated.rows[0]
    });
  } catch (error) {
    console.error('updateProduct error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error when updating product',
      data: null
    });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await pool.query('SELECT id FROM products WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
        data: null
      });
    }

    await pool.query('DELETE FROM products WHERE id = $1', [id]);

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
      data: null
    });
  } catch (error) {
    console.error('deleteProduct error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error when deleting product',
      data: null
    });
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};
