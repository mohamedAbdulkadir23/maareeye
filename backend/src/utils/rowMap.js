/**
 * Oracle returns column names UPPERCASE by default. The frontend prefers
 * camelCase, so map rows here once instead of sprinkling conversions
 * across every controller.
 */

function snakeToCamel(s) {
  return s.toLowerCase().replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
}

function mapRow(row) {
  if (!row || typeof row !== 'object') return row;
  const out = {};
  for (const k of Object.keys(row)) out[snakeToCamel(k)] = row[k];
  return out;
}

function mapRows(rows) {
  return Array.isArray(rows) ? rows.map(mapRow) : [];
}

module.exports = { mapRow, mapRows };
