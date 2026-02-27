require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const { body, validationResult } = require('express-validator');
const { initializeDatabase, userDb, messageDb, callDb, ratingDb, sessionDb, ipHistoryDb, skillsHistoryDb, connectionHistoryDb, connectionMapDb, globalStatsDb, badgesDb, gamificationDb, flagsDb, adminDb } = require('./database');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

const app = express();
app.set('trust proxy', 1); // Trust ngrok/reverse proxy X-Forwarded-For headers

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again later.' }
});

const matchLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many match requests, slow down.' }
});

const ratingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many rating submissions.' }
});

const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many reports submitted.' }
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many image uploads.' }
});

// Cloudinary + multer for persistent image storage
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const cloudinaryStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'unscripted-chat',
    allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    transformation: [{ width: 1200, crop: 'limit' }]
  }
});

const upload = multer({
  storage: cloudinaryStorage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: ['https://unscripted-three.vercel.app', 'https://nu-unsquashable-joette.ngrok-free.dev', 'http://localhost:3001'],
    credentials: true
  },
  maxHttpBufferSize: 10e6  // 10MB — needed for base64 image sharing
});

// Initialize database
initializeDatabase();

// Middleware
app.use(cors({
  origin: ['https://unscripted-three.vercel.app', 'https://nu-unsquashable-joette.ngrok-free.dev', 'http://localhost:3001'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'ngrok-skip-browser-warning']
}));
app.use(express.json());

// JWT Secret — must be set via environment variable; server refuses to start without it
const INSECURE_DEFAULT = 'your-secret-key-change-in-production';
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET === INSECURE_DEFAULT) {
  console.error('FATAL: JWT_SECRET is not set or is using the insecure default value.');
  console.error('Set a strong random secret in your environment (e.g. backend/.env) before starting.');
  process.exit(1);
}

// Valid ISO country names for registration validation
const VALID_COUNTRIES = [
  'Afghanistan','Albania','Algeria','Andorra','Angola','Antigua and Barbuda','Argentina','Armenia',
  'Australia','Austria','Azerbaijan','Bahamas','Bahrain','Bangladesh','Barbados','Belarus','Belgium',
  'Belize','Benin','Bhutan','Bolivia','Bosnia and Herzegovina','Botswana','Brazil','Brunei',
  'Bulgaria','Burkina Faso','Burundi','Cabo Verde','Cambodia','Cameroon','Canada',
  'Central African Republic','Chad','Chile','China','Colombia','Comoros','Congo',
  'Democratic Republic of the Congo','Costa Rica','Croatia','Cuba','Cyprus','Czech Republic',
  'Denmark','Djibouti','Dominica','Dominican Republic','Ecuador','Egypt','El Salvador',
  'Equatorial Guinea','Eritrea','Estonia','Eswatini','Ethiopia','Fiji','Finland','France',
  'Gabon','Gambia','Georgia','Germany','Ghana','Greece','Grenada','Guatemala','Guinea',
  'Guinea-Bissau','Guyana','Haiti','Honduras','Hungary','Iceland','India','Indonesia','Iran',
  'Iraq','Ireland','Israel','Italy','Jamaica','Japan','Jordan','Kazakhstan','Kenya','Kiribati',
  'Kuwait','Kyrgyzstan','Laos','Latvia','Lebanon','Lesotho','Liberia','Libya','Liechtenstein',
  'Lithuania','Luxembourg','Madagascar','Malawi','Malaysia','Maldives','Mali','Malta',
  'Marshall Islands','Mauritania','Mauritius','Mexico','Micronesia','Moldova','Monaco','Mongolia',
  'Montenegro','Morocco','Mozambique','Myanmar','Namibia','Nauru','Nepal','Netherlands',
  'New Zealand','Nicaragua','Niger','Nigeria','North Korea','North Macedonia','Norway','Oman',
  'Pakistan','Palau','Palestine','Panama','Papua New Guinea','Paraguay','Peru','Philippines',
  'Poland','Portugal','Qatar','Romania','Russia','Rwanda','Saint Kitts and Nevis','Saint Lucia',
  'Saint Vincent and the Grenadines','Samoa','San Marino','Sao Tome and Principe','Saudi Arabia',
  'Senegal','Serbia','Seychelles','Sierra Leone','Singapore','Slovakia','Slovenia',
  'Solomon Islands','Somalia','South Africa','South Korea','South Sudan','Spain','Sri Lanka',
  'Sudan','Suriname','Sweden','Switzerland','Syria','Taiwan','Tajikistan','Tanzania','Thailand',
  'Timor-Leste','Togo','Tonga','Trinidad and Tobago','Tunisia','Turkey','Turkmenistan','Tuvalu',
  'Uganda','Ukraine','United Arab Emirates','United Kingdom','United States','Uruguay','Uzbekistan',
  'Vanuatu','Vatican City','Venezuela','Vietnam','Yemen','Zambia','Zimbabwe','Kosovo',
  'Hong Kong','Macau','Puerto Rico','Greenland','New Caledonia','French Polynesia'
];

// Runtime state (not persisted - these track active connections only)
const activeConnections = new Map(); // socketId -> userId
const chatRooms = new Map(); // roomId -> { user1Id, user2Id, callId, callType }
const matchingQueue = new Map(); // userId -> { timestamp, socketId, focus, skills, focusOnly }
const pendingMatches = new Map(); // roomId -> { user1Id, user2Id, callId, callType, focusTopic, timer, socketId1, socketId2, acceptedBy }
const ADMIN_USER_IDS = new Set((process.env.ADMIN_USER_IDS || '').split(',').filter(Boolean));

// Helper function to generate user ID
const generateUserId = () => {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
};

