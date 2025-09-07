const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, 'client/build')));

// Mock data for testing
const mockUsers = [
  {
    id: 1,
    email: 'admin@poktshannon.com',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    email: 'user@example.com',
    firstName: 'John',
    lastName: 'Doe',
    role: 'user',
    createdAt: new Date().toISOString()
  }
];

const mockNodes = [
  {
    id: 1,
    nodeAddress: 'pokt1abc123def456ghi789jkl012mno345pqr678stu901vwx234yz',
    nodeName: 'Shannon Node Alpha',
    ownerId: 2,
    stakeAmount: 15000,
    isActive: true,
    createdAt: new Date().toISOString()
  }
];

const mockRewards = [
  {
    id: 1,
    nodeId: 1,
    userId: 2,
    rewardAmount: 125.50,
    rewardDate: new Date().toISOString(),
    blockHeight: 1234567,
    transactionHash: '0x1234567890abcdef1234567890abcdef12345678',
    status: 'confirmed',
    nodeName: 'Shannon Node Alpha',
    nodeAddress: 'pokt1abc123def456ghi789jkl012mno345pqr678stu901vwx234yz'
  }
];

// Mock authentication middleware
const mockAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (token === 'mock-admin-token') {
    req.user = mockUsers[0]; // Admin user
  } else if (token === 'mock-user-token') {
    req.user = mockUsers[1]; // Regular user
  } else {
    return res.status(401).json({ message: 'Access token required' });
  }
  next();
};

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: 'test',
    message: 'POKT Shannon Dashboard - Test Mode'
  });
});

// Mock authentication endpoints
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  if (email === 'admin@poktshannon.com' && password === 'admin123') {
    res.json({
      message: 'Login successful',
      token: 'mock-admin-token',
      user: mockUsers[0]
    });
  } else if (email === 'user@example.com' && password === 'user123') {
    res.json({
      message: 'Login successful',
      token: 'mock-user-token',
      user: mockUsers[1]
    });
  } else {
    res.status(401).json({ message: 'Invalid credentials' });
  }
});

app.post('/api/auth/register', (req, res) => {
  const { firstName, lastName, email, password } = req.body;
  
  const newUser = {
    id: mockUsers.length + 1,
    email,
    firstName,
    lastName,
    role: 'user',
    createdAt: new Date().toISOString()
  };
  
  mockUsers.push(newUser);
  
  res.status(201).json({
    message: 'User created successfully',
    token: 'mock-user-token',
    user: newUser
  });
});

app.get('/api/auth/profile', mockAuth, (req, res) => {
  res.json(req.user);
});

app.put('/api/auth/profile', mockAuth, (req, res) => {
  Object.assign(req.user, req.body);
  res.json({ message: 'Profile updated successfully' });
});

app.put('/api/auth/change-password', mockAuth, (req, res) => {
  res.json({ message: 'Password changed successfully' });
});

// Mock user endpoints
app.get('/api/users/:userId', mockAuth, (req, res) => {
  const userId = parseInt(req.params.userId);
  const user = mockUsers.find(u => u.id === userId);
  
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  
  const userNodes = mockNodes.filter(n => n.ownerId === userId);
  const totalStake = userNodes.reduce((sum, node) => sum + node.stakeAmount, 0);
  const totalRewards = mockRewards
    .filter(r => r.userId === userId)
    .reduce((sum, reward) => sum + reward.rewardAmount, 0);
  
  res.json({
    ...user,
    nodeCount: userNodes.length,
    totalStake,
    totalRewards,
    rewardCount: mockRewards.filter(r => r.userId === userId).length
  });
});

// Mock rewards endpoints
app.get('/api/rewards/user/:userId', mockAuth, (req, res) => {
  const userId = parseInt(req.params.userId);
  const userRewards = mockRewards.filter(r => r.userId === userId);
  
  const totalRewards = userRewards.reduce((sum, r) => sum + r.rewardAmount, 0);
  const confirmedRewards = userRewards
    .filter(r => r.status === 'confirmed')
    .reduce((sum, r) => sum + r.rewardAmount, 0);
  const pendingRewards = userRewards
    .filter(r => r.status === 'pending')
    .reduce((sum, r) => sum + r.rewardAmount, 0);
  
  res.json({
    rewards: userRewards,
    summary: {
      totalRewards,
      totalCount: userRewards.length,
      confirmedRewards,
      pendingRewards
    },
    pagination: {
      page: 1,
      limit: 10,
      total: userRewards.length,
      pages: 1
    }
  });
});

// Mock admin endpoints
app.get('/api/admin/dashboard', mockAuth, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  
  res.json({
    overview: {
      totalUsers: mockUsers.length,
      activeUsers: mockUsers.length,
      totalNodes: mockNodes.length,
      activeNodes: mockNodes.filter(n => n.isActive).length,
      totalStake: mockNodes.reduce((sum, n) => sum + n.stakeAmount, 0),
      totalRewards: mockRewards.reduce((sum, r) => sum + r.rewardAmount, 0),
      recentUsers: 1
    },
    roleStats: {
      admin: mockUsers.filter(u => u.role === 'admin').length,
      user: mockUsers.filter(u => u.role === 'user').length
    },
    recentRewards: mockRewards.map(r => ({
      date: r.rewardDate,
      amount: r.rewardAmount,
      count: 1
    })),
    topNodes: mockNodes.map(n => ({
      nodeName: n.nodeName,
      nodeAddress: n.nodeAddress,
      totalRewards: mockRewards
        .filter(r => r.nodeId === n.id)
        .reduce((sum, r) => sum + r.rewardAmount, 0)
    }))
  });
});

// Serve React app for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client/build', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 POKT Shannon Dashboard (Test Mode) running on port ${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}`);
  console.log(`🔧 Environment: Test Mode (No Oracle Database Required)`);
  console.log(`\n📝 Test Credentials:`);
  console.log(`   Admin: admin@poktshannon.com / admin123`);
  console.log(`   User:  user@example.com / user123`);
  console.log(`\n✨ Features Available:`);
  console.log(`   ✅ User Authentication`);
  console.log(`   ✅ Admin Dashboard`);
  console.log(`   ✅ User Dashboard`);
  console.log(`   ✅ Profile Management`);
  console.log(`   ✅ Mock Data Display`);
  console.log(`   ✅ Beautiful UI`);
});

