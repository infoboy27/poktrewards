import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Zap, 
  Settings, 
  LogOut,
  Plus,
  Activity
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import LoadingSpinner from './LoadingSpinner';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load user stats and rewards
      const [statsResponse, rewardsResponse] = await Promise.all([
        axios.get(`/api/users/${user.id}`),
        axios.get(`/api/rewards/user/${user.id}`)
      ]);

      setStats(statsResponse.data);
      setRewards(rewardsResponse.data.rewards.slice(0, 5)); // Show only recent 5
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 8
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return <LoadingSpinner text="Loading your dashboard..." />;
  }

  return (
    <div className="main-container">
      {/* Header */}
      <div className="header">
        <h1>
          <Zap className="logo-icon" />
          POKT Shannon Dashboard
        </h1>
        <div className="header-actions">
          <div className="user-info">
            <div className="user-avatar">
              {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
            </div>
            <span>{user.firstName} {user.lastName}</span>
          </div>
          <button className="btn btn-secondary" onClick={logout}>
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>

      <div className="content">
        <div className="content-header">
          <h2>Welcome back, {user.firstName}!</h2>
          <p>Here's an overview of your POKT Shannon node performance and rewards.</p>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon primary">
              <Zap size={24} />
            </div>
            <div className="stat-value">{stats?.nodeCount || 0}</div>
            <div className="stat-label">Active Nodes</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon success">
              <TrendingUp size={24} />
            </div>
            <div className="stat-value">{formatAmount(stats?.totalStake || 0)}</div>
            <div className="stat-label">Total Stake (POKT)</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon warning">
              <BarChart3 size={24} />
            </div>
            <div className="stat-value">{formatAmount(stats?.totalRewards || 0)}</div>
            <div className="stat-label">Total Rewards (POKT)</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon danger">
              <Activity size={24} />
            </div>
            <div className="stat-value">{stats?.rewardCount || 0}</div>
            <div className="stat-label">Total Transactions</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '1rem', color: '#333' }}>Quick Actions</h3>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button className="btn btn-primary">
              <Plus size={16} />
              Add New Node
            </button>
            <button className="btn btn-secondary">
              <BarChart3 size={16} />
              View Analytics
            </button>
            <button className="btn btn-secondary">
              <Settings size={16} />
              Node Settings
            </button>
          </div>
        </div>

        {/* Recent Rewards */}
        <div className="table-container">
          <div className="chart-title">
            <TrendingUp size={20} />
            Recent Rewards
          </div>
          
          {rewards.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Node</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Block</th>
                </tr>
              </thead>
              <tbody>
                {rewards.map((reward) => (
                  <tr key={reward.id}>
                    <td>{formatDate(reward.rewardDate)}</td>
                    <td>
                      <div>
                        <div style={{ fontWeight: '500' }}>{reward.nodeName}</div>
                        <div style={{ fontSize: '0.8rem', color: '#666' }}>
                          {reward.nodeAddress?.slice(0, 8)}...{reward.nodeAddress?.slice(-6)}
                        </div>
                      </div>
                    </td>
                    <td style={{ fontWeight: '600', color: '#667eea' }}>
                      {formatAmount(reward.rewardAmount)} POKT
                    </td>
                    <td>
                      <span className={`status-badge ${reward.status}`}>
                        {reward.status}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
                      {reward.blockHeight || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <BarChart3 size={64} />
              <h3>No Rewards Yet</h3>
              <p>Start by adding your first POKT node to begin earning rewards.</p>
              <button className="btn btn-primary">
                <Plus size={16} />
                Add Your First Node
              </button>
            </div>
          )}
        </div>

        {/* Performance Chart Placeholder */}
        <div className="chart-container">
          <div className="chart-title">
            <Activity size={20} />
            Node Performance (Last 30 Days)
          </div>
          <div style={{ 
            height: '300px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            background: 'rgba(102, 126, 234, 0.05)',
            borderRadius: '12px',
            color: '#666'
          }}>
            <div style={{ textAlign: 'center' }}>
              <BarChart3 size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
              <p>Performance chart will be displayed here</p>
              <p style={{ fontSize: '0.9rem' }}>Add nodes to see performance data</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

