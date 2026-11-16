import mongoose from 'mongoose';

export function createDatabaseReady(getState = () => mongoose.connection.readyState) {
 return function databaseReady(_req, res, next) {
  if (getState() === 1) return next();
  res.set('Retry-After', '5');
  res.set('Cache-Control', 'no-store');
  return res.status(503).json({
    code: 'DATABASE_UNAVAILABLE',
    message: 'Đang kết nối lại dữ liệu. Vui lòng thử lại sau ít giây.',
  });
 };
}

export const databaseReady = createDatabaseReady();
