import React, { useEffect, useState } from 'react';
import { MessageCircle, Phone, Star, Trophy, Zap, Globe, Brain, Shield, Flame, TrendingUp, Users, Award } from 'lucide-react';

const API_BASE_URL = 'https://nu-unsquashable-joette.ngrok-free.dev/api';

// ── Hero SVG Illustration ─────────────────────────────────────────────────────
function HeroIllustration() {
  return (
    <svg viewBox="0 0 480 380" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full max-w-lg mx-auto">
      {/* Soft background glow */}
      <ellipse cx="240" cy="190" rx="200" ry="170" fill="url(#bgGlow)" opacity="0.35" />

      {/* Connecting lines */}
      <line x1="120" y1="120" x2="240" y2="190" stroke="#14b8a6" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.6" />
      <line x1="360" y1="100" x2="240" y2="190" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.6" />
      <line x1="80"  y1="260" x2="240" y2="190" stroke="#10b981" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.6" />
      <line x1="400" y1="280" x2="240" y2="190" stroke="#14b8a6" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.6" />
      <line x1="200" y1="310" x2="240" y2="190" stroke="#6366f1" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.5" />
      <line x1="300" y1="50"  x2="240" y2="190" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.5" />

      {/* Central hub */}
      <circle cx="240" cy="190" r="38" fill="url(#hubGrad)" />
      <circle cx="240" cy="190" r="44" stroke="#14b8a6" strokeWidth="2" opacity="0.3" fill="none" />
      <circle cx="240" cy="190" r="52" stroke="#14b8a6" strokeWidth="1" opacity="0.15" fill="none" />
      {/* Chat icon inside hub */}
      <rect x="225" y="177" width="30" height="22" rx="5" fill="white" opacity="0.95" />
      <rect x="229" y="182" width="22" height="2.5" rx="1.2" fill="#14b8a6" />
      <rect x="229" y="187" width="16" height="2.5" rx="1.2" fill="#14b8a6" />
      <polygon points="229,203 229,196 236,203" fill="white" opacity="0.95" />

      {/* Avatar nodes */}
      {/* Top-left - purple */}
      <circle cx="120" cy="120" r="28" fill="url(#av1)" />
      <circle cx="120" cy="111" r="9" fill="white" opacity="0.9" />
      <ellipse cx="120" cy="134" rx="13" ry="8" fill="white" opacity="0.9" />
      {/* Bubble */}
      <rect x="142" y="96" width="44" height="20" rx="8" fill="white" filter="url(#shadow)" />
      <polygon points="142,110 134,116 150,116" fill="white" />
      <rect x="148" y="102" width="28" height="3" rx="1.5" fill="#a78bfa" />
      <rect x="148" y="108" width="20" height="3" rx="1.5" fill="#ddd6fe" />

      {/* Top-right - blue */}
      <circle cx="360" cy="100" r="28" fill="url(#av2)" />
      <circle cx="360" cy="91"  r="9" fill="white" opacity="0.9" />
      <ellipse cx="360" cy="114" rx="13" ry="8" fill="white" opacity="0.9" />
      {/* Bubble */}
      <rect x="290" y="76" width="44" height="20" rx="8" fill="white" filter="url(#shadow)" />
      <polygon points="334,86 342,92 334,92" fill="white" />
      <rect x="296" y="82" width="28" height="3" rx="1.5" fill="#3b82f6" />
      <rect x="296" y="88" width="18" height="3" rx="1.5" fill="#bfdbfe" />

      {/* Left - teal */}
      <circle cx="80" cy="260" r="28" fill="url(#av3)" />
      <circle cx="80" cy="251" r="9" fill="white" opacity="0.9" />
      <ellipse cx="80" cy="274" rx="13" ry="8" fill="white" opacity="0.9" />

      {/* Right - emerald */}
      <circle cx="400" cy="280" r="28" fill="url(#av4)" />
      <circle cx="400" cy="271" r="9" fill="white" opacity="0.9" />
      <ellipse cx="400" cy="294" rx="13" ry="8" fill="white" opacity="0.9" />

      {/* Bottom-left - indigo */}
      <circle cx="200" cy="310" r="22" fill="url(#av5)" />
      <circle cx="200" cy="303" r="7" fill="white" opacity="0.9" />
      <ellipse cx="200" cy="321" rx="10" ry="6" fill="white" opacity="0.9" />

      {/* Top-center - amber */}
      <circle cx="300" cy="50" r="22" fill="url(#av6)" />
      <circle cx="300" cy="43" r="7" fill="white" opacity="0.9" />
      <ellipse cx="300" cy="61" rx="10" ry="6" fill="white" opacity="0.9" />

      {/* Floating flag emoji-style dots */}
      <circle cx="155" cy="165" r="5" fill="#14b8a6" opacity="0.7" />
      <circle cx="325" cy="155" r="4" fill="#3b82f6" opacity="0.7" />
      <circle cx="160" cy="230" r="4" fill="#10b981" opacity="0.6" />
      <circle cx="330" cy="240" r="5" fill="#f59e0b" opacity="0.7" />

      <defs>
        <radialGradient id="bgGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%"  stopColor="#ccfbf1" />
          <stop offset="100%" stopColor="#eff6ff" />
        </radialGradient>
        <linearGradient id="hubGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%"  stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
        <linearGradient id="av1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" /><stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
        <linearGradient id="av2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b82f6" /><stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="av3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#14b8a6" /><stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
        <linearGradient id="av4" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#10b981" /><stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="av5" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6366f1" /><stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
        <linearGradient id="av6" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f59e0b" /><stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.12" />
        </filter>
      </defs>
    </svg>
  );
}

