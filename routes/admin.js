const express = require('express');
const { executeQuery } = require('../database/connection');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get dashboard statistics (admin only)
router.get('/dashboard', authenticateToken, requireAdmin, async (req, res) => {
  try {
    // Get total users
    const usersResult = await executeQuery('SELECT COUNT(*) as total FROM users');
    const totalUsers = usersResult.rows[0].TOTAL;

    // Get active users
    const activeUsersResult = await executeQuery('SELECT COUNT(*) as total FROM users WHERE is_active = 1');
    const activeUsers = activeUsersResult.rows[0].TOTAL;

    // Get total nodes
    const nodesResult = await executeQuery('SELECT COUNT(*) as total FROM pokt_nodes');
    const totalNodes = nodesResult.rows[0].TOTAL;

    // Get active nodes
    const activeNodesResult = await executeQuery('SELECT COUNT(*) as total FROM pokt_nodes WHERE is_active = 1');
    const activeNodes = activeNodesResult.rows[0].TOTAL;

    // Get total stake amount
    const stakeResult = await executeQuery('SELECT COALESCE(SUM(stake_amount), 0) as total FROM pokt_nodes');
    const totalStake = stakeResult.rows[0].TOTAL;

    // Get total rewards
    const rewardsResult = await executeQuery('SELECT COALESCE(SUM(reward_amount), 0) as total FROM rewards');
    const totalRewards = rewardsResult.rows[0].TOTAL;

    // Get recent users (last 7 days)
    const recentUsersResult = await executeQuery(
      'SELECT COUNT(*) as total FROM users WHERE created_at >= SYSDATE - 7'
    );
    const recentUsers = recentUsersResult.rows[0].TOTAL;

    // Get users by role
    const roleStatsResult = await executeQuery(
      'SELECT role, COUNT(*) as count FROM users GROUP BY role'
    );
    const roleStats = roleStatsResult.rows.reduce((acc, row) => {
      acc[row.ROLE] = row.COUNT;
      return acc;
    }, {});

    // Get recent rewards (last 30 days)
    const recentRewardsResult = await executeQuery(
      `SELECT DATE(reward_date) as date, SUM(reward_amount) as amount, COUNT(*) as count
       FROM rewards 
       WHERE reward_date >= SYSDATE - 30
       GROUP BY DATE(reward_date)
       ORDER BY date DESC`
    );

    // Get top nodes by rewards
    const topNodesResult = await executeQuery(
      `SELECT pn.node_name, pn.node_address, SUM(r.reward_amount) as total_rewards
       FROM pokt_nodes pn
       JOIN rewards r ON pn.id = r.node_id
       GROUP BY pn.id, pn.node_name, pn.node_address
       ORDER BY total_rewards DESC
       FETCH FIRST 10 ROWS ONLY`
    );

    res.json({
      overview: {
        totalUsers,
        activeUsers,
        totalNodes,
        activeNodes,
        totalStake,
        totalRewards,
        recentUsers
      },
      roleStats,
      recentRewards: recentRewardsResult.rows.map(row => ({
        date: row.DATE,
        amount: row.AMOUNT,
        count: row.COUNT
      })),
      topNodes: topNodesResult.rows.map(node => ({
        nodeName: node.NODE_NAME,
        nodeAddress: node.NODE_ADDRESS,
        totalRewards: node.TOTAL_REWARDS
      }))
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ message: 'Failed to get dashboard data' });
  }
});

// Get system settings
router.get('/settings', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await executeQuery(
      'SELECT setting_key, setting_value, description FROM system_settings ORDER BY setting_key'
    );

    const settings = result.rows.reduce((acc, row) => {
      acc[row.SETTING_KEY] = {
        value: row.SETTING_VALUE,
        description: row.DESCRIPTION
      };
      return acc;
    }, {});

    res.json(settings);
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ message: 'Failed to get settings' });
  }
});

// Update system settings
router.put('/settings', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { settings } = req.body;

    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({ message: 'Settings object is required' });
    }

    for (const [key, value] of Object.entries(settings)) {
      await executeQuery(
        `UPDATE system_settings 
         SET setting_value = :value, updated_at = CURRENT_TIMESTAMP 
         WHERE setting_key = :key`,
        [value, key]
      );
    }

    res.json({ message: 'Settings updated successfully' });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ message: 'Failed to update settings' });
  }
});

