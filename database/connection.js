const oracledb = require('oracledb');

// Oracle database configuration
const dbConfig = {
  user: process.env.DB_USER || 'your_username',
  password: process.env.DB_PASSWORD || 'your_password',
  connectString: `${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '1521'}/${process.env.DB_SERVICE_NAME || 'xepdb1'}`,
  poolMin: 2,
  poolMax: 10,
  poolIncrement: 1,
  poolTimeout: 60
};

// Initialize Oracle connection pool
async function initializePool() {
  try {
    await oracledb.createPool(dbConfig);
    console.log('✅ Oracle connection pool created successfully');
  } catch (error) {
    console.error('❌ Error creating Oracle connection pool:', error);
    throw error;
  }
}

// Get connection from pool
async function getConnection() {
  try {
    return await oracledb.getConnection();
  } catch (error) {
    console.error('❌ Error getting database connection:', error);
    throw error;
  }
}

// Execute query with parameters
async function executeQuery(sql, binds = [], options = {}) {
  let connection;
  try {
    connection = await getConnection();
    const result = await connection.execute(sql, binds, {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      autoCommit: true,
      ...options
    });
    return result;
  } catch (error) {
    console.error('❌ Error executing query:', error);
    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (error) {
        console.error('❌ Error closing connection:', error);
      }
    }
  }
}

// Close pool
async function closePool() {
  try {
    await oracledb.getPool().close();
    console.log('✅ Oracle connection pool closed');
  } catch (error) {
    console.error('❌ Error closing Oracle connection pool:', error);
  }
}

module.exports = {
  initializePool,
  getConnection,
  executeQuery,
  closePool
};

