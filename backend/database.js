const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Database file path
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'unscripted.db');

// Create database connection (verbose SQL logging only in development)
const db = new Database(DB_PATH, {
  verbose: process.env.NODE_ENV === 'development' ? console.log : undefined
});

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Migrate ratings table from single-column to 4-column schema
function migrateRatingsTable() {
  const tableInfo = db.prepare('PRAGMA table_info(ratings)').all();
  const hasOldRatingColumn = tableInfo.some(col => col.name === 'rating');

  if (!hasOldRatingColumn) {
    return; // Already migrated or fresh install
  }

  console.log('Migrating ratings table to 4-column schema...');

  const migrate = db.transaction(() => {
    db.exec('ALTER TABLE ratings RENAME TO ratings_old');

    db.exec(`
      CREATE TABLE ratings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        rater_id TEXT NOT NULL,
        rated_user_id TEXT NOT NULL,
        room_id TEXT,
        rating_overall INTEGER CHECK(rating_overall >= 1 AND rating_overall <= 5) NOT NULL,
        rating_knowledge INTEGER CHECK(rating_knowledge >= 1 AND rating_knowledge <= 5) NOT NULL,
        rating_experience INTEGER CHECK(rating_experience >= 1 AND rating_experience <= 5) NOT NULL,
        rating_listening INTEGER CHECK(rating_listening >= 1 AND rating_listening <= 5) NOT NULL,
        rated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (rater_id) REFERENCES users(id),
        FOREIGN KEY (rated_user_id) REFERENCES users(id)
      )
    `);

    db.exec(`
      INSERT INTO ratings (id, rater_id, rated_user_id, room_id, rating_overall, rating_knowledge, rating_experience, rating_listening, rated_at)
      SELECT id, rater_id, rated_user_id, NULL, rating, rating, rating, rating, rated_at
      FROM ratings_old
    `);

    db.exec('DROP TABLE ratings_old');

    db.exec('CREATE INDEX IF NOT EXISTS idx_ratings_rated ON ratings(rated_user_id)');
    db.exec('CREATE INDEX IF NOT EXISTS idx_ratings_room ON ratings(room_id)');
  });

  migrate();
  console.log('Ratings table migration complete');
}

// Initialize database with schema
function migrateGamificationColumns() {
  const userCols = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
  if (!userCols.includes('points')) db.exec('ALTER TABLE users ADD COLUMN points INTEGER DEFAULT 0');
  if (!userCols.includes('current_streak')) db.exec('ALTER TABLE users ADD COLUMN current_streak INTEGER DEFAULT 0');
  if (!userCols.includes('last_connection_date')) db.exec('ALTER TABLE users ADD COLUMN last_connection_date TEXT');

  db.exec(`CREATE TABLE IF NOT EXISTS badges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    badge_type TEXT NOT NULL,
    unlocked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    UNIQUE(user_id, badge_type)
  )`);
  db.exec('CREATE INDEX IF NOT EXISTS idx_badges_user ON badges(user_id)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_users_points ON users(points DESC)');
}

function migrateLocationColumns() {
  const userCols = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
  if (!userCols.includes('latitude'))  db.exec('ALTER TABLE users ADD COLUMN latitude  REAL');
  if (!userCols.includes('longitude')) db.exec('ALTER TABLE users ADD COLUMN longitude REAL');
}