// Get all POKT nodes
router.get('/nodes', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];
    
    if (search) {
      whereClause = 'WHERE (pn.node_name LIKE :search OR pn.node_address LIKE :search OR u.email LIKE :search)';
      params = [`%${search}%`];
    }

    const result = await executeQuery(
      `SELECT pn.id, pn.node_address, pn.node_name, pn.stake_amount, pn.is_active, pn.created_at,
              u.email as owner_email, u.first_name, u.last_name,
              COALESCE(SUM(r.reward_amount), 0) as total_rewards,
              COUNT(r.id) as reward_count
       FROM pokt_nodes pn
       LEFT JOIN users u ON pn.owner_id = u.id
       LEFT JOIN rewards r ON pn.id = r.node_id
       ${whereClause}
       GROUP BY pn.id, pn.node_address, pn.node_name, pn.stake_amount, pn.is_active, pn.created_at, u.email, u.first_name, u.last_name
       ORDER BY pn.created_at DESC
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      [...params, offset, parseInt(limit)]
    );

    const countResult = await executeQuery(
      `SELECT COUNT(*) as total 
       FROM pokt_nodes pn
       LEFT JOIN users u ON pn.owner_id = u.id
       ${whereClause}`,
      params
    );

    const total = countResult.rows[0].TOTAL;

    res.json({
      nodes: result.rows.map(node => ({
        id: node.ID,
        nodeAddress: node.NODE_ADDRESS,
        nodeName: node.NODE_NAME,
        stakeAmount: node.STAKE_AMOUNT,
        isActive: node.IS_ACTIVE === 1,
        ownerEmail: node.OWNER_EMAIL,
        ownerName: `${node.FIRST_NAME} ${node.LAST_NAME}`,
        totalRewards: node.TOTAL_REWARDS,
        rewardCount: node.REWARD_COUNT,
        createdAt: node.CREATED_AT
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get nodes error:', error);
    res.status(500).json({ message: 'Failed to get nodes' });
  }
});

// Get all rewards
router.get('/rewards', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, startDate, endDate } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];
    
    if (startDate && endDate) {
      whereClause = 'WHERE r.reward_date BETWEEN :startDate AND :endDate';
      params = [startDate, endDate];
    }

    const result = await executeQuery(
      `SELECT r.id, r.reward_amount, r.reward_date, r.block_height, r.transaction_hash, r.status,
              pn.node_name, pn.node_address,
              u.email as user_email, u.first_name, u.last_name
       FROM rewards r
       JOIN pokt_nodes pn ON r.node_id = pn.id
       JOIN users u ON r.user_id = u.id
       ${whereClause}
       ORDER BY r.reward_date DESC
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      [...params, offset, parseInt(limit)]
    );

    const countResult = await executeQuery(
      `SELECT COUNT(*) as total 
       FROM rewards r
       JOIN pokt_nodes pn ON r.node_id = pn.id
       JOIN users u ON r.user_id = u.id
       ${whereClause}`,
      params
    );

    const total = countResult.rows[0].TOTAL;

    res.json({
      rewards: result.rows.map(reward => ({
        id: reward.ID,
        rewardAmount: reward.REWARD_AMOUNT,
        rewardDate: reward.REWARD_DATE,
        blockHeight: reward.BLOCK_HEIGHT,
        transactionHash: reward.TRANSACTION_HASH,
        status: reward.STATUS,
        nodeName: reward.NODE_NAME,
        nodeAddress: reward.NODE_ADDRESS,
        userEmail: reward.USER_EMAIL,
        userName: `${reward.FIRST_NAME} ${reward.LAST_NAME}`
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get rewards error:', error);
    res.status(500).json({ message: 'Failed to get rewards' });
  }
});

// System maintenance mode toggle
router.post('/maintenance', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { enabled } = req.body;

    await executeQuery(
      'UPDATE system_settings SET setting_value = :value WHERE setting_key = :key',
      [enabled ? 'true' : 'false', 'system_maintenance_mode']
    );

    res.json({ 
      message: `System maintenance mode ${enabled ? 'enabled' : 'disabled'}`,
      maintenanceMode: enabled
    });
  } catch (error) {
    console.error('Maintenance mode error:', error);
    res.status(500).json({ message: 'Failed to update maintenance mode' });
  }
});

module.exports = router;

