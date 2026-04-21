import { LoanModel } from '../models/loanModel.js';

export const LoanController = {
  async createLoan(req, res) {
    const { book_id, member_id, due_date } = req.body;

    try {
      const loan = await LoanModel.createLoan(book_id, member_id, due_date);

      res.status(201).json({
        message: 'Peminjaman berhasil dicatat!',
        data: loan
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  },

  async returnLoan(req, res) {
    const { loan_id, return_date } = req.body;

    if (!loan_id) {
      return res.status(400).json({ error: 'loan_id wajib diisi.' });
    }

    try {
      const loan = await LoanModel.returnLoan(
        loan_id,
        return_date || new Date().toISOString().split('T')[0]
      );

      res.json({
        message: 'Buku berhasil dikembalikan!',
        data: loan
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  },

  async getLoans(req, res) {
    try {
      const loans = await LoanModel.getAllLoans();
      res.json(loans);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
};