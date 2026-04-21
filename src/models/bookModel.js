import { pool } from '../config/db.js';

export const BookModel = {
  async getAll(title = '') {
    const query = `
      SELECT
        b.*,
        a.name AS author_name,
        c.name AS category_name
      FROM books b
      LEFT JOIN authors a ON b.author_id = a.id
      LEFT JOIN categories c ON b.category_id = c.id
      WHERE ($1 = '' OR b.title ILIKE '%' || $1 || '%')
      ORDER BY b.title ASC
    `;
    const result = await pool.query(query, [title]);
    return result.rows;
  },

  async getById(id) {
    const query = `
      SELECT
        b.*,
        a.name AS author_name,
        c.name AS category_name
      FROM books b
      LEFT JOIN authors a ON b.author_id = a.id
      LEFT JOIN categories c ON b.category_id = c.id
      WHERE b.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  },

  async create(data) {
    const { isbn, title, author_id, category_id, total_copies } = data;
    const query = `
      INSERT INTO books (isbn, title, author_id, category_id, total_copies, available_copies)
      VALUES ($1, $2, $3, $4, $5, $5)
      RETURNING *
    `;
    const result = await pool.query(query, [isbn, title, author_id, category_id, total_copies]);
    return result.rows[0];
  },

  async update(id, data) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const oldBookResult = await client.query(
        'SELECT * FROM books WHERE id = $1 FOR UPDATE',
        [id]
      );

      if (oldBookResult.rowCount === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const oldBook = oldBookResult.rows[0];
      const { isbn, title, author_id, category_id, total_copies } = data;

      const delta = total_copies - oldBook.total_copies;
      const newAvailableCopies = oldBook.available_copies + delta;

      if (newAvailableCopies < 0) {
        throw new Error('total_copies tidak boleh lebih kecil dari jumlah buku yang sedang dipinjam.');
      }

      const query = `
        UPDATE books
        SET isbn = $2,
            title = $3,
            author_id = $4,
            category_id = $5,
            total_copies = $6,
            available_copies = $7
        WHERE id = $1
        RETURNING *
      `;

      const result = await client.query(query, [
        id,
        isbn,
        title,
        author_id,
        category_id,
        total_copies,
        newAvailableCopies
      ]);

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  async delete(id) {
    const result = await pool.query(
      'DELETE FROM books WHERE id = $1 RETURNING *',
      [id]
    );
    return result.rows[0];
  }
};