// Helper function to get client IP
const getClientIp = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0] ||
         req.headers['x-real-ip'] ||
         req.socket.remoteAddress ||
         req.connection.remoteAddress;
};

// Haversine formula — returns distance in miles between two lat/lon points
const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 3958.8; // Earth radius in miles
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    // Check token is still active in sessions table (not revoked on logout)
    const session = sessionDb.findByToken(token);
    if (!session) {
      return res.status(401).json({ error: 'Session expired or logged out' });
    }
    req.user = user;
    next();
  });
};

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Unscripted API is running' });
});

// Register user - UPDATED with IP, terms, skills
app.post('/api/auth/register', authLimiter, [
  body('username').trim().isLength({ min: 3, max: 20 }).escape(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('firstName').optional().trim().escape(),
  body('country').optional().trim().escape(),
  body('acceptedTerms').isBoolean(),
  body('acceptedPrivacy').isBoolean(),
  body('skill1').optional().trim().isLength({ max: 50 }),
  body('skill2').optional().trim().isLength({ max: 50 }),
  body('skill3').optional().trim().isLength({ max: 50 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { username, email, password, firstName, country, acceptedTerms, acceptedPrivacy, skill1, skill2, skill3 } = req.body;

  try {
    // Check if terms and privacy accepted
    if (!acceptedTerms || !acceptedPrivacy) {
      return res.status(400).json({ error: 'You must accept Terms & Privacy Policy' });
    }

    // Validate country if provided
    if (country && country.trim()) {
      const isValidCountry = VALID_COUNTRIES.some(c => c.toLowerCase() === country.trim().toLowerCase());
      if (!isValidCountry) {
        return res.status(400).json({ error: 'Invalid country.' });
      }
    }

    // Check if user exists
    const existingUser = userDb.findByUsername(username);
    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Get IP address
    const registrationIp = getClientIp(req);

    // Create user with all new fields
    const userId = generateUserId();
    const newUser = {
      id: userId,
      username,
      email,
      password: hashedPassword,
      firstName: firstName || '',
      country: country || '',
      registrationIp,
      lastLoginIp: registrationIp,
      acceptedTerms: true,
      acceptedPrivacy: true,
      termsAcceptedAt: new Date().toISOString(),
      skill1: skill1 || null,
      skill2: skill2 || null,
      skill3: skill3 || null
    };

    userDb.create(newUser);

    // Log IP
    ipHistoryDb.create(userId, registrationIp, true);

    // Generate JWT token
    const token = jwt.sign({ userId, username }, JWT_SECRET, { expiresIn: '30d' });

    // Return user data (without password)
    res.status(201).json({
      token,
      user: {
        id: userId,
        username,
        email,
        firstName: firstName || '',
        country: country || '',
        rating: 0,
        totalRatings: 0,
        totalConnections: 0
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// Login user - UPDATED with IP tracking
app.post('/api/auth/login', authLimiter, [
  body('username').trim().notEmpty(),
  body('password').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { username, password } = req.body;

  try {
    // Get IP
    const loginIp = getClientIp(req);

    // Find user
    const user = userDb.findByUsername(username);
    if (!user) {
      // Log failed attempt (no user ID available)
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) {
      // Log failed login
      ipHistoryDb.create(user.id, loginIp, false);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last login IP and online status
    userDb.updateLastLoginIp(user.id, loginIp);
    userDb.updateOnlineStatus(user.id, true);

    // Log successful login
    ipHistoryDb.create(user.id, loginIp, true);

    // Generate JWT token
    const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '30d' });

    // Store token in sessions table for revocation support
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    sessionDb.create(user.id, token, expiresAt);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.first_name,
        country: user.country,
        rating: user.rating,
        totalRatings: user.total_ratings,
        totalConnections: user.total_connections,
        isAdmin: ADMIN_USER_IDS.has(String(user.id))
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Logout user
app.post('/api/auth/logout', authenticateToken, (req, res) => {
  try {
    const token = req.headers['authorization'].split(' ')[1];
    sessionDb.deleteByToken(token);
    userDb.updateOnlineStatus(req.user.userId, false);
    userDb.clearActiveSession(req.user.userId);
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Server error during logout' });
  }
});

// Get user profile
app.get('/api/user/profile', authenticateToken, (req, res) => {
  try {
    const user = userDb.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.first_name,
      country: user.country,
      rating: user.rating,
      totalRatings: user.total_ratings,
      totalConnections: user.total_connections,
      isAdmin: ADMIN_USER_IDS.has(String(user.id))
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Server error fetching profile' });
  }
});

// Update user profile
app.put('/api/user/profile', authenticateToken, [
  body('email').optional().isEmail().normalizeEmail(),
  body('firstName').optional().trim().escape(),
  body('country').optional().trim().escape()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { email, firstName, country } = req.body;

    // Validate country if provided
    if (country && country.trim()) {
      const isValidCountry = VALID_COUNTRIES.some(c => c.toLowerCase() === country.trim().toLowerCase());
      if (!isValidCountry) {
        return res.status(400).json({ error: 'Invalid country.' });
      }
    }

    const user = userDb.findById(req.user.userId);

    userDb.updateProfile(
      req.user.userId,
      email || user.email,
      firstName || user.first_name,
      country || user.country
    );

    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Server error updating profile' });
  }
});

// Change password
app.put('/api/user/password', authenticateToken, [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 6 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { currentPassword, newPassword } = req.body;
    const user = userDb.findById(req.user.userId);

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    userDb.updatePassword(req.user.userId, hashedPassword);

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Password update error:', error);
    res.status(500).json({ error: 'Server error updating password' });
  }
});

// Get user skills
app.get('/api/user/skills', authenticateToken, (req, res) => {
  try {
    const user = userDb.findById(req.user.userId);
    res.json({
      skill1: user.skill_1,
      skill2: user.skill_2,
      skill3: user.skill_3,
      modificationsRemaining: Math.max(0, 3 - user.skills_modification_count)
    });
  } catch (error) {
    console.error('Skills fetch error:', error);
    res.status(500).json({ error: 'Server error fetching skills' });
  }
});

// Update user skills
app.put('/api/user/skills', authenticateToken, [
  body('skill1').optional().trim().isLength({ max: 50 }),
  body('skill2').optional().trim().isLength({ max: 50 }),
  body('skill3').optional().trim().isLength({ max: 50 })
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { skill1, skill2, skill3 } = req.body;
    const user = userDb.findById(req.user.userId);

    // Check modification limit
    if (user.skills_modification_count >= 3) {
      return res.status(403).json({ 
        error: 'Skill modification limit reached. You have used all 3 modifications.' 
      });
    }

    // Save to history
    skillsHistoryDb.create(
      user.id,
      user.skill_1, user.skill_2, user.skill_3,
      skill1 || null, skill2 || null, skill3 || null
    );

    // Update skills
    userDb.updateSkills(user.id, skill1 || null, skill2 || null, skill3 || null);

    res.json({ 
      message: 'Skills updated successfully',
      modificationsRemaining: Math.max(0, 2 - user.skills_modification_count)
    });
  } catch (error) {
    console.error('Skills update error:', error);
    res.status(500).json({ error: 'Server error updating skills' });
  }
});

// Get complete account data
app.get('/api/user/account', authenticateToken, (req, res) => {
  try {
    const user = userDb.findById(req.user.userId);
    const callStats = callDb.getStats(req.user.userId);
    const ratingBreakdown = ratingDb.getBreakdown(req.user.userId);

    res.json({
      profile: {
        username: user.username,
        email: user.email,
        firstName: user.first_name,
        country: user.country
      },
      skills: {
        skill1: user.skill_1,
        skill2: user.skill_2,
        skill3: user.skill_3,
        modificationsRemaining: Math.max(0, 3 - user.skills_modification_count)
      },
      stats: {
        totalConnections: user.total_connections,
        rating: user.rating,
        totalRatings: user.total_ratings,
        ratingBreakdown,
        voiceCalls: callStats.voice_calls,
        textChats: callStats.text_calls,
        totalCallTime: callStats.total_duration
      },
      ipInfo: {
        registrationIp: user.registration_ip,
        lastLoginIp: user.last_login_ip
      },
      currentSession: {
        active: !!user.current_session_id,
        sessionId: user.current_session_id,
        sessionType: user.current_session_type
      }
    });
  } catch (error) {
    console.error('Account fetch error:', error);
    res.status(500).json({ error: 'Server error fetching account data' });
  }
});

// Delete user account
app.delete('/api/user/account', authenticateToken, async (req, res) => {
  try {
    // Clear active session first
    userDb.clearActiveSession(req.user.userId);
    userDb.updateOnlineStatus(req.user.userId, false);
    
    // Delete user
    userDb.deleteUser(req.user.userId);

    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Account deletion error:', error);
    res.status(500).json({ error: 'Server error deleting account' });
  }
});

// Get user stats
app.get('/api/user/stats', authenticateToken, (req, res) => {
  try {
    const user = userDb.findById(req.user.userId);
    const callStats = callDb.getStats(req.user.userId);

    res.json({
      username: user.username,
      rating: user.rating,
      totalRatings: user.total_ratings,
      totalConnections: user.total_connections,
      callStats: callStats
    });
  } catch (error) {
    console.error('Stats fetch error:', error);
    res.status(500).json({ error: 'Server error fetching stats' });
  }
});

// Admin endpoint - get all users (UPDATED with camelCase)
app.get('/api/admin/users', authenticateToken, (req, res) => {
  if (!ADMIN_USER_IDS.has(String(req.user.userId))) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const allUsers = userDb.getAllUsers();
    const usersWithoutPasswords = allUsers.map(user => {
      return {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.first_name,
        country: user.country,
        rating: user.rating,
        totalRatings: user.total_ratings,
        totalConnections: user.total_connections,
        isOnline: user.is_online === 1,
        currentSessionId: user.current_session_id,
        currentSessionType: user.current_session_type,
        registrationIp: user.registration_ip,
        lastLoginIp: user.last_login_ip,
        skill1: user.skill_1,
        skill2: user.skill_2,
        skill3: user.skill_3,
        createdAt: user.created_at,
        updatedAt: user.updated_at
      };
    });
    
    res.json({ users: usersWithoutPasswords });
  } catch (error) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({ error: 'Server error fetching users' });
  }
});

// Delete user account (admin only)
app.delete('/api/user/:userId', authenticateToken, (req, res) => {
  if (!ADMIN_USER_IDS.has(String(req.user.userId))) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const userId = req.params.userId;
    userDb.deleteUser(userId);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('User deletion error:', error);
    res.status(500).json({ error: 'Server error deleting user' });
  }
});

// Upload image to Cloudinary (for chat image sharing)
app.post('/api/messages/upload', authenticateToken, uploadLimiter, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
  res.json({ url: req.file.path });
});

// Report / flag a user
app.post('/api/report', authenticateToken, reportLimiter, [
  body('reportedUserId').notEmpty(),
  body('roomId').notEmpty().trim(),
  body('reason').notEmpty().trim().isLength({ max: 100 }),
  body('details').optional().trim().isLength({ max: 500 }),
  body('description').optional().trim().isLength({ min: 10, max: 1000 })
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { reportedUserId, roomId, reason, details, description } = req.body;
    const reporterId = req.user.userId;

    if (reporterId === reportedUserId) {
      return res.status(400).json({ error: 'Cannot report yourself.' });
    }

    // Verify the two users were actually in this room
    if (!ratingDb.wasConnectedInRoom(reporterId, reportedUserId, roomId)) {
      return res.status(403).json({ error: 'You were not connected with this user in that session.' });
    }

    // Prevent duplicate reports for the same room
    if (flagsDb.hasReported(reporterId, roomId)) {
      return res.status(409).json({ error: 'You have already reported this session.' });
    }

    flagsDb.create(roomId, reporterId, reportedUserId, reason, details, description);
    res.json({ message: 'Report submitted. Thank you.' });
  } catch (error) {
    console.error('Report submission error:', error);
    res.status(500).json({ error: 'Server error submitting report' });
  }
});

// Admin: list all calls (paginated)
app.get('/api/admin/calls', authenticateToken, (req, res) => {
  if (!ADMIN_USER_IDS.has(String(req.user.userId))) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;
    const callType = req.query.callType || null;

    const calls = adminDb.getCalls(callType, limit, offset);
    const total = adminDb.getCallsCount(callType);
    res.json({ calls, total, page, limit });
  } catch (error) {
    console.error('Admin calls error:', error);
    res.status(500).json({ error: 'Server error fetching calls' });
  }
});

// Admin: single call detail
app.get('/api/admin/calls/:roomId', authenticateToken, (req, res) => {
  if (!ADMIN_USER_IDS.has(String(req.user.userId))) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const call = adminDb.getCallDetail(req.params.roomId);
    if (!call) return res.status(404).json({ error: 'Call not found' });
    res.json({ call });
  } catch (error) {
    console.error('Admin call detail error:', error);
    res.status(500).json({ error: 'Server error fetching call detail' });
  }
});

// Admin: platform analytics
app.get('/api/admin/analytics', authenticateToken, (req, res) => {
  if (!ADMIN_USER_IDS.has(String(req.user.userId))) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const analytics = adminDb.getAnalytics();
    res.json(analytics);
  } catch (error) {
    console.error('Admin analytics error:', error);
    res.status(500).json({ error: 'Server error fetching analytics' });
  }
});

