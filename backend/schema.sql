-- Unscripted SQLite Database Schema - UPDATED

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  first_name TEXT,
  country TEXT,
  rating REAL DEFAULT 0.0,
  total_ratings INTEGER DEFAULT 0,
  total_connections INTEGER DEFAULT 0,
  is_online BOOLEAN DEFAULT 1,
  
  -- New IP tracking fields
  registration_ip TEXT,
  last_login_ip TEXT,
  
  -- New session tracking
  current_session_id TEXT,
  current_session_type TEXT CHECK(current_session_type IN ('text', 'voice', NULL)),
  
  -- Terms and Privacy acceptance
  accepted_terms BOOLEAN DEFAULT 0,
  accepted_privacy BOOLEAN DEFAULT 0,
  terms_accepted_at DATETIME,
  
  -- Expert skills (up to 3)
  skill_1 TEXT,
  skill_2 TEXT,
  skill_3 TEXT,
  skills_modification_count INTEGER DEFAULT 0,

  -- Gamification
  points INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  last_connection_date TEXT,

  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Badges table (gamification)
CREATE TABLE IF NOT EXISTS badges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  badge_type TEXT NOT NULL,
  unlocked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  UNIQUE(user_id, badge_type)
);

-- Messages table (stores all chat messages)
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  receiver_id TEXT NOT NULL,
  message_text TEXT NOT NULL,
  image_url TEXT,
  sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sender_id) REFERENCES users(id),
  FOREIGN KEY (receiver_id) REFERENCES users(id)
);

-- Calls table (stores voice call records)
CREATE TABLE IF NOT EXISTS calls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT NOT NULL,
  caller_id TEXT NOT NULL,
  receiver_id TEXT NOT NULL,
  call_type TEXT CHECK(call_type IN ('voice', 'text')) NOT NULL,
  duration_seconds INTEGER DEFAULT 0,
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  ended_at DATETIME,
  FOREIGN KEY (caller_id) REFERENCES users(id),
  FOREIGN KEY (receiver_id) REFERENCES users(id)
);

-- Ratings table (stores individual ratings with 4 subject categories)
CREATE TABLE IF NOT EXISTS ratings (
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
);

-- Sessions table (tracks login sessions)
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- IP Login History (tracks all login attempts)
CREATE TABLE IF NOT EXISTS ip_login_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  login_successful BOOLEAN NOT NULL,
  login_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Skills Modification History (tracks when users change their skills)
CREATE TABLE IF NOT EXISTS skills_modifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  old_skill_1 TEXT,
  old_skill_2 TEXT,
  old_skill_3 TEXT,
  new_skill_1 TEXT,
  new_skill_2 TEXT,
  new_skill_3 TEXT,
  modified_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_messages_room ON messages(room_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_calls_caller ON calls(caller_id);
CREATE INDEX IF NOT EXISTS idx_calls_receiver ON calls(receiver_id);
CREATE INDEX IF NOT EXISTS idx_ratings_rated ON ratings(rated_user_id);
CREATE INDEX IF NOT EXISTS idx_users_online ON users(is_online);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
CREATE INDEX IF NOT EXISTS idx_ip_history_user ON ip_login_history(user_id);
CREATE INDEX IF NOT EXISTS idx_users_skills ON users(skill_1, skill_2, skill_3);
CREATE INDEX IF NOT EXISTS idx_badges_user ON badges(user_id);
