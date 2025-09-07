# POKT Shannon Node Rewards Dashboard

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org/)
[![Oracle Database](https://img.shields.io/badge/Oracle-Database-red.svg)](https://www.oracle.com/database/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A beautiful and modern full-stack application for managing POKT Shannon nodes, tracking rewards, and providing comprehensive user and admin management with Oracle database integration.

## 🌟 Live Demo

🚀 **Application is running at:** [http://localhost:3000](http://localhost:3000)

**Test Credentials:**
- **Admin:** `admin@poktshannon.com` / `admin123`
- **User:** `user@example.com` / `user123`

## 🌟 Features

### 🔐 Authentication & Authorization
- **Secure Login/Register** with JWT tokens
- **Role-based Access Control** (User/Admin)
- **Password Management** with secure hashing
- **Session Management** with automatic token refresh

### 👥 User Management
- **User Registration & Profile Management**
- **Admin User Management** with full CRUD operations
- **Role Assignment** (User/Admin)
- **Account Status Management**

### 📊 POKT Shannon Node Management
- **Node Registration & Management**
- **Real-time Rewards Calculation**
- **Stake Amount Tracking**
- **Performance Monitoring**

### 💰 Rewards System
- **Automated Rewards Calculation** based on POKT Shannon algorithm
- **Rewards History & Tracking**
- **Status Management** (Pending/Confirmed/Paid)
- **Detailed Analytics & Reporting**

### 🎨 Beautiful Modern UI
- **Responsive Design** that works on all devices
- **Glassmorphism Effects** with modern styling
- **Interactive Charts & Visualizations**
- **Dark/Light Theme Support**
- **Smooth Animations** with Framer Motion

### 🔧 Admin Dashboard
- **System Overview** with comprehensive statistics
- **User Management** with advanced filtering
- **Node Monitoring** across all users
- **Rewards Management** and approval system
- **System Settings** configuration

## 🛠 Technology Stack

### Backend
- **Node.js** with Express.js
- **Oracle Database** with oracledb driver
- **JWT Authentication** with bcryptjs
- **RESTful API** design
- **Rate Limiting** and security middleware

### Frontend
- **React 18** with modern hooks
- **React Router** for navigation
- **Axios** for API communication
- **Lucide React** for beautiful icons
- **React Hot Toast** for notifications
- **Framer Motion** for animations

### Database
- **Oracle Database** (localhost:1521/xepdb1)
- **Entity Relationship** design
- **Optimized Queries** with proper indexing
- **Data Validation** and constraints

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- Oracle Database (localhost:1521/xepdb1)
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd pokt-shannon-app
   ```

2. **Install backend dependencies**
   ```bash
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd client
   npm install
   cd ..
   ```

4. **Configure environment variables**
   ```bash
   # Edit config.env file with your Oracle database credentials
   DB_USER=your_username
   DB_PASSWORD=your_password
   DB_HOST=localhost
   DB_PORT=1521
   DB_SERVICE_NAME=xepdb1
   ```

5. **Start the application**
   ```bash
   # Start backend server
   npm start

   # In another terminal, start frontend
   cd client
   npm start
   ```

6. **Access the application**
   - Frontend: http://localhost:3001
   - Backend API: http://localhost:3000
   - Default Admin: admin@poktshannon.com / admin123

## 📁 Project Structure

```
pokt-shannon-app/
├── server.js                 # Main server file
├── package.json              # Backend dependencies
├── config.env               # Environment configuration
├── routes/                  # API routes
│   ├── auth.js             # Authentication routes
│   ├── users.js            # User management routes
│   ├── admin.js            # Admin dashboard routes
│   └── rewards.js          # Rewards calculation routes
├── middleware/              # Custom middleware
│   └── auth.js             # Authentication middleware
├── database/               # Database configuration
│   ├── connection.js       # Oracle connection setup
│   └── init.js            # Database initialization
└── client/                 # React frontend
    ├── src/
    │   ├── components/     # React components
    │   ├── contexts/       # React contexts
    │   └── App.js         # Main app component
    └── package.json       # Frontend dependencies
```

## 🗄️ Database Schema

### Users Table
- `id` - Primary key
- `email` - Unique email address
- `password_hash` - Encrypted password
- `first_name`, `last_name` - User names
- `role` - User role (user/admin)
- `is_active` - Account status
- `created_at`, `updated_at` - Timestamps

### POKT Nodes Table
- `id` - Primary key
- `node_address` - Unique node address
- `node_name` - Human-readable name
- `owner_id` - Foreign key to users
- `stake_amount` - POKT stake amount
- `is_active` - Node status
- `created_at`, `updated_at` - Timestamps

### Rewards Table
- `id` - Primary key
- `node_id` - Foreign key to pokt_nodes
- `user_id` - Foreign key to users
- `reward_amount` - Calculated reward
- `reward_date` - Date of reward
- `block_height` - Blockchain block
- `transaction_hash` - Transaction reference
- `status` - Reward status
- `created_at` - Timestamp

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/change-password` - Change password

### User Management
- `GET /api/users` - Get all users (admin)
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create user (admin)
- `PUT /api/users/:id` - Update user (admin)
- `DELETE /api/users/:id` - Delete user (admin)

### Admin Dashboard
- `GET /api/admin/dashboard` - Get dashboard stats
- `GET /api/admin/settings` - Get system settings
- `PUT /api/admin/settings` - Update settings
- `GET /api/admin/nodes` - Get all nodes
- `GET /api/admin/rewards` - Get all rewards

### Rewards
- `GET /api/rewards/calculate/:nodeId` - Calculate rewards
- `GET /api/rewards/user/:userId` - Get user rewards
- `POST /api/rewards` - Add reward (admin)
- `PUT /api/rewards/:id/status` - Update reward status

## 🎯 POKT Shannon Rewards Calculation

The application implements a sophisticated rewards calculation system:

```javascript
// Simplified POKT Shannon rewards formula
const dailyReward = stakeAmount * rewardsRate;
const totalReward = dailyReward * daysActive;

// Factors considered:
// - Stake amount
// - Time period
// - Network participation
// - Node performance
```

## 🔒 Security Features

- **JWT Token Authentication** with expiration
- **Password Hashing** using bcryptjs
- **Rate Limiting** to prevent abuse
- **CORS Protection** with proper headers
- **Input Validation** and sanitization
- **SQL Injection Prevention** with parameterized queries

## 📱 Responsive Design

The application is fully responsive and works seamlessly on:
- **Desktop** (1920px+)
- **Tablet** (768px - 1024px)
- **Mobile** (320px - 767px)

## 🧪 Testing

### Manual Testing Checklist

1. **Authentication**
   - [ ] User registration
   - [ ] User login
   - [ ] Password change
   - [ ] Profile update
   - [ ] Logout functionality

2. **User Dashboard**
   - [ ] View user statistics
   - [ ] Node management
   - [ ] Rewards tracking
   - [ ] Profile management

3. **Admin Dashboard**
   - [ ] System overview
   - [ ] User management
   - [ ] Node monitoring
   - [ ] Rewards management
   - [ ] System settings

4. **Database Integration**
   - [ ] Oracle connection
   - [ ] Data persistence
   - [ ] Query performance
   - [ ] Data integrity

## 🚀 Deployment

### Production Setup

1. **Environment Configuration**
   ```bash
   NODE_ENV=production
   JWT_SECRET=your_production_secret
   DB_USER=production_user
   DB_PASSWORD=production_password
   ```

2. **Build Frontend**
   ```bash
   cd client
   npm run build
   cd ..
   ```

3. **Start Production Server**
   ```bash
   npm start
   ```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the troubleshooting section below

## 🔧 Troubleshooting

### Common Issues

1. **Oracle Connection Failed**
   - Verify Oracle database is running
   - Check connection credentials in config.env
   - Ensure Oracle client is installed

2. **Frontend Build Errors**
   - Clear node_modules and reinstall
   - Check Node.js version compatibility
   - Verify all dependencies are installed

3. **Authentication Issues**
   - Check JWT_SECRET is set
   - Verify token expiration settings
   - Clear browser localStorage

4. **API Errors**
   - Check server logs for detailed errors
   - Verify database connection
   - Check API endpoint URLs

## 🎉 Success!

Your POKT Shannon Node Rewards Dashboard is now ready! The application provides a comprehensive solution for managing POKT nodes, tracking rewards, and administering users with a beautiful, modern interface.

**Default Admin Credentials:**
- Email: admin@poktshannon.com
- Password: admin123

**Features Ready to Use:**
- ✅ User registration and authentication
- ✅ Admin dashboard with system overview
- ✅ POKT node management
- ✅ Rewards calculation and tracking
- ✅ Beautiful responsive UI
- ✅ Oracle database integration
- ✅ Secure API endpoints
- ✅ Role-based access control

Enjoy managing your POKT Shannon network! 🚀
