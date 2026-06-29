const oracledb = require('oracledb');

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.autoCommit = true;
oracledb.fetchAsString = [oracledb.CLOB];

if (process.env.ORACLE_CLIENT_LIB_DIR) {
  try {
    oracledb.initOracleClient({ libDir: process.env.ORACLE_CLIENT_LIB_DIR });
  } catch (err) {
    console.warn('[db] Thick-mode init failed, falling back to Thin:', err.message);
  }
}

let pool = null;

function resolvePrivilege() {
  const raw = (process.env.DB_PRIVILEGE || '').trim().toUpperCase();
  if (!raw) return undefined;
  const map = {
    SYSDBA:    oracledb.SYSDBA,
    SYSOPER:   oracledb.SYSOPER,
    SYSASM:    oracledb.SYSASM,
    SYSBACKUP: oracledb.SYSBACKUP,
    SYSDG:     oracledb.SYSDG,
    SYSKM:     oracledb.SYSKM,
    SYSRAC:    oracledb.SYSRAC,
  };
  if (!(raw in map)) {
    throw new Error(`Unknown DB_PRIVILEGE "${raw}". Use one of: ${Object.keys(map).join(', ')}`);
  }
  return map[raw];
}

async function initPool() {
  if (pool) return pool;
  const privilege = resolvePrivilege();
  pool = await oracledb.createPool({
    user:             process.env.DB_USER,
    password:         process.env.DB_PASSWORD,
    connectString:    process.env.DB_CONNECT_STRING,
    poolMin:          parseInt(process.env.DB_POOL_MIN, 10) || 1,
    poolMax:          parseInt(process.env.DB_POOL_MAX, 10) || 10,
    poolIncrement:    1,
    ...(privilege !== undefined ? { privilege, homogeneous: true } : {}),
  });
  console.log(`[db] Oracle pool initialised${privilege !== undefined ? ` (privilege=${process.env.DB_PRIVILEGE})` : ''}`);
  return pool;
}

async function closePool() {
  if (!pool) return;
  try { await pool.close(10); console.log('[db] Pool closed'); }
  catch (err) { console.error('[db] Error closing pool:', err); }
  pool = null;
}

/**
 * Run a SQL statement and return rows. Bindings are positional or named.
 * Numbers come back as JS numbers, dates as JS Date objects.
 */
async function query(sql, binds = {}, options = {}) {
  const conn = await pool.getConnection();
  try {
    const result = await conn.execute(sql, binds, {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      autoCommit: options.autoCommit !== false,
      ...options,
    });
    return result;
  } finally {
    await conn.close();
  }
}

/** Run multiple statements in a single transaction. `work(conn)` is your callback. */
async function transaction(work) {
  const conn = await pool.getConnection();
  try {
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try { await conn.rollback(); } catch (_) { /* ignore */ }
    throw err;
  } finally {
    await conn.close();
  }
}

module.exports = { initPool, closePool, query, transaction, oracledb };