// ── Feature Card ───────────────────────────────────────────────────────────────
function FeatureCard({ icon: Icon, iconBg, iconColor, title, description }) {
  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 flex flex-col gap-4 hover:shadow-lg transition-shadow duration-200">
      <div className={`w-12 h-12 ${iconBg} rounded-xl flex items-center justify-center flex-shrink-0`}>
        <Icon className={`w-6 h-6 ${iconColor}`} />
      </div>
      <div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-500 text-sm leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

// ── Main Landing Page ──────────────────────────────────────────────────────────
export default function LandingPage({ onLogin, onRegister }) {
  const [stats, setStats] = useState({ users_online: 0, total_connections: 0, active_text_chats: 0, active_voice_chats: 0 });

  useEffect(() => {
    fetch(`${API_BASE_URL}/stats/global`, { headers: { 'ngrok-skip-browser-warning': 'true' } })
      .then(r => r.json()).then(setStats).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-gray-50" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');`}</style>

      {/* ── Navbar ── */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-lg flex items-center justify-center">
              <MessageCircle className="w-4.5 h-4.5 text-white w-5 h-5" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
              Unscripted
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={onLogin}
              className="px-5 py-2 text-sm font-semibold text-teal-600 border-2 border-teal-200 rounded-xl hover:bg-teal-50 transition-colors duration-150">
              Sign In
            </button>
            <button onClick={onRegister}
              className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-teal-500 to-emerald-500 rounded-xl hover:from-teal-600 hover:to-emerald-600 transition-all duration-150 shadow-md hover:shadow-lg">
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* ── Live Stats Bar ── */}
      <div className="bg-gradient-to-r from-teal-500 to-emerald-500 text-white py-2 text-center text-sm font-medium">
        <span className="mx-3">{stats.users_online} Online Now</span>
        <span className="opacity-50">|</span>
        <span className="mx-3">{stats.active_text_chats} Text Chats</span>
        <span className="opacity-50">|</span>
        <span className="mx-3">{stats.active_voice_chats} Voice Calls</span>
        <span className="opacity-50">|</span>
        <span className="mx-3">{(stats.total_connections || 0).toLocaleString()} Total Connections Made</span>
      </div>

      {/* ── Hero ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 bg-teal-50 border border-teal-200 text-teal-700 text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
              <span className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-pulse" />
              100% Human. Zero AI.
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 leading-tight mb-6">
              Real Conversations.<br />
              Real People.<br />
              <span className="bg-gradient-to-r from-teal-500 to-emerald-500 bg-clip-text text-transparent">
                Completely Unscripted.
              </span>
            </h1>
            <p className="text-lg text-gray-500 leading-relaxed mb-8 max-w-lg">
              Randomly connect with strangers from around the world through voice or text.
              No bots, no scripts, no algorithm—just genuine human conversation.
            </p>
            <div className="flex flex-wrap gap-4">
              <button onClick={onRegister}
                className="flex items-center gap-2 bg-gradient-to-r from-teal-500 to-emerald-500 text-white px-8 py-4 rounded-2xl font-semibold text-base shadow-lg hover:shadow-xl hover:from-teal-600 hover:to-emerald-600 transition-all duration-200 transform hover:-translate-y-0.5">
                <Users className="w-5 h-5" /> Create Free Account
              </button>
              <button onClick={onLogin}
                className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white px-8 py-4 rounded-2xl font-semibold text-base shadow-lg hover:shadow-xl hover:from-blue-600 hover:to-cyan-600 transition-all duration-200 transform hover:-translate-y-0.5">
                <MessageCircle className="w-5 h-5" /> Sign In
              </button>
            </div>
          </div>
          <div className="flex items-center justify-center">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* ── Mission ── */}
      <section className="bg-white border-y border-gray-100 py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-sm font-semibold text-teal-500 uppercase tracking-widest mb-3">Our Mission</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-6">What is Unscripted?</h2>
              <p className="text-gray-500 leading-relaxed mb-4">
                Unscripted is a platform built on one simple belief: the most meaningful conversations happen when they're spontaneous. We connect you randomly with real people—strangers who might become friends, mentors, or just a welcome voice on a quiet afternoon.
              </p>
              <p className="text-gray-500 leading-relaxed">
                In a world drowning in AI-generated content and chatbots, Unscripted is a deliberate step back to authentic human connection. Every conversation partner you meet is a real, verified human. No bots. No scripts. No filters. Just people.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Shield, bg: 'bg-teal-50',   color: 'text-teal-500',   title: 'AI-Free Zone',        desc: 'Every user is a real human. We ban bots and scripts outright.' },
                { icon: Globe,  bg: 'bg-blue-50',   color: 'text-blue-500',   title: 'Global Reach',        desc: 'Connect with people from 190+ countries instantly.' },
                { icon: Phone,  bg: 'bg-emerald-50',color: 'text-emerald-500',title: 'Voice & Text',        desc: 'Choose how you want to connect—voice calls or text chat.' },
                { icon: Zap,    bg: 'bg-amber-50',  color: 'text-amber-500',  title: 'Instant Matching',    desc: 'Find a conversation partner in seconds, any time of day.' },
              ].map(item => (
                <div key={item.title} className={`${item.bg} rounded-2xl p-4`}>
                  <item.icon className={`w-6 h-6 ${item.color} mb-2`} />
                  <p className="font-semibold text-gray-800 text-sm">{item.title}</p>
                  <p className="text-gray-500 text-xs mt-1 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Features Grid ── */}
      <section className="py-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <p className="text-sm font-semibold text-teal-500 uppercase tracking-widest mb-3">How It Works</p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900">Built for better conversations</h2>
          <p className="text-gray-500 mt-4 max-w-xl mx-auto">Every feature is designed to make every chat more meaningful, respectful, and rewarding.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <FeatureCard
            icon={Brain}
            iconBg="bg-indigo-50" iconColor="text-indigo-500"
            title="Skill-Based Matching"
            description="Choose up to 3 skills or interests—history, coding, languages, music, and more. We match you with someone who shares your passion or wants to learn from you, so every conversation starts with real common ground."
          />
          <FeatureCard
            icon={Star}
            iconBg="bg-amber-50" iconColor="text-amber-500"
            title="Accountability via Ratings"
            description="After each chat, both users rate each other across four dimensions: overall experience, knowledge, engagement, and listening. This keeps the community respectful, high-quality, and free from bad actors."
          />
          <FeatureCard
            icon={Trophy}
            iconBg="bg-yellow-50" iconColor="text-yellow-500"
            title="Gamification & Progress"
            description="Earn points for great conversations, build daily streaks, unlock badges, and climb the global leaderboard. Level up from Newcomer to Elite as you rack up connections and glowing ratings."
          />
          <FeatureCard
            icon={Flame}
            iconBg="bg-orange-50" iconColor="text-orange-500"
            title="Daily Streaks"
            description="Show up every day and keep your streak alive. Consistent conversationalists are rewarded with bonus points and exclusive streak badges that signal your commitment to the community."
          />
          <FeatureCard
            icon={TrendingUp}
            iconBg="bg-teal-50" iconColor="text-teal-500"
            title="Global Leaderboard"
            description="Compete with users worldwide. Your rank is calculated from your points, rating, and streak. The top players are celebrated—and everyone can see where they stand on the global stage."
          />
          <FeatureCard
            icon={Award}
            iconBg="bg-rose-50" iconColor="text-rose-500"
            title="Unlock Badges"
            description='Earn collectible badges for hitting milestones: "First Steps" for your first 5 connections, "Week Warrior" for a 7-day streak, "Community Star" for 25 top-rated chats, and many more.'
          />
        </div>
      </section>

      {/* ── About ── */}
      <section className="bg-white border-y border-gray-100 py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm font-semibold text-teal-500 uppercase tracking-widest mb-3">About</p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-8">The Story Behind Unscripted</h2>
          <div className="text-gray-500 leading-relaxed space-y-4 text-left">
            <p>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
            </p>
            <p>
              Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Sed perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.
            </p>
            <p>
              Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet consectetur adipisci velit.
            </p>
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="py-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="bg-gradient-to-r from-teal-500 to-emerald-500 rounded-3xl px-8 py-16 shadow-2xl">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">Ready to connect?</h2>
          <p className="text-teal-100 text-lg mb-10 max-w-md mx-auto">Join thousands of real people having real conversations right now. It takes 30 seconds to get started.</p>
          <div className="flex flex-wrap gap-4 justify-center">
            <button onClick={onRegister}
              className="bg-white text-teal-600 font-bold px-10 py-4 rounded-2xl hover:bg-teal-50 transition-colors duration-150 shadow-lg text-base">
              Create Free Account
            </button>
            <button onClick={onLogin}
              className="bg-teal-400/30 hover:bg-teal-400/50 text-white font-bold px-10 py-4 rounded-2xl transition-colors duration-150 border border-white/30 text-base">
              Sign In
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-gray-900 text-gray-400 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-lg flex items-center justify-center">
              <MessageCircle className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-white">Unscripted</span>
            <span className="text-gray-600 text-sm ml-2">© {new Date().getFullYear()} All rights reserved.</span>
          </div>
          <div className="flex gap-6 text-sm">
            <button onClick={onRegister} className="hover:text-teal-400 transition-colors">Terms of Service</button>
            <button onClick={onRegister} className="hover:text-teal-400 transition-colors">Privacy Policy</button>
            <button onClick={onLogin}    className="hover:text-teal-400 transition-colors">Sign In</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
