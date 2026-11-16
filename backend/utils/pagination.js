// No limit means all matching records. Explicit limits only control pagination.
export function pagination(query = {}) {
  const raw = query.limit;
  const unlimited = raw === undefined || raw === 'all' || raw === '0' || raw === 0;
  const limit = unlimited ? 0 : Number(raw);
  const page = unlimited ? 1 : Number(query.page ?? 1);
  if ((!unlimited && (!Number.isSafeInteger(limit) || limit <= 0)) ||
      !Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger((page - 1) * limit)) {
    throw Object.assign(new Error('page và limit phải là số nguyên dương; limit=all để lấy tất cả'), { status: 400 });
  }
  return { limit, page, skip: (page - 1) * limit };
}
export const pageCount = (total, limit) => limit ? Math.ceil(total / limit) : (total ? 1 : 0);
