import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Zap, 
  Settings, 
  LogOut,
  Shield,
  Activity,
  UserPlus,
  Database
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import LoadingSpinner from './LoadingSpinner';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAdminDashboard();
  }, []);

  const loadAdminDashboard = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/admin/dashboard');
      setDashboardData(response.data);
    } catch (error) {
      console.error('Failed to load admin dashboard:', error);
      toast.error('Failed to load admin dashboard');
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

  const formatNumber = (num) => {
    return new Intl.NumberFormat().format(num);
  };

  if (loading) {
    return <LoadingSpinner text="Loading admin dashboard..." />;
  }

  return (
    <div className="main-container">
      {/* Header */}
      <div className="header">
        <h1>
          <Shield className="logo-icon" />
          Admin Dashboard
        </h1>
        <div className="header-actions">
          <div className="user-info">
            <div className="user-avatar">
              {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
            </div>
            <span>{user.firstName} {user.lastName} (Admin)</span>
          </div>
          <button className="btn btn-secondary" onClick={logout}>
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>

      <div className="content">
        <div className="content-header">
          <h2>System Overview</h2>
          <p>Monitor and manage the POKT Shannon network and user activities.</p>
        </div>

        {/* Overview Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon primary">
              <Users size={24} />
            </div>
            <div className="stat-value">{formatNumber(dashboardData?.overview?.totalUsers || 0)}</div>
            <div className="stat-label">Total Users</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon success">
              <Activity size={24} />
            </div>
            <div className="stat-value">{formatNumber(dashboardData?.overview?.activeUsers || 0)}</div>
            <div className="stat-label">Active Users</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon warning">
              <Zap size={24} />
            </div>
            <div className="stat-value">{formatNumber(dashboardData?.overview?.totalNodes || 0)}</div>
            <div className="stat-label">Total Nodes</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon danger">
              <TrendingUp size={24} />
            </div>
            <div className="stat-value">{formatAmount(dashboardData?.overview?.totalStake || 0)}</div>
            <div className="stat-label">Total Stake (POKT)</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon primary">
              <BarChart3 size={24} />
            </div>
            <div className="stat-value">{formatAmount(dashboardData?.overview?.totalRewards || 0)}</div>
            <div className="stat-label">Total Rewards (POKT)</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon success">
              <UserPlus size={24} />
            </div>
            <div className="stat-value">{formatNumber(dashboardData?.overview?.recentUsers || 0)}</div>
            <div className="stat-label">New Users (7 days)</div>
          </div>
        </div>

        {/* Role Statistics */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '1rem', color: '#333' }}>User Roles Distribution</h3>
          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: '#667eea' }}>
                {dashboardData?.roleStats?.admin || 0}
              </div>
              <div style={{ color: '#666', fontSize: '0.9rem' }}>Administrators</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: '#51cf66' }}>
                {dashboardData?.roleStats?.user || 0}
              </div>
              <div style={{ color: '#666', fontSize: '0.9rem' }}>Regular Users</div>
            </div>
          </div>
        </div>

        {/* Recent Rewards Chart */}
        <div className="chart-container">
          <div className="chart-title">
            <TrendingUp size={20} />
            Recent Rewards Activity (Last 30 Days)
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
              <p>Rewards activity chart will be displayed here</p>
              <p style={{ fontSize: '0.9rem' }}>Chart integration coming soon</p>
            </div>
          </div>
        </div>

        {/* Top Performing Nodes */}
        <div className="table-container">
          <div className="chart-title">
            <Zap size={20} />
            Top Performing Nodes
          </div>
          
          {dashboardData?.topNodes && dashboardData.topNodes.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Node Name</th>
                  <th>Address</th>
                  <th>Total Rewards</th>
                </tr>
              </thead>
              <tbody>
                {dashboardData.topNodes.map((node, index) => (
                  <tr key={index}>
                    <td style={{ fontWeight: '500' }}>{node.nodeName}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
                      {node.nodeAddress?.slice(0, 12)}...{node.nodeAddress?.slice(-8)}
                    </td>
                    <td style={{ fontWeight: '600', color: '#667eea' }}>
                      {formatAmount(node.totalRewards)} POKT
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <Zap size={64} />
              <h3>No Node Data</h3>
              <p>No nodes have been registered yet.</p>
            </div>
          )}
        </div>

        {/* Admin Actions */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem', color: '#333' }}>Admin Actions</h3>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button className="btn btn-primary">
              <UserPlus size={16} />
              Manage Users
            </button>
            <button className="btn btn-secondary">
              <Database size={16} />
              System Settings
            </button>
            <button className="btn btn-secondary">
              <BarChart3 size={16} />
              View Reports
            </button>
            <button className="btn btn-danger">
              <Settings size={16} />
              Maintenance Mode
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