// Admin: list flags
app.get('/api/admin/flags', authenticateToken, (req, res) => {
  if (!ADMIN_USER_IDS.has(String(req.user.userId))) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const status = req.query.status || null;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const flags = flagsDb.getAll(status, limit, offset);
    const total = flagsDb.countByStatus(status);
    res.json({ flags, total, page, limit });
  } catch (error) {
    console.error('Admin flags error:', error);
    res.status(500).json({ error: 'Server error fetching flags' });
  }
});

// Admin: enriched flag detail (flag data + call type + transcript + reported user stats)
app.get('/api/admin/flags/:flagId/detail', authenticateToken, (req, res) => {
  if (!ADMIN_USER_IDS.has(String(req.user.userId))) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const flagId = parseInt(req.params.flagId);
    if (isNaN(flagId)) return res.status(400).json({ error: 'Invalid flag ID' });

    const flagRow = adminDb.getFlagDetail(flagId);
    if (!flagRow) return res.status(404).json({ error: 'Flag not found' });

    const { call_type, reported_user_id, ...flag } = flagRow;

    const transcript = call_type === 'text'
      ? adminDb.getTranscript(flag.room_id)
      : [];

    const reported_user_stats = adminDb.getReportedUserStats(reported_user_id, flagId);

    res.json({ flag: { ...flag, reported_user_id }, call_type: call_type || 'unknown', transcript, reported_user_stats });
  } catch (error) {
    console.error('Admin flag detail error:', error);
    res.status(500).json({ error: 'Server error fetching flag detail' });
  }
});

