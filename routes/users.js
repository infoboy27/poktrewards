const express = require('express');
const bcrypt = require('bcryptjs');
const { executeQuery } = require('../database/connection');
const { authenticateToken, requireAdmin, requireAdminOrOwner } = require('../middleware/auth');

const router = express.Router();

// Get all users (admin only)
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];
    
    if (search) {
      whereClause = 'WHERE (first_name LIKE :search OR last_name LIKE :search OR email LIKE :search)';
      params = [`%${search}%`];
    }

    const result = await executeQuery(
      `SELECT id, email, first_name, last_name, role, is_active, created_at 
       FROM users ${whereClause}
       ORDER BY created_at DESC
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      [...params, offset, parseInt(limit)]
    );

    const countResult = await executeQuery(
      `SELECT COUNT(*) as total FROM users ${whereClause}`,
      params
    );

    const total = countResult.rows[0].TOTAL;

    res.json({
      users: result.rows.map(user => ({
        id: user.ID,
        email: user.EMAIL,
        firstName: user.FIRST_NAME,
        lastName: user.LAST_NAME,
        role: user.ROLE,
        isActive: user.IS_ACTIVE === 1,
        createdAt: user.CREATED_AT
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Failed to get users' });
  }
});

// Get user by ID
router.get('/:userId', authenticateToken, requireAdminOrOwner, async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await executeQuery(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.is_active, u.created_at,
              COUNT(pn.id) as node_count,
              COALESCE(SUM(pn.stake_amount), 0) as total_stake
       FROM users u
       LEFT JOIN pokt_nodes pn ON u.id = pn.owner_id
       WHERE u.id = :userId
       GROUP BY u.id, u.email, u.first_name, u.last_name, u.role, u.is_active, u.created_at`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = result.rows[0];
    res.json({
      id: user.ID,
      email: user.EMAIL,
      firstName: user.FIRST_NAME,
      lastName: user.LAST_NAME,
      role: user.ROLE,
      isActive: user.IS_ACTIVE === 1,
      nodeCount: user.NODE_COUNT,
      totalStake: user.TOTAL_STAKE,
      createdAt: user.CREATED_AT
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Failed to get user' });
  }
});

// Create new user (admin only)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { email, password, firstName, lastName, role = 'user' } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    // Check if user already exists
    const existingUser = await executeQuery(
      'SELECT id FROM users WHERE email = :email',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const result = await executeQuery(
      `INSERT INTO users (email, password_hash, first_name, last_name, role, is_active) 
       VALUES (:email, :password_hash, :first_name, :last_name, :role, :is_active) 
       RETURNING id INTO :id`,
      [email, hashedPassword, firstName, lastName, role, 1],
      { outFormat: require('oracledb').OUT_FORMAT_OBJECT }
    );

    const userId = result.outBinds.id[0];

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: userId,
        email,
        firstName,
        lastName,
        role
      }
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Failed to create user' });
  }
});

// Update user (admin only)
router.put('/:userId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { email, firstName, lastName, role, isActive } = req.body;

    if (!email || !firstName || !lastName) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (role && !['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    // Check if email is already taken by another user
    const existingUser = await executeQuery(
      'SELECT id FROM users WHERE email = :email AND id != :id',
      [email, userId]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: 'Email already in use' });
    }

    await executeQuery(
      `UPDATE users 
       SET email = :email, first_name = :firstName, last_name = :lastName, 
           role = :role, is_active = :isActive, updated_at = CURRENT_TIMESTAMP 
       WHERE id = :userId`,
      [email, firstName, lastName, role, isActive ? 1 : 0, userId]
    );

    res.json({ message: 'User updated successfully' });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Failed to update user' });
  }
});

// Delete user (admin only)
router.delete('/:userId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;

    // Check if user exists
    const userResult = await executeQuery(
      'SELECT id FROM users WHERE id = :userId',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if user has nodes
    const nodesResult = await executeQuery(
      'SELECT COUNT(*) as count FROM pokt_nodes WHERE owner_id = :userId',
      [userId]
    );

    if (nodesResult.rows[0].COUNT > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete user with active nodes. Please transfer or delete nodes first.' 
      });
    }

    // Delete user
    await executeQuery(
      'DELETE FROM users WHERE id = :userId',
      [userId]
    );

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Failed to delete user' });
  }
});

// Get user's POKT nodes
router.get('/:userId/nodes', authenticateToken, requireAdminOrOwner, async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await executeQuery(
      `SELECT pn.id, pn.node_address, pn.node_name, pn.stake_amount, pn.is_active, pn.created_at,
              COALESCE(SUM(r.reward_amount), 0) as total_rewards,
              COUNT(r.id) as reward_count
       FROM pokt_nodes pn
       LEFT JOIN rewards r ON pn.id = r.node_id
       WHERE pn.owner_id = :userId
       GROUP BY pn.id, pn.node_address, pn.node_name, pn.stake_amount, pn.is_active, pn.created_at
       ORDER BY pn.created_at DESC`,
      [userId]
    );

    res.json({
      nodes: result.rows.map(node => ({
        id: node.ID,
        nodeAddress: node.NODE_ADDRESS,
        nodeName: node.NODE_NAME,
        stakeAmount: node.STAKE_AMOUNT,
        isActive: node.IS_ACTIVE === 1,
        totalRewards: node.TOTAL_REWARDS,
        rewardCount: node.REWARD_COUNT,
        createdAt: node.CREATED_AT
      }))
    });
  } catch (error) {
    console.error('Get user nodes error:', error);
    res.status(500).json({ message: 'Failed to get user nodes' });
  }
});

module.exports = router;