function migrateFlagsTable() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS flags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id TEXT NOT NULL,
      reporter_id TEXT NOT NULL,
      reported_user_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      details TEXT,
      description TEXT,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
      resolved_by TEXT,
      resolution_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME,
      FOREIGN KEY (reporter_id) REFERENCES users(id),
      FOREIGN KEY (reported_user_id) REFERENCES users(id)
    )
  `);
  db.exec('CREATE INDEX IF NOT EXISTS idx_flags_status ON flags(status)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_flags_room ON flags(room_id)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_flags_reporter ON flags(reporter_id)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_flags_reported ON flags(reported_user_id)');

  // Idempotent column additions for existing databases
  const flagCols = db.prepare('PRAGMA table_info(flags)').all().map(c => c.name);
  if (!flagCols.includes('description')) {
    db.exec('ALTER TABLE flags ADD COLUMN description TEXT');
  }
  if (!flagCols.includes('resolution_type')) {
    db.exec("ALTER TABLE flags ADD COLUMN resolution_type TEXT");
  }
  if (!flagCols.includes('viewed_by_reporter')) {
    db.exec("ALTER TABLE flags ADD COLUMN viewed_by_reporter BOOLEAN DEFAULT 0");
  }
}

function migrateMessagesTable() {
  const msgCols = db.prepare('PRAGMA table_info(messages)').all().map(c => c.name);
  if (!msgCols.includes('image_url')) {
    db.exec('ALTER TABLE messages ADD COLUMN image_url TEXT');
  }
}

function initializeDatabase() {
  const schemaPath = path.join(__dirname, 'schema-updated.sql');

  // If schema-updated.sql doesn't exist, try schema.sql
  const finalSchemaPath = fs.existsSync(schemaPath) ? schemaPath : path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(finalSchemaPath, 'utf8');

  // Execute schema
  db.exec(schema);

  // Migrate ratings table if needed
  migrateRatingsTable();

  // Ensure room index exists (for fresh installs; migration handles existing DBs)
  db.exec('CREATE INDEX IF NOT EXISTS idx_ratings_room ON ratings(room_id)');

  // Migrate gamification columns + badges table
  migrateGamificationColumns();

  // Migrate location columns
  migrateLocationColumns();

  // Create flags table
  migrateFlagsTable();

  // Migrate messages table (add image_url)
  migrateMessagesTable();

  console.log('Database initialized successfully');
}

// User operations
const userDb = {
  create: (user) => {
    const stmt = db.prepare(`
      INSERT INTO users (
        id, username, email, password, first_name, country, is_online,
        registration_ip, last_login_ip, accepted_terms, accepted_privacy, terms_accepted_at,
        skill_1, skill_2, skill_3
      )
      VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(
      user.id, user.username, user.email, user.password, user.firstName, user.country,
      user.registrationIp, user.lastLoginIp, 
      user.acceptedTerms ? 1 : 0, user.acceptedPrivacy ? 1 : 0, user.termsAcceptedAt,
      user.skill1 || null, user.skill2 || null, user.skill3 || null
    );
  },

  findByUsername: (username) => {
    const stmt = db.prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)');
    return stmt.get(username, username);
  },

  findById: (id) => {
    const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id);
  },

  updateOnlineStatus: (userId, isOnline) => {
    const stmt = db.prepare('UPDATE users SET is_online = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    return stmt.run(isOnline ? 1 : 0, userId);
  },

  updateLastLoginIp: (userId, ip) => {
    const stmt = db.prepare('UPDATE users SET last_login_ip = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    return stmt.run(ip, userId);
  },

  updateActiveSession: (userId, sessionId, sessionType) => {
    const stmt = db.prepare(`
      UPDATE users 
      SET current_session_id = ?, current_session_type = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    return stmt.run(sessionId, sessionType, userId);
  },

  clearActiveSession: (userId) => {
    const stmt = db.prepare(`
      UPDATE users 
      SET current_session_id = NULL, current_session_type = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(userId);
  },

  incrementConnections: (userId) => {
    const stmt = db.prepare('UPDATE users SET total_connections = total_connections + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    return stmt.run(userId);
  },

  updateRating: (userId, newRating) => {
    const user = userDb.findById(userId);
    if (!user) return;

    const currentTotal = user.rating * user.total_ratings;
    const newTotal = currentTotal + newRating;
    const newCount = user.total_ratings + 1;
    const avgRating = newTotal / newCount;

    const stmt = db.prepare(`
      UPDATE users 
      SET rating = ?, total_ratings = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    return stmt.run(avgRating, newCount, userId);
  },

  updateLocation: (userId, latitude, longitude) => {
    const stmt = db.prepare('UPDATE users SET latitude = ?, longitude = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    return stmt.run(latitude, longitude, userId);
  },

  updateProfile: (userId, email, firstName, country) => {
    const stmt = db.prepare(`
      UPDATE users 
      SET email = ?, first_name = ?, country = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    return stmt.run(email, firstName, country, userId);
  },

  updatePassword: (userId, newPasswordHash) => {
    const stmt = db.prepare(`
      UPDATE users 
      SET password = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    return stmt.run(newPasswordHash, userId);
  },

  updateSkills: (userId, skill1, skill2, skill3) => {
    const stmt = db.prepare(`
      UPDATE users 
      SET skill_1 = ?, skill_2 = ?, skill_3 = ?,
          skills_modification_count = skills_modification_count + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(skill1, skill2, skill3, userId);
  },

  getOnlineUsers: () => {
    const stmt = db.prepare('SELECT * FROM users WHERE is_online = 1');
    return stmt.all();
  },

  getAllUsers: () => {
    const stmt = db.prepare('SELECT * FROM users ORDER BY created_at DESC');
    return stmt.all();
  },

  deleteUser: (userId) => {
    const stmt = db.prepare('DELETE FROM users WHERE id = ?');
    return stmt.run(userId);
  },

  updateEmail: (userId, newEmail) => {
    const stmt = db.prepare('UPDATE users SET email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    return stmt.run(newEmail, userId);
  }
};

// Message operations
const messageDb = {
  create: (roomId, senderId, receiverId, text, imageUrl = null) => {
    const stmt = db.prepare(`
      INSERT INTO messages (room_id, sender_id, receiver_id, message_text, image_url)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(roomId, senderId, receiverId, text, imageUrl);
  },

  getByRoom: (roomId, limit = 100) => {
    const stmt = db.prepare(`
      SELECT * FROM messages 
      WHERE room_id = ? 
      ORDER BY sent_at DESC 
      LIMIT ?
    `);
    return stmt.all(roomId, limit);
  },

  getByUser: (userId, limit = 50) => {
    const stmt = db.prepare(`
      SELECT * FROM messages 
      WHERE sender_id = ? OR receiver_id = ? 
      ORDER BY sent_at DESC 
      LIMIT ?
    `);
    return stmt.all(userId, userId, limit);
  }
};

// Call operations
const callDb = {
  create: (roomId, callerId, receiverId, callType) => {
    const stmt = db.prepare(`
      INSERT INTO calls (room_id, caller_id, receiver_id, call_type)
      VALUES (?, ?, ?, ?)
    `);
    const result = stmt.run(roomId, callerId, receiverId, callType);
    return result.lastInsertRowid;
  },

  endCall: (callId, duration) => {
    const stmt = db.prepare(`
      UPDATE calls 
      SET duration_seconds = ?, ended_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    return stmt.run(duration, callId);
  },

  getByUser: (userId, limit = 20) => {
    const stmt = db.prepare(`
      SELECT * FROM calls 
      WHERE caller_id = ? OR receiver_id = ? 
      ORDER BY started_at DESC 
      LIMIT ?
    `);
    return stmt.all(userId, userId, limit);
  },

  getStats: (userId) => {
    const stmt = db.prepare(`
      SELECT 
        COUNT(*) as total_calls,
        SUM(CASE WHEN call_type = 'voice' THEN 1 ELSE 0 END) as voice_calls,
        SUM(CASE WHEN call_type = 'text' THEN 1 ELSE 0 END) as text_calls,
        SUM(duration_seconds) as total_duration
      FROM calls 
      WHERE caller_id = ? OR receiver_id = ?
    `);
    return stmt.get(userId, userId) || { total_calls: 0, voice_calls: 0, text_calls: 0, total_duration: 0 };
  }
};

// Rating operations
const ratingDb = {
  create: (raterId, ratedUserId, roomId, ratingOverall, ratingKnowledge, ratingExperience, ratingListening) => {
    const stmt = db.prepare(`
      INSERT INTO ratings (rater_id, rated_user_id, room_id, rating_overall, rating_knowledge, rating_experience, rating_listening)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(raterId, ratedUserId, roomId || null, ratingOverall, ratingKnowledge, ratingExperience, ratingListening);
  },

  getAverageRating: (userId) => {
    const stmt = db.prepare(`
      SELECT
        AVG(rating_overall) as avg_overall,
        AVG(rating_knowledge) as avg_knowledge,
        AVG(rating_experience) as avg_experience,
        AVG(rating_listening) as avg_listening,
        COUNT(*) as count
      FROM ratings
      WHERE rated_user_id = ?
    `);
    return stmt.get(userId);
  },

  getBreakdown: (userId) => {
    const stmt = db.prepare(`
      SELECT
        AVG(rating_overall) as avg_overall,
        AVG(rating_knowledge) as avg_knowledge,
        AVG(rating_experience) as avg_experience,
        AVG(rating_listening) as avg_listening,
        COUNT(*) as count
      FROM ratings
      WHERE rated_user_id = ?
    `);
    return stmt.get(userId);
  },

  // Returns true if raterId and ratedUserId shared the given room (per calls table)
  wasConnectedInRoom: (raterId, ratedUserId, roomId) => {
    const stmt = db.prepare(`
      SELECT 1 FROM calls
      WHERE room_id = ?
        AND ((caller_id = ? AND receiver_id = ?) OR (caller_id = ? AND receiver_id = ?))
      LIMIT 1
    `);
    return !!stmt.get(roomId, raterId, ratedUserId, ratedUserId, raterId);
  },

  // Returns true if raterId already submitted a rating for this room
  hasRatedInRoom: (raterId, roomId) => {
    const stmt = db.prepare(`
      SELECT 1 FROM ratings WHERE rater_id = ? AND room_id = ? LIMIT 1
    `);
    return !!stmt.get(raterId, roomId);
  }
};

// Connection history operations
const connectionHistoryDb = {
  getHistory: (userId) => {
    const stmt = db.prepare(`
      SELECT
        c.room_id,
        c.call_type,
        c.duration_seconds,
        c.started_at,
        CASE WHEN c.caller_id = ? THEN r_user.username ELSE c_user.username END as other_username,
        CASE WHEN c.caller_id = ? THEN r_user.country ELSE c_user.country END as other_country,
        rat.rating_overall,
        rat.rating_knowledge,
        rat.rating_experience,
        rat.rating_listening
      FROM calls c
      JOIN users c_user ON c_user.id = c.caller_id
      JOIN users r_user ON r_user.id = c.receiver_id
      LEFT JOIN ratings rat ON rat.room_id = c.room_id AND rat.rated_user_id = ?
      WHERE c.caller_id = ? OR c.receiver_id = ?
      ORDER BY c.started_at DESC
      LIMIT 20
    `);
    return stmt.all(userId, userId, userId, userId, userId);
  }
};

// Connection map operations
const connectionMapDb = {
  getCountries: (userId) => {
    const stmt = db.prepare(`
      SELECT DISTINCT country FROM (
        SELECT r_user.country as country
        FROM calls c
        JOIN users r_user ON r_user.id = c.receiver_id
        WHERE c.caller_id = ? AND r_user.country IS NOT NULL AND r_user.country != ''
        UNION
        SELECT c_user.country as country
        FROM calls c
        JOIN users c_user ON c_user.id = c.caller_id
        WHERE c.receiver_id = ? AND c_user.country IS NOT NULL AND c_user.country != ''
      )
    `);
    return stmt.all(userId, userId);
  }
};

// Global platform stats
const globalStatsDb = {
  getOnlineCount: () => {
    const stmt = db.prepare('SELECT COUNT(*) as count FROM users WHERE is_online = 1');
    return stmt.get().count;
  },

  getTotalConnections: () => {
    const stmt = db.prepare('SELECT SUM(total_connections) as total FROM users');
    const row = stmt.get();
    return Math.floor((row.total || 0) / 2);
  }
};

// Session operations
const sessionDb = {
  create: (userId, token, expiresAt) => {
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO sessions (user_id, token, expires_at)
      VALUES (?, ?, ?)
    `);
    return stmt.run(userId, token, expiresAt);
  },

  findByToken: (token) => {
    const stmt = db.prepare('SELECT * FROM sessions WHERE token = ? AND expires_at > CURRENT_TIMESTAMP');
    return stmt.get(token);
  },

  deleteByToken: (token) => {
    const stmt = db.prepare('DELETE FROM sessions WHERE token = ?');
    return stmt.run(token);
  },

  cleanExpired: () => {
    const stmt = db.prepare('DELETE FROM sessions WHERE expires_at <= CURRENT_TIMESTAMP');
    return stmt.run();
  }
};

// IP Login History operations
const ipHistoryDb = {
  create: (userId, ipAddress, successful) => {
    const stmt = db.prepare(`
      INSERT INTO ip_login_history (user_id, ip_address, login_successful)
      VALUES (?, ?, ?)
    `);
    return stmt.run(userId, ipAddress, successful ? 1 : 0);
  },
  
  getByUser: (userId, limit = 10) => {
    const stmt = db.prepare(`
      SELECT * FROM ip_login_history 
      WHERE user_id = ? 
      ORDER BY login_at DESC 
      LIMIT ?
    `);
    return stmt.all(userId, limit);
  },

  getFailedAttempts: (userId, hours = 24) => {
    const safeHours = parseInt(hours, 10);
    if (!Number.isFinite(safeHours) || safeHours < 0) {
      throw new Error('Invalid hours parameter');
    }
    const stmt = db.prepare(`
      SELECT COUNT(*) as count
      FROM ip_login_history
      WHERE user_id = ?
        AND login_successful = 0
        AND login_at > datetime('now', ?)
    `);
    return stmt.get(userId, `-${safeHours} hours`);
  }
};

// Skills Modification History operations
const skillsHistoryDb = {
  create: (userId, oldSkill1, oldSkill2, oldSkill3, newSkill1, newSkill2, newSkill3) => {
    const stmt = db.prepare(`
      INSERT INTO skills_modifications 
      (user_id, old_skill_1, old_skill_2, old_skill_3, new_skill_1, new_skill_2, new_skill_3)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(userId, oldSkill1, oldSkill2, oldSkill3, newSkill1, newSkill2, newSkill3);
  },

  getByUser: (userId) => {
    const stmt = db.prepare(`
      SELECT * FROM skills_modifications 
      WHERE user_id = ? 
      ORDER BY modified_at DESC
    `);
    return stmt.all(userId);
  }
};

// Badges operations
const badgesDb = {
  unlock: (userId, badgeType) => {
    const result = db.prepare('INSERT OR IGNORE INTO badges (user_id, badge_type) VALUES (?, ?)').run(userId, badgeType);
    return result.changes > 0; // true if newly unlocked
  },
  getByUser: (userId) => db.prepare('SELECT badge_type, unlocked_at FROM badges WHERE user_id = ? ORDER BY unlocked_at').all(userId)
};

// Gamification operations
const CONNECTION_BADGE_THRESHOLDS = [
  { count: 5,   badge: 'connections_5' },
  { count: 10,  badge: 'connections_10' },
  { count: 25,  badge: 'connections_25' },
  { count: 100, badge: 'connections_100' }
];
const STREAK_BADGE_THRESHOLDS = [
  { count: 3,  badge: 'streak_3' },
  { count: 7,  badge: 'streak_7' },
  { count: 30, badge: 'streak_30' }
];
const RATING_BADGE_THRESHOLDS = [
  { count: 5,  badge: 'top_rated_5' },
  { count: 10, badge: 'top_rated_10' },
  { count: 25, badge: 'top_rated_25' }
];

const gamificationDb = {
  // Update streak using UTC date; returns { newStreak, streakIncremented }
  updateStreak: (userId) => {
    const user = db.prepare('SELECT current_streak, last_connection_date FROM users WHERE id = ?').get(userId);
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    if (user.last_connection_date === today) {
      return { newStreak: user.current_streak, streakIncremented: false };
    }

    const newStreak = user.last_connection_date === yesterday ? user.current_streak + 1 : 1;
    db.prepare('UPDATE users SET current_streak = ?, last_connection_date = ? WHERE id = ?').run(newStreak, today, userId);
    return { newStreak, streakIncremented: true };
  },

  awardPoints: (userId, points) => {
    db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(points, userId);
  },

  checkConnectionBadges: (userId) => {
    const user = db.prepare('SELECT total_connections FROM users WHERE id = ?').get(userId);
    return CONNECTION_BADGE_THRESHOLDS
      .filter(({ count }) => user.total_connections >= count)
      .filter(({ badge }) => badgesDb.unlock(userId, badge))
      .map(({ badge }) => badge);
  },

  checkStreakBadges: (userId, streak) => {
    return STREAK_BADGE_THRESHOLDS
      .filter(({ count }) => streak >= count)
      .filter(({ badge }) => badgesDb.unlock(userId, badge))
      .map(({ badge }) => badge);
  },

  checkRatingBadges: (userId) => {
    const { count } = db.prepare('SELECT COUNT(*) as count FROM ratings WHERE rated_user_id = ? AND rating_overall = 5').get(userId);
    return RATING_BADGE_THRESHOLDS
      .filter(({ count: threshold }) => count >= threshold)
      .filter(({ badge }) => badgesDb.unlock(userId, badge))
      .map(({ badge }) => badge);
  },

  getLeaderboard: () => {
    return db.prepare(`
      SELECT username, country, points, current_streak, total_connections
      FROM users ORDER BY points DESC LIMIT 10
    `).all();
  },

  getUserRank: (userId) => {
    const result = db.prepare(`
      SELECT COUNT(*) + 1 as rank FROM users
      WHERE points > (SELECT points FROM users WHERE id = ?)
    `).get(userId);
    return result.rank;
  },

  getUserStats: (userId) => {
    return db.prepare(`
      SELECT points, current_streak, last_connection_date, total_connections
      FROM users WHERE id = ?
    `).get(userId);
  }
};

// Flag/report operations
const flagsDb = {
  create: (roomId, reporterId, reportedUserId, reason, details, description) => {
    return db.prepare(`
      INSERT INTO flags (room_id, reporter_id, reported_user_id, reason, details, description)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(roomId, reporterId, reportedUserId, reason, details || null, description || null);
  },

  hasReported: (reporterId, roomId) => {
    return !!db.prepare('SELECT 1 FROM flags WHERE reporter_id = ? AND room_id = ? LIMIT 1').get(reporterId, roomId);
  },

  getAll: (status, limit, offset) => {
    if (status) {
      return db.prepare(`
        SELECT f.*,
          reporter.username AS reporter_username,
          reported.username AS reported_username
        FROM flags f
        JOIN users reporter ON reporter.id = f.reporter_id
        JOIN users reported ON reported.id = f.reported_user_id
        WHERE f.status = ?
        ORDER BY f.created_at DESC
        LIMIT ? OFFSET ?
      `).all(status, limit, offset);
    }
    return db.prepare(`
      SELECT f.*,
        reporter.username AS reporter_username,
        reported.username AS reported_username
      FROM flags f
      JOIN users reporter ON reporter.id = f.reporter_id
      JOIN users reported ON reported.id = f.reported_user_id
      ORDER BY f.created_at DESC
      LIMIT ? OFFSET ?
    `).all(limit, offset);
  },

  countByStatus: (status) => {
    if (status) {
      return db.prepare('SELECT COUNT(*) as count FROM flags WHERE status = ?').get(status).count;
    }
    return db.prepare('SELECT COUNT(*) as count FROM flags').get().count;
  },

  getById: (flagId) => {
    return db.prepare(`
      SELECT f.*,
        reporter.username AS reporter_username,
        reported.username AS reported_username
      FROM flags f
      JOIN users reporter ON reporter.id = f.reporter_id
      JOIN users reported ON reported.id = f.reported_user_id
      WHERE f.id = ?
    `).get(flagId);
  },

  resolve: (flagId, resolvedBy, adminNotes, resolutionType) => {
    const status = resolutionType === 'no_issue' ? 'dismissed' : 'resolved';
    return db.prepare(`
      UPDATE flags
      SET status = ?, resolved_by = ?, resolution_notes = ?, resolution_type = ?,
          resolved_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, resolvedBy, adminNotes || null, resolutionType, flagId);
  },

  getUserStrikes: (userId) => {
    return db.prepare(`
      SELECT COUNT(*) as count FROM flags
      WHERE reported_user_id = ? AND resolution_type = 'against_tos'
      AND resolved_at >= datetime('now', '-30 days')
    `).get(userId).count;
  },

  getSubmittedByReporter: (reporterId) => {
    return db.prepare(`
      SELECT f.id, f.reason, f.details, f.description, f.status, f.resolution_type,
             f.resolution_notes, f.created_at, f.resolved_at, f.viewed_by_reporter,
             reported.username as reported_username
      FROM flags f
      JOIN users reported ON reported.id = f.reported_user_id
      WHERE f.reporter_id = ?
      ORDER BY f.created_at DESC
    `).all(reporterId);
  },

  getUnreadResolvedCount: (reporterId) => {
    return db.prepare(`
      SELECT COUNT(*) as count FROM flags
      WHERE reporter_id = ? AND status IN ('resolved', 'dismissed') AND viewed_by_reporter = 0
    `).get(reporterId).count;
  },

  markAllViewedByReporter: (reporterId) => {
    return db.prepare(`
      UPDATE flags SET viewed_by_reporter = 1
      WHERE reporter_id = ? AND status IN ('resolved', 'dismissed') AND viewed_by_reporter = 0
    `).run(reporterId);
  }
};

// Admin query operations
const adminDb = {
  getCalls: (callType, limit, offset) => {
    const byType = callType === 'voice' || callType === 'text';
    const sql = `
      SELECT c.*,
        caller.username AS caller_username, caller.country AS caller_country,
        receiver.username AS receiver_username, receiver.country AS receiver_country,
        (SELECT COUNT(*) FROM messages WHERE room_id = c.room_id) AS message_count,
        (SELECT COUNT(*) FROM flags WHERE room_id = c.room_id) AS flag_count
      FROM calls c
      JOIN users caller ON caller.id = c.caller_id
      JOIN users receiver ON receiver.id = c.receiver_id
      ${byType ? 'WHERE c.call_type = ?' : ''}
      ORDER BY c.started_at DESC
      LIMIT ? OFFSET ?
    `;
    return byType
      ? db.prepare(sql).all(callType, limit, offset)
      : db.prepare(sql).all(limit, offset);
  },

  getCallsCount: (callType) => {
    if (callType === 'voice' || callType === 'text') {
      return db.prepare('SELECT COUNT(*) as count FROM calls WHERE call_type = ?').get(callType).count;
    }
    return db.prepare('SELECT COUNT(*) as count FROM calls').get().count;
  },

  getCallDetail: (roomId) => {
    return db.prepare(`
      SELECT c.*,
        caller.username AS caller_username, caller.country AS caller_country,
        receiver.username AS receiver_username, receiver.country AS receiver_country,
        (SELECT COUNT(*) FROM messages WHERE room_id = c.room_id) AS message_count,
        (SELECT COUNT(*) FROM ratings WHERE room_id = c.room_id) AS rating_count,
        (SELECT COUNT(*) FROM flags WHERE room_id = c.room_id) AS flag_count
      FROM calls c
      JOIN users caller ON caller.id = c.caller_id
      JOIN users receiver ON receiver.id = c.receiver_id
      WHERE c.room_id = ?
    `).get(roomId);
  },

  getAnalytics: () => {
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    const totalCalls = db.prepare('SELECT COUNT(*) as count FROM calls').get().count;
    const totalMessages = db.prepare('SELECT COUNT(*) as count FROM messages').get().count;
    const voiceCalls = db.prepare("SELECT COUNT(*) as count FROM calls WHERE call_type = 'voice'").get().count;
    const textCalls = db.prepare("SELECT COUNT(*) as count FROM calls WHERE call_type = 'text'").get().count;
    const avgDurationRow = db.prepare('SELECT AVG(duration_seconds) as avg FROM calls WHERE duration_seconds IS NOT NULL').get();
    const pendingFlags = db.prepare("SELECT COUNT(*) as count FROM flags WHERE status = 'pending'").get().count;
    const callsPerDay = db.prepare(`
      SELECT date(started_at) as date, COUNT(*) as count
      FROM calls
      WHERE started_at >= date('now', '-14 days')
      GROUP BY date(started_at)
      ORDER BY date ASC
    `).all();
    const usersPerDay = db.prepare(`
      SELECT date(created_at) as date, COUNT(*) as count
      FROM users
      WHERE created_at >= date('now', '-14 days')
      GROUP BY date(created_at)
      ORDER BY date ASC
    `).all();
    const topCountries = db.prepare(`
      SELECT country, COUNT(*) as count
      FROM users
      WHERE country IS NOT NULL AND country != ''
      GROUP BY country
      ORDER BY count DESC
      LIMIT 10
    `).all();
    return { totalUsers, totalCalls, totalMessages, voiceCalls, textCalls,
      avgDuration: Math.round(avgDurationRow.avg || 0), pendingFlags, callsPerDay, usersPerDay, topCountries };
  },

  getTranscript: (roomId) => {
    return db.prepare(`
      SELECT m.id, m.room_id, m.sender_id, m.receiver_id, m.message_text, m.image_url, m.sent_at,
             sender.username AS sender_username
      FROM messages m
      JOIN users sender ON sender.id = m.sender_id
      WHERE m.room_id = ?
      ORDER BY m.sent_at ASC
    `).all(roomId);
  },

  getFlagDetail: (flagId) => {
    return db.prepare(`
      SELECT f.*,
        reporter.username AS reporter_username,
        reported.username AS reported_username,
        c.call_type
      FROM flags f
      JOIN users reporter ON reporter.id = f.reporter_id
      JOIN users reported ON reported.id = f.reported_user_id
      LEFT JOIN calls c ON c.room_id = f.room_id
      WHERE f.id = ?
    `).get(flagId);
  },

  getReportedUserStats: (userId, excludeFlagId) => {
    const total_calls = db.prepare(`
      SELECT COUNT(*) as count FROM calls WHERE caller_id = ? OR receiver_id = ?
    `).get(userId, userId).count;

    const ratingRow = db.prepare(`
      SELECT AVG(rating_overall) as avg FROM ratings WHERE rated_user_id = ?
    `).get(userId);

    const prior_flags = db.prepare(`
      SELECT COUNT(*) as count FROM flags WHERE reported_user_id = ? AND id != ?
    `).get(userId, excludeFlagId).count;

    return {
      total_calls,
      avg_rating: ratingRow.avg ? Math.round(ratingRow.avg * 10) / 10 : null,
      prior_flags
    };
  }
};

// Export all database operations
module.exports = {
  db,
  initializeDatabase,
  userDb,
  messageDb,
  callDb,
  ratingDb,
  sessionDb,
  ipHistoryDb,
  skillsHistoryDb,
  connectionHistoryDb,
  connectionMapDb,
  globalStatsDb,
  badgesDb,
  gamificationDb,
  flagsDb,
  adminDb
};
