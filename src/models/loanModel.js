import { pool } from '../config/db.js';

export const LoanModel = {
  async createLoan(book_id, member_id, due_date) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const bookCheck = await client.query(
        'SELECT id, available_copies FROM books WHERE id = $1 FOR UPDATE',
        [book_id]
      );

      if (bookCheck.rowCount === 0) {
        throw new Error('Buku tidak ditemukan.');
      }

      if (bookCheck.rows[0].available_copies <= 0) {
        throw new Error('Buku sedang tidak tersedia (stok habis).');
      }

      await client.query(
        'UPDATE books SET available_copies = available_copies - 1 WHERE id = $1',
        [book_id]
      );

      const loanQuery = `
        INSERT INTO loans (book_id, member_id, due_date)
        VALUES ($1, $2, $3)
        RETURNING *
      `;

      const result = await client.query(loanQuery, [book_id, member_id, due_date]);

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  async returnLoan(loan_id, return_date) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const loanCheck = await client.query(
        `
        SELECT id, book_id, status
        FROM loans
        WHERE id = $1
        FOR UPDATE
        `,
        [loan_id]
      );

      if (loanCheck.rowCount === 0) {
        throw new Error('Data peminjaman tidak ditemukan.');
      }

      const loan = loanCheck.rows[0];

      if (loan.status === 'RETURNED') {
        throw new Error('Buku pada transaksi ini sudah dikembalikan.');
      }

      const updatedLoan = await client.query(
        `
        UPDATE loans
        SET status = 'RETURNED',
            return_date = $2
        WHERE id = $1
        RETURNING *
        `,
        [loan_id, return_date]
      );

      await client.query(
        `
        UPDATE books
        SET available_copies = available_copies + 1
        WHERE id = $1
        `,
        [loan.book_id]
      );

      await client.query('COMMIT');
      return updatedLoan.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  async getAllLoans() {
    const query = `
      SELECT
        l.*,
        b.title AS book_title,
        m.full_name AS member_name
      FROM loans l
      JOIN books b ON l.book_id = b.id
      JOIN members m ON l.member_id = m.id
      ORDER BY l.loan_date DESC
    `;

    const result = await pool.query(query);
    return result.rows;
  }
};