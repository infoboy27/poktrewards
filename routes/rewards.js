const express = require('express');
const axios = require('axios');
const moment = require('moment');
const { executeQuery } = require('../database/connection');
const { authenticateToken, requireAdmin, requireAdminOrOwner } = require('../middleware/auth');

const router = express.Router();

// Get POKT Shannon node rewards calculation
router.get('/calculate/:nodeId', authenticateToken, async (req, res) => {
  try {
    const { nodeId } = req.params;
    const { startDate, endDate } = req.query;

    // Get node information
    const nodeResult = await executeQuery(
      'SELECT * FROM pokt_nodes WHERE id = :nodeId',
      [nodeId]
    );

    if (nodeResult.rows.length === 0) {
      return res.status(404).json({ message: 'Node not found' });
    }

    const node = nodeResult.rows[0];

    // Check if user owns this node or is admin
    if (req.user.role !== 'admin' && node.OWNER_ID !== req.user.id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Set default date range if not provided
    const start = startDate || moment().subtract(30, 'days').format('YYYY-MM-DD');
    const end = endDate || moment().format('YYYY-MM-DD');

    // Get system settings for rewards calculation
    const settingsResult = await executeQuery(
      'SELECT setting_key, setting_value FROM system_settings WHERE setting_key IN (:key1, :key2)',
      ['pokt_rewards_rate', 'reward_calculation_interval']
    );

    const settings = settingsResult.rows.reduce((acc, row) => {
      acc[row.SETTING_KEY] = row.SETTING_VALUE;
      return acc;
    }, {});

    const rewardsRate = parseFloat(settings.pokt_rewards_rate || '0.01');
    const calculationInterval = parseInt(settings.reward_calculation_interval || '24');

    // Calculate rewards based on stake amount and time period
    const daysDiff = moment(end).diff(moment(start), 'days');
    const stakeAmount = parseFloat(node.STAKE_AMOUNT);
    
    // POKT Shannon rewards calculation formula
    // This is a simplified calculation - in reality, you'd need to integrate with POKT network
    const dailyReward = stakeAmount * rewardsRate;
    const totalReward = dailyReward * daysDiff;

    // Get existing rewards for this period
    const existingRewardsResult = await executeQuery(
      `SELECT SUM(reward_amount) as total FROM rewards 
       WHERE node_id = :nodeId AND reward_date BETWEEN :startDate AND :endDate`,
      [nodeId, start, end]
    );

    const existingRewards = parseFloat(existingRewardsResult.rows[0].TOTAL || '0');

    res.json({
      node: {
        id: node.ID,
        nodeAddress: node.NODE_ADDRESS,
        nodeName: node.NODE_NAME,
        stakeAmount: node.STAKE_AMOUNT
      },
      calculation: {
        startDate: start,
        endDate: end,
        days: daysDiff,
        rewardsRate,
        dailyReward,
        totalReward,
        existingRewards,
        newReward: Math.max(0, totalReward - existingRewards)
      },
      settings: {
        rewardsRate,
        calculationInterval
      }
    });
  } catch (error) {
    console.error('Rewards calculation error:', error);
    res.status(500).json({ message: 'Failed to calculate rewards' });
  }
});

// Get user's rewards
router.get('/user/:userId', authenticateToken, requireAdminOrOwner, async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10, startDate, endDate } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE r.user_id = :userId';
    let params = [userId];
    
    if (startDate && endDate) {
      whereClause += ' AND r.reward_date BETWEEN :startDate AND :endDate';
      params.push(startDate, endDate);
    }

    const result = await executeQuery(
      `SELECT r.id, r.reward_amount, r.reward_date, r.block_height, r.transaction_hash, r.status,
              pn.node_name, pn.node_address
       FROM rewards r
       JOIN pokt_nodes pn ON r.node_id = pn.id
       ${whereClause}
       ORDER BY r.reward_date DESC
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      [...params, offset, parseInt(limit)]
    );

    const countResult = await executeQuery(
      `SELECT COUNT(*) as total 
       FROM rewards r
       ${whereClause}`,
      params
    );

    const total = countResult.rows[0].TOTAL;

    // Get total rewards summary
    const summaryResult = await executeQuery(
      `SELECT 
         SUM(reward_amount) as total_rewards,
         COUNT(*) as total_count,
         SUM(CASE WHEN status = 'confirmed' THEN reward_amount ELSE 0 END) as confirmed_rewards,
         SUM(CASE WHEN status = 'pending' THEN reward_amount ELSE 0 END) as pending_rewards
       FROM rewards r
       ${whereClause}`,
      params
    );

    const summary = summaryResult.rows[0];

    res.json({
      rewards: result.rows.map(reward => ({
        id: reward.ID,
        rewardAmount: reward.REWARD_AMOUNT,
        rewardDate: reward.REWARD_DATE,
        blockHeight: reward.BLOCK_HEIGHT,
        transactionHash: reward.TRANSACTION_HASH,
        status: reward.STATUS,
        nodeName: reward.NODE_NAME,
        nodeAddress: reward.NODE_ADDRESS
      })),
      summary: {
        totalRewards: parseFloat(summary.TOTAL_REWARDS || '0'),
        totalCount: summary.TOTAL_COUNT,
        confirmedRewards: parseFloat(summary.CONFIRMED_REWARDS || '0'),
        pendingRewards: parseFloat(summary.PENDING_REWARDS || '0')
      },
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get user rewards error:', error);
    res.status(500).json({ message: 'Failed to get user rewards' });
  }
});

// Add new reward (admin only)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { nodeId, userId, rewardAmount, rewardDate, blockHeight, transactionHash } = req.body;

    if (!nodeId || !userId || !rewardAmount || !rewardDate) {
      return res.status(400).json({ message: 'Required fields: nodeId, userId, rewardAmount, rewardDate' });
    }

    // Verify node and user exist
    const nodeResult = await executeQuery('SELECT id FROM pokt_nodes WHERE id = :nodeId', [nodeId]);
    const userResult = await executeQuery('SELECT id FROM users WHERE id = :userId', [userId]);

    if (nodeResult.rows.length === 0) {
      return res.status(404).json({ message: 'Node not found' });
    }

    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Insert reward
    const result = await executeQuery(
      `INSERT INTO rewards (node_id, user_id, reward_amount, reward_date, block_height, transaction_hash, status) 
       VALUES (:nodeId, :userId, :rewardAmount, :rewardDate, :blockHeight, :transactionHash, 'pending') 
       RETURNING id INTO :id`,
      [nodeId, userId, rewardAmount, rewardDate, blockHeight || null, transactionHash || null],
      { outFormat: require('oracledb').OUT_FORMAT_OBJECT }
    );

    const rewardId = result.outBinds.id[0];

    res.status(201).json({
      message: 'Reward added successfully',
      rewardId
    });
  } catch (error) {
    console.error('Add reward error:', error);
    res.status(500).json({ message: 'Failed to add reward' });
  }
});

// Update reward status
router.put('/:rewardId/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { rewardId } = req.params;
    const { status } = req.body;

    if (!['pending', 'confirmed', 'paid'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Must be: pending, confirmed, or paid' });
    }

    await executeQuery(
      'UPDATE rewards SET status = :status WHERE id = :rewardId',
      [status, rewardId]
    );

    res.json({ message: 'Reward status updated successfully' });
  } catch (error) {
    console.error('Update reward status error:', error);
    res.status(500).json({ message: 'Failed to update reward status' });
  }
});

// Get rewards statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const { period = '30' } = req.query; // days

    // Get rewards by status
    const statusStatsResult = await executeQuery(
      `SELECT status, COUNT(*) as count, SUM(reward_amount) as total
       FROM rewards 
       WHERE reward_date >= SYSDATE - :period
       GROUP BY status`,
      [parseInt(period)]
    );

    // Get daily rewards for chart
    const dailyStatsResult = await executeQuery(
      `SELECT DATE(reward_date) as date, SUM(reward_amount) as amount, COUNT(*) as count
       FROM rewards 
       WHERE reward_date >= SYSDATE - :period
       GROUP BY DATE(reward_date)
       ORDER BY date DESC`,
      [parseInt(period)]
    );

    // Get top earning nodes
    const topNodesResult = await executeQuery(
      `SELECT pn.node_name, pn.node_address, SUM(r.reward_amount) as total_rewards
       FROM pokt_nodes pn
       JOIN rewards r ON pn.id = r.node_id
       WHERE r.reward_date >= SYSDATE - :period
       GROUP BY pn.id, pn.node_name, pn.node_address
       ORDER BY total_rewards DESC
       FETCH FIRST 10 ROWS ONLY`,
      [parseInt(period)]
    );

    res.json({
      statusStats: statusStatsResult.rows.map(row => ({
        status: row.STATUS,
        count: row.COUNT,
        total: parseFloat(row.TOTAL || '0')
      })),
      dailyStats: dailyStatsResult.rows.map(row => ({
        date: row.DATE,
        amount: parseFloat(row.AMOUNT || '0'),
        count: row.COUNT
      })),
      topNodes: topNodesResult.rows.map(node => ({
        nodeName: node.NODE_NAME,
        nodeAddress: node.NODE_ADDRESS,
        totalRewards: parseFloat(node.TOTAL_REWARDS || '0')
      }))
    });
  } catch (error) {
    console.error('Get rewards stats error:', error);
    res.status(500).json({ message: 'Failed to get rewards statistics' });
  }
});

module.exports = router;
