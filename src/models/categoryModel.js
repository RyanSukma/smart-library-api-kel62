import { pool } from '../config/db.js';

export const CategoryModel = {
  async getAll(name = '') {
    const query = `
      SELECT *
      FROM categories
      WHERE ($1 = '' OR name ILIKE '%' || $1 || '%')
      ORDER BY name ASC
    `;
    const result = await pool.query(query, [name]);
    return result.rows;
  },

  async getById(id) {
    const result = await pool.query(
      'SELECT * FROM categories WHERE id = $1',
      [id]
    );
    return result.rows[0];
  },

  async create(name) {
    const result = await pool.query(
      'INSERT INTO categories (name) VALUES ($1) RETURNING *',
      [name]
    );
    return result.rows[0];
  },

  async update(id, name) {
    const result = await pool.query(
      `
      UPDATE categories
      SET name = $2
      WHERE id = $1
      RETURNING *
      `,
      [id, name]
    );
    return result.rows[0];
  },

  async delete(id) {
    const result = await pool.query(
      'DELETE FROM categories WHERE id = $1 RETURNING *',
      [id]
    );
    return result.rows[0];
  }
};