// Admin: transcript for a flagged room
app.get('/api/admin/flags/:roomId/transcript', authenticateToken, (req, res) => {
  if (!ADMIN_USER_IDS.has(String(req.user.userId))) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const messages = adminDb.getTranscript(req.params.roomId);
    res.json({ messages });
  } catch (error) {
    console.error('Admin transcript error:', error);
    res.status(500).json({ error: 'Server error fetching transcript' });
  }
});

// Admin: resolve a flag
app.post('/api/admin/flags/:flagId/resolve', authenticateToken, [
  body('resolution_type').isIn(['against_tos', 'warning', 'no_issue']),
  body('notes').optional().trim().isLength({ max: 1000 })
], (req, res) => {
  if (!ADMIN_USER_IDS.has(String(req.user.userId))) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  try {
    const { resolution_type, notes } = req.body;
    const flagId = parseInt(req.params.flagId);
    const flag = flagsDb.getById(flagId);
    if (!flag) return res.status(404).json({ error: 'Flag not found' });

    flagsDb.resolve(flagId, req.user.userId, notes, resolution_type);
    res.json({ message: 'Flag updated.' });
  } catch (error) {
    console.error('Admin flag resolve error:', error);
    res.status(500).json({ error: 'Server error resolving flag' });
  }
});

