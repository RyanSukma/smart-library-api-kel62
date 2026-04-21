import { pool } from '../config/db.js';

export const ReportModel = {
  async getStats() {
    const query = `
      SELECT
        (SELECT COUNT(*)::INT FROM books) AS total_books,
        (SELECT COUNT(*)::INT FROM authors) AS total_authors,
        (SELECT COUNT(*)::INT FROM categories) AS total_categories,
        (SELECT COUNT(*)::INT FROM loans WHERE status = 'BORROWED') AS total_active_loans
    `;
    const result = await pool.query(query);
    return result.rows[0];
  }
};