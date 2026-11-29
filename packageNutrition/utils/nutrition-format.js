function sodiumToMg(value) {
  if (value === null || value === undefined || value === '') return '—';
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return Math.round(number * 1000 * 10) / 10;
}

function buildNutritionPage(allItems, query, searchFn, pageSize) {
  const source = Array.isArray(allItems) ? allItems : [];
  const all = query ? searchFn(query) : source;
  const visible = all.slice(0, pageSize);
  return {
    all: all,
    visible: visible,
    total: all.length,
    hasMore: all.length > visible.length
  };
}

module.exports = {
  sodiumToMg: sodiumToMg,
  buildNutritionPage: buildNutritionPage
};