// Submit rating
app.post('/api/rating/submit', authenticateToken, ratingLimiter, [
  body('ratedUserId').notEmpty(),
  body('roomId').notEmpty().trim(),
  body('ratingOverall').isInt({ min: 1, max: 5 }),
  body('ratingKnowledge').isInt({ min: 1, max: 5 }),
  body('ratingExperience').isInt({ min: 1, max: 5 }),
  body('ratingListening').isInt({ min: 1, max: 5 })
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { ratedUserId, roomId, ratingOverall, ratingKnowledge, ratingExperience, ratingListening } = req.body;
    const raterId = req.user.userId;

    // Verify the two users actually shared this room
    if (!ratingDb.wasConnectedInRoom(raterId, ratedUserId, roomId)) {
      return res.status(403).json({ error: 'You were not connected with this user in that session.' });
    }

    // Prevent duplicate ratings for the same room
    if (ratingDb.hasRatedInRoom(raterId, roomId)) {
      return res.status(409).json({ error: 'You have already rated this session.' });
    }

    // Save rating with all 4 categories
    ratingDb.create(raterId, ratedUserId, roomId, ratingOverall, ratingKnowledge, ratingExperience, ratingListening);

    // Update user's average rating
    const avgRating = (ratingOverall + ratingKnowledge + ratingExperience + ratingListening) / 4;
    userDb.updateRating(ratedUserId, avgRating);

    // Award +50 points for a 5-star overall rating, check rating badges
    if (ratingOverall === 5) {
      gamificationDb.awardPoints(ratedUserId, 50);
      const newBadges = gamificationDb.checkRatingBadges(ratedUserId);
      if (newBadges.length > 0) {
        const ratedSocketId = [...activeConnections.entries()].find(([, uid]) => uid === ratedUserId)?.[0];
        const ratedSocket = ratedSocketId ? io.sockets.sockets.get(ratedSocketId) : null;
        if (ratedSocket) ratedSocket.emit('badge_unlocked', { badges: newBadges, pointsAwarded: 50 });
      }
    }

    res.json({ message: 'Rating submitted successfully' });
  } catch (error) {
    console.error('Rating submission error:', error);
    res.status(500).json({ error: 'Server error submitting rating' });
  }
});

// Update user location
app.put('/api/user/location', authenticateToken, (req, res) => {
  const { latitude, longitude } = req.body;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    return res.status(400).json({ error: 'latitude and longitude must be numbers' });
  }
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return res.status(400).json({ error: 'Invalid coordinates' });
  }
  userDb.updateLocation(req.user.userId, latitude, longitude);
  res.json({ message: 'Location updated' });
});

