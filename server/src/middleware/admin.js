// Bảo vệ route admin bằng khóa đơn giản (header x-admin-key) - đủ cho đồ án.
module.exports = (req, res, next) =>
  req.get('x-admin-key') && req.get('x-admin-key') === process.env.ADMIN_KEY
    ? next() : res.status(401).json({ error: 'Sai khóa admin' });