// Get random online user for matching (with optional focus-based matchmaking)
app.get('/api/match/random', authenticateToken, matchLimiter, (req, res) => {
  const currentUserId = req.user.userId;

  try {
    const focus = req.query.focus?.trim().toLowerCase() || null;
    const callType = req.query.type === 'voice' ? 'voice' : 'text';
    const focusOnly = req.query.focusOnly === 'true';
    const localOnly = req.query.localOnly === 'true';

    // Penalty check
    const strikes = flagsDb.getUserStrikes(currentUserId);
    if (callType === 'voice' && strikes >= 5) {
      return res.status(403).json({
        error: 'Your account is temporarily restricted from voice chat due to community violations.',
        strikes, penaltyType: 'voice'
      });
    }
    if (strikes >= 10) {
      return res.status(403).json({
        error: 'Your account is temporarily restricted from all chat due to community violations.',
        strikes, penaltyType: 'all'
      });
    }

    // Load current user's skills and location
    const me = userDb.findById(currentUserId);
    const mySkills = [me.skill_1, me.skill_2, me.skill_3].filter(Boolean).map(s => s.toLowerCase());

    // Get current user's socket
    const currentUserSocket = Array.from(activeConnections.entries())
      .find(([_, userId]) => userId === currentUserId)?.[0];

    // Get waiting users (excluding self), optionally filtered by 100-mile radius
    const waitingUsers = Array.from(matchingQueue.entries()).filter(([userId]) => {
      if (userId === currentUserId) return false;
      if (!localOnly && !matchingQueue.get(userId)?.localOnly) return true;
      // Either side wants local-only: enforce distance check
      if (localOnly || matchingQueue.get(userId)?.localOnly) {
        if (!me.latitude || !me.longitude) return false;
        const other = userDb.findById(userId);
        if (!other?.latitude || !other?.longitude) return false;
        return haversineDistance(me.latitude, me.longitude, other.latitude, other.longitude) <= 100;
      }
      return true;
    });

    // Find skill match if focus provided
    let skillMatch = null;
    if (focus) {
      const matchEntry = waitingUsers.find(([_, data]) => {
        const theirSkills = (data.skills || []).map(s => s.toLowerCase());
        const theirFocus = (data.focus || '').toLowerCase();
        const theyHaveSkill = theirSkills.some(s => s.includes(focus) || focus.includes(s));
        const theyWantOurSkill = theirFocus && mySkills.some(s => s.includes(theirFocus) || theirFocus.includes(s));
        return theyHaveSkill || theyWantOurSkill;
      });
      skillMatch = matchEntry || null;
    }

    const selectedEntry = skillMatch || (focusOnly ? null : (waitingUsers.length > 0 ? waitingUsers[0] : null));

    if (selectedEntry) {
      const [matchedUserId, matchData] = selectedEntry;
      const matchedUser = userDb.findById(matchedUserId);

      if (!matchedUser || !matchedUser.is_online) {
        matchingQueue.delete(matchedUserId);
        return res.status(404).json({ error: 'No users available' });
      }

      // Remove matched user from queue
      matchingQueue.delete(matchedUserId);

      // Create room
      const roomId = `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      let callId;

      try {
        callId = callDb.create(roomId, currentUserId, matchedUserId, callType);
      } catch (callError) {
        console.error('Error creating call record:', callError);
      }

      // Increment connection count for both users
      userDb.incrementConnections(currentUserId);
      userDb.incrementConnections(matchedUserId);

      // Pending acceptance needed when the waiting user was in focus-only mode
      if (matchData.focusOnly) {
        const focusTopic = focus || matchData.focus;

        // Start 5-minute expiry timer
        const timer = setTimeout(() => {
          if (pendingMatches.has(roomId)) {
            pendingMatches.delete(roomId);
            chatRooms.delete(roomId);
            // Re-add focus-queue user back
            matchingQueue.set(matchedUserId, {
              timestamp: Date.now(),
              socketId: matchData.socketId,
              focus: matchData.focus,
              skills: matchData.skills || [],
              focusOnly: true
            });
            io.to(matchData.socketId).emit('focus_match_expired', { message: 'Match timed out, you are back in queue.' });
            if (currentUserSocket) {
              io.to(currentUserSocket).emit('focus_match_expired', { message: 'Match timed out.' });
            }
          }
        }, 300000);

        pendingMatches.set(roomId, {
          user1Id: matchedUserId,   // focus-queue user (must accept)
          user2Id: currentUserId,
          callId,
          callType,
          focusTopic,
          timer,
          socketId1: matchData.socketId,
          socketId2: currentUserSocket,
          acceptedBy: new Set()
        });

        // Pre-populate chatRooms so room data is ready when accepted
        chatRooms.set(roomId, {
          user1Id: currentUserId,
          user2Id: matchedUserId,
          callId,
          callType,
          createdAt: new Date()
        });

        const currentUserData = userDb.findById(currentUserId);

        // Notify focus-queue user (user1)
        io.to(matchData.socketId).emit('focus_match_available', {
          roomId,
          callType,
          matchedUser: {
            id: currentUserId,
            username: currentUserData.username,
            country: currentUserData.country,
            rating: currentUserData.rating
          },
          focusTopic,
          expiresIn: 300
        });

        // Notify current user (user2)
        if (currentUserSocket) {
          io.to(currentUserSocket).emit('focus_match_available', {
            roomId,
            callType,
            matchedUser: {
              id: matchedUserId,
              username: matchedUser.username,
              country: matchedUser.country,
              rating: matchedUser.rating
            },
            focusTopic,
            expiresIn: 300
          });
        }

        return res.status(202).json({ status: 'pending_acceptance', roomId });
      }

      // Immediate match (neither party is focus-only)
      chatRooms.set(roomId, {
        user1Id: currentUserId,
        user2Id: matchedUserId,
        callId,
        callType,
        createdAt: new Date()
      });

      // Notify waiting user via Socket.IO — look up their CURRENT socket to handle reconnects
      const matchedUserSocketId = [...activeConnections.entries()].find(([, uid]) => uid === matchedUserId)?.[0];
      if (matchedUserSocketId) {
        const currentUserData = userDb.findById(currentUserId);
        io.to(matchedUserSocketId).emit('match_found', {
          matchedUser: {
            id: currentUserId,
            username: currentUserData.username,
            first_name: currentUserData.first_name,
            country: currentUserData.country,
            rating: currentUserData.rating
          },
          roomId,
          callType
        });
      } else {
        console.log(`Cannot notify matched user ${matchedUserId}: no active socket`);
      }

      // Return matched user to current user
      res.json({
        id: matchedUser.id,
        username: matchedUser.username,
        firstName: matchedUser.first_name,
        country: matchedUser.country,
        rating: matchedUser.rating,
        roomId,
        callType
      });
    } else if (focusOnly) {
      // No match yet — add to focus queue, wait for socket event
      matchingQueue.set(currentUserId, {
        timestamp: Date.now(),
        socketId: currentUserSocket,
        focus,
        skills: mySkills,
        focusOnly: true,
        localOnly
      });
      console.log(`User ${currentUserId} added to focus queue (focus: ${focus})`);
      return res.status(202).json({ status: 'waiting_focus', focus });
    } else {
      // No match — add to general queue, client retries
      matchingQueue.set(currentUserId, {
        timestamp: Date.now(),
        socketId: currentUserSocket,
        focus,
        skills: mySkills,
        focusOnly: false,
        localOnly
      });
      console.log(`User ${currentUserId} added to general queue`);
      res.status(404).json({ error: 'No users available, added to queue' });
    }
  } catch (error) {
    console.error('Matching error:', error);
    res.status(500).json({ error: 'Server error during matching' });
  }
});

// Connection history
app.get('/api/user/connections/history', authenticateToken, (req, res) => {
  try {
    const history = connectionHistoryDb.getHistory(req.user.userId);
    res.json({ history });
  } catch (error) {
    console.error('Connection history error:', error);
    res.status(500).json({ error: 'Server error fetching connection history' });
  }
});

// Connection map countries
app.get('/api/user/connections/map', authenticateToken, (req, res) => {
  try {
    const rows = connectionMapDb.getCountries(req.user.userId);
    res.json({ countries: rows.map(r => r.country) });
  } catch (error) {
    console.error('Connection map error:', error);
    res.status(500).json({ error: 'Server error fetching connection map' });
  }
});

// Get reports submitted by the current user
app.get('/api/user/reports-submitted', authenticateToken, (req, res) => {
  try {
    const reports = flagsDb.getSubmittedByReporter(req.user.userId);
    const unread = flagsDb.getUnreadResolvedCount(req.user.userId);
    res.json({ reports, unread });
  } catch (error) {
    console.error('Reports submitted fetch error:', error);
    res.status(500).json({ error: 'Server error fetching submitted reports' });
  }
});

// Mark all resolved reports as viewed by reporter
app.post('/api/user/reports/mark-viewed', authenticateToken, (req, res) => {
  try {
    flagsDb.markAllViewedByReporter(req.user.userId);
    res.json({ ok: true });
  } catch (error) {
    console.error('Mark reports viewed error:', error);
    res.status(500).json({ error: 'Server error marking reports viewed' });
  }
});

// Get current user's strike count and penalty status
app.get('/api/user/strikes', authenticateToken, (req, res) => {
  try {
    const strikes = flagsDb.getUserStrikes(req.user.userId);
    res.json({ strikes, voicePenalty: strikes >= 5, textPenalty: strikes >= 10 });
  } catch (error) {
    console.error('Strikes fetch error:', error);
    res.status(500).json({ error: 'Server error fetching strikes' });
  }
});

// Global platform stats
app.get('/api/stats/global', (req, res) => {
  try {
    const users_online = globalStatsDb.getOnlineCount();
    const total_connections = globalStatsDb.getTotalConnections();
    let active_text_chats = 0;
    let active_voice_chats = 0;
    for (const room of chatRooms.values()) {
      if (room.callType === 'voice') active_voice_chats++;
      else active_text_chats++;
    }
    res.json({ users_online, active_text_chats, active_voice_chats, total_connections });
  } catch (error) {
    console.error('Global stats error:', error);
    res.status(500).json({ error: 'Server error fetching global stats' });
  }
});

// Leaderboard
app.get('/api/stats/leaderboard', (req, res) => {
  try {
    const leaderboard = gamificationDb.getLeaderboard();
    res.json({ leaderboard });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: 'Server error fetching leaderboard' });
  }
});

// User gamification data (streak, points, badges, rank)
app.get('/api/user/gamification', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const stats = gamificationDb.getUserStats(userId);
    const badges = badgesDb.getByUser(userId);
    const rank = gamificationDb.getUserRank(userId);
    res.json({ ...stats, badges, rank });
  } catch (error) {
    console.error('Gamification fetch error:', error);
    res.status(500).json({ error: 'Server error fetching gamification data' });
  }
});

// ==================== GAMIFICATION HELPER ====================

function awardConnectionGamification(userId, targetSocket) {
  try {
    const { newStreak, streakIncremented } = gamificationDb.updateStreak(userId);
    const pointsAwarded = 10 + (streakIncremented ? 20 : 0);
    gamificationDb.awardPoints(userId, pointsAwarded);

    const newBadges = [
      ...gamificationDb.checkConnectionBadges(userId),
      ...gamificationDb.checkStreakBadges(userId, newStreak)
    ];

    if (targetSocket) {
      if (newBadges.length > 0) {
        targetSocket.emit('badge_unlocked', { badges: newBadges, pointsAwarded, streak: newStreak });
      } else {
        targetSocket.emit('points_awarded', { pointsAwarded, streak: newStreak });
      }
    }
  } catch (err) {
    console.error('Gamification award error for', userId, err);
  }
}

// ==================== SOCKET.IO HANDLERS ====================

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Authenticate socket connection
  socket.on('authenticate', (token) => {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      activeConnections.set(socket.id, decoded.userId);

      console.log(`User ${decoded.username} authenticated on socket ${socket.id}`);

      // Update user online status
      userDb.updateOnlineStatus(decoded.userId, true);

      // If user was in the matchingQueue (e.g. reconnected), update their socketId
      if (matchingQueue.has(decoded.userId)) {
        const entry = matchingQueue.get(decoded.userId);
        entry.socketId = socket.id;
        matchingQueue.set(decoded.userId, entry);
      }
    } catch (err) {
      console.error('Socket authentication failed:', err);
      socket.emit('auth_error', { message: 'Authentication failed' });
      socket.disconnect();
    }
  });

  // Join a chat room
  socket.on('join_room', ({ roomId, mode }) => {
    const userId = activeConnections.get(socket.id);
    if (!userId) return;

    const strikes = flagsDb.getUserStrikes(userId);
    if (mode === 'voice' && strikes >= 5) {
      socket.emit('join_room_blocked', { reason: 'voice_penalty', strikes }); return;
    }
    if (strikes >= 10) {
      socket.emit('join_room_blocked', { reason: 'all_penalty', strikes }); return;
    }

    const room = chatRooms.get(roomId);
    if (!room) {
      socket.emit('error', { message: 'Room not found.' });
      return;
    }
    if (room.user1Id !== userId && room.user2Id !== userId) {
      socket.emit('error', { message: 'Not authorized for this room.' });
      return;
    }

    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId} for ${mode} chat`);

    // Update user's active session
    userDb.updateActiveSession(userId, roomId, mode);

    // Notify the user they've joined
    socket.emit('room_joined', { roomId });
  });

  // Handle text message
  socket.on('send_message', ({ roomId, message, sender, messageId, imageUrl }) => {
    const userId = activeConnections.get(socket.id);
    if (!userId) return;

    const room = chatRooms.get(roomId);
    if (!room) {
      console.error('Room not found:', roomId);
      return;
    }

    // Determine receiver
    const receiverId = room.user1Id === userId ? room.user2Id : room.user1Id;

    // Save message to database (imageUrl persisted alongside text)
    try {
      messageDb.create(roomId, userId, receiverId, message || '', imageUrl || null);
    } catch (err) {
      console.error('Error saving message:', err);
    }

    // Send to the other participant only (sender already added it locally)
    socket.to(roomId).emit('receive_message', {
      text: message,
      sender,
      time: new Date(),
      messageId,
      imageUrl: imageUrl || null
    });
  });

  // Helper: verify the socket's user is a participant in the given room
  const isRoomParticipant = (roomId) => {
    const userId = activeConnections.get(socket.id);
    if (!userId) return false;
    const room = chatRooms.get(roomId);
    return room && (room.user1Id === userId || room.user2Id === userId);
  };

  // Handle emoji reaction on a message
  socket.on('react_to_message', ({ roomId, messageId, emoji }) => {
    if (!isRoomParticipant(roomId)) return;
    socket.to(roomId).emit('message_reaction', { messageId, emoji });
  });

  // Handle image share (base64, ephemeral — not saved to DB)
  socket.on('send_image', ({ roomId, imageData, imageType, sender }) => {
    if (!isRoomParticipant(roomId)) return;
    socket.to(roomId).emit('receive_image', {
      imageData,
      imageType,
      sender,
      time: new Date()
    });
  });

  // Handle voice offer (WebRTC)
  socket.on('voice_offer', ({ roomId, offer }) => {
    if (!isRoomParticipant(roomId)) return;
    socket.to(roomId).emit('voice_offer', { offer });
  });

  // Handle voice answer (WebRTC)
  socket.on('voice_answer', ({ roomId, answer }) => {
    if (!isRoomParticipant(roomId)) return;
    socket.to(roomId).emit('voice_answer', { answer });
  });

  // Handle ICE candidates (WebRTC)
  socket.on('ice_candidate', ({ roomId, candidate }) => {
    if (!isRoomParticipant(roomId)) return;
    socket.to(roomId).emit('ice_candidate', { candidate });
  });

  // Leave room
  socket.on('leave_room', (roomId) => {
    const userId = activeConnections.get(socket.id);
    if (!userId) return;

    const room = chatRooms.get(roomId);
    if (room) {
      if (room.callId) {
        const duration = Math.floor((Date.now() - room.createdAt.getTime()) / 1000);
        try {
          callDb.endCall(room.callId, duration);
        } catch (err) {
          console.error('Error ending call:', err);
        }
      }

      // Award gamification to both users (only on first leave_room; room deleted after)
      const otherUserId = room.user1Id === userId ? room.user2Id : room.user1Id;
      awardConnectionGamification(userId, socket);

      const otherSocketId = [...activeConnections.entries()].find(([, uid]) => uid === otherUserId)?.[0];
      const otherSocket = otherSocketId ? io.sockets.sockets.get(otherSocketId) : null;
      awardConnectionGamification(otherUserId, otherSocket);

      chatRooms.delete(roomId); // Prevent double-processing on second leave_room
    }

    userDb.clearActiveSession(userId);
    socket.leave(roomId);
    socket.to(roomId).emit('user_left');
    console.log(`User ${userId} left room ${roomId}`);
  });

  // Cancel search
  socket.on('cancel_search', () => {
    const userId = activeConnections.get(socket.id);
    if (userId && matchingQueue.has(userId)) {
      matchingQueue.delete(userId);
      console.log(`User ${userId} cancelled search and removed from queue`);
    }
  });

  // Accept a pending focus match (only user1 — the focus-queue user — needs to accept)
  socket.on('accept_focus_match', ({ roomId }) => {
    const match = pendingMatches.get(roomId);
    if (!match) return;

    const userId = activeConnections.get(socket.id);
    if (userId !== match.user1Id && userId !== match.user2Id) return;

    match.acceptedBy.add(userId);

    if (match.acceptedBy.has(match.user1Id)) {
      clearTimeout(match.timer);
      pendingMatches.delete(roomId);

      const user1Data = userDb.findById(match.user1Id);
      const user2Data = userDb.findById(match.user2Id);

      io.to(match.socketId1).emit('match_found', {
        matchedUser: {
          id: user2Data.id,
          username: user2Data.username,
          first_name: user2Data.first_name,
          country: user2Data.country,
          rating: user2Data.rating
        },
        roomId,
        callType: match.callType
      });
      io.to(match.socketId2).emit('match_found', {
        matchedUser: {
          id: user1Data.id,
          username: user1Data.username,
          first_name: user1Data.first_name,
          country: user1Data.country,
          rating: user1Data.rating
        },
        roomId,
        callType: match.callType
      });
    }
  });

  // Decline a pending focus match
  socket.on('decline_focus_match', ({ roomId }) => {
    const match = pendingMatches.get(roomId);
    if (!match) return;

    const decliningUserId = activeConnections.get(socket.id);
    if (decliningUserId !== match.user1Id && decliningUserId !== match.user2Id) return;

    clearTimeout(match.timer);
    pendingMatches.delete(roomId);
    chatRooms.delete(roomId);

    // Re-add focus-queue user (user1) back to queue
    matchingQueue.set(match.user1Id, {
      timestamp: Date.now(),
      socketId: match.socketId1,
      focus: match.focusTopic,
      skills: [],
      focusOnly: true
    });

    // Notify user2 that match was declined
    io.to(match.socketId2).emit('focus_match_declined', { message: 'The user declined this focus match.' });
    // Notify user1 they are back in queue
    io.to(match.socketId1).emit('back_in_queue', { focus: match.focusTopic });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    const userId = activeConnections.get(socket.id);
    if (userId) {
      console.log(`User ${userId} disconnected`);

      // Update online status
      userDb.updateOnlineStatus(userId, false);

      // Clear active session
      userDb.clearActiveSession(userId);

      // Remove from matching queue
      matchingQueue.delete(userId);

      // Clean up any pending matches for this user
      for (const [roomId, match] of pendingMatches.entries()) {
        if (match.user1Id === userId || match.user2Id === userId) {
          clearTimeout(match.timer);
          pendingMatches.delete(roomId);
          chatRooms.delete(roomId);
          const otherSocketId = match.user1Id === userId ? match.socketId2 : match.socketId1;
          if (otherSocketId) {
            io.to(otherSocketId).emit('focus_match_declined', { message: 'The other user disconnected.' });
          }
        }
      }

      // Clean up active connection
      activeConnections.delete(socket.id);
    }
  });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Unscripted API server running on port ${PORT}`);
  console.log(`API Base URL: http://localhost:${PORT}/api`);
  console.log(`Socket.IO ready for real-time connections`);
});
