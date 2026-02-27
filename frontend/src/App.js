import React, { useState, useEffect, useRef } from 'react';
import { User, Star, LogOut, MessageCircle, X, Send, Mic, MicOff, Phone, PhoneOff, MapPin, Award, Brain, Heart, Ear, Settings, Clock, Globe, CheckCircle, XCircle, Zap, Trophy, Medal, TrendingUp, Flame, ImageIcon, Flag, ShieldAlert } from 'lucide-react';
import io from 'socket.io-client';
import TermsAndConditions from './TermsAndConditions';
import PrivacyPolicy from './PrivacyPolicy';
import ExpertSkills from './ExpertSkills';
import AccountView from './AccountView';
import WorldMap from './WorldMap';
import { countryToFlag } from './countryFlag';
import LandingPage from './LandingPage';
import AdminDashboard from './AdminDashboard';

const API_BASE_URL = 'https://nu-unsquashable-joette.ngrok-free.dev/api';
const SOCKET_URL = 'https://nu-unsquashable-joette.ngrok-free.dev';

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

function RandomConnectApp() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [connectedUser, setConnectedUser] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showUserLeftModal, setShowUserLeftModal] = useState(false);
  const [ratings, setRatings] = useState({ overall: 0, knowledge: 0, experience: 0, listening: 0 });
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ 
    username: '', 
    email: '', 
    password: '', 
    firstName: '', 
    country: '',
    acceptedTerms: false,
    acceptedPrivacy: false,
    skill1: '',
    skill2: '',
    skill3: ''
  });
  const [showRegister, setShowRegister] = useState(false);
  const [showAuthForm, setShowAuthForm] = useState(false);
  
  // Registration flow and view states
  const [registrationStep, setRegistrationStep] = useState('form'); // 'form', 'terms', 'privacy', 'skills'
  const [currentView, setCurrentView] = useState('main'); // 'main', 'account'
  const [chatMessages, setChatMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [chatMode, setChatMode] = useState(null);
  const [isVoiceMuted, setIsVoiceMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isInCall, setIsInCall] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [fadeIn, setFadeIn] = useState(false);
  const [searchAttempts, setSearchAttempts] = useState(0);
  const [roomId, setRoomId] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');

  // Focus matchmaking state
  const [focusInput, setFocusInput] = useState('');
  const [focusOnlyMode, setFocusOnlyMode] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);
  const [locationStatus, setLocationStatus] = useState('idle'); // 'idle' | 'granted' | 'denied'
  const [pendingFocusMatch, setPendingFocusMatch] = useState(null); // { roomId, callType, matchedUser, focusTopic }
  const [pendingMatchTimer, setPendingMatchTimer] = useState(300);

  // Dashboard data
  const [globalStats, setGlobalStats] = useState({ users_online: 0, active_text_chats: 0, active_voice_chats: 0, total_connections: 0 });
  const [connectionHistory, setConnectionHistory] = useState([]);

  // Gamification
  const [gamification, setGamification] = useState({ points: 0, current_streak: 0, total_connections: 0, badges: [], rank: null });
  const [leaderboard, setLeaderboard] = useState([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [celebrationBadges, setCelebrationBadges] = useState([]);
  const [celebrationPoints, setCelebrationPoints] = useState(0);

  // Submitted reports (reporter feedback loop)
  const [submittedReports, setSubmittedReports] = useState([]);
  const [unreadReports, setUnreadReports] = useState(0);
  const [showReportsModal, setShowReportsModal] = useState(false);

  // Penalty state for reported users
  const [userPenalty, setUserPenalty] = useState({ strikes: 0, voicePenalty: false, textPenalty: false });

  // Flag/report modal
  const [showFlagModal, setShowFlagModal] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [flagDetails, setFlagDetails] = useState('');
  const [flagDescription, setFlagDescription] = useState('');
  const [flagSubmitting, setFlagSubmitting] = useState(false);
  const [flagSubmitted, setFlagSubmitted] = useState(false);
  // Persistent-report state: keeps modal open if partner disconnects mid-report
  const [isReporting, setIsReporting] = useState(false);
  const [pendingDisconnect, setPendingDisconnect] = useState(false);

  // Emoji reactions: { [messageId]: { emoji: count } }
  const [messageReactions, setMessageReactions] = useState({});
  const [hoveredMessage, setHoveredMessage] = useState(null);

  // Refs for Socket.IO and WebRTC
  const socketRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const messagesEndRef = useRef(null);
  const pendingMatchTimerRef = useRef(null);
  const fileInputRef = useRef(null);

  // FIX: Add a Ref to track chat mode (prevents stale closure in socket listeners)
  const chatModeRef = useRef(null);
  // FIX: Add a Ref to track roomId (prevents stale closure in socket listeners)
  const roomIdRef = useRef(null);
  // FIX: Ref to track isSearching (prevents stale closure in retry loop)
  const isSearchingRef = useRef(false);
  // Ref to track isReporting inside socket closures (prevents stale closure)
  const isReportingRef = useRef(false);

  // WebRTC Configuration
  const iceServers = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  useEffect(() => {
    setFadeIn(true);
    if (token) {
      fetchUserProfile();
    }
    // eslint-disable-next-line
  }, []);

  // Request geolocation after login and send to backend
  useEffect(() => {
    if (!isLoggedIn || !token) return;
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationStatus('granted');
        fetch(`${API_BASE_URL}/user/location`, {
          method: 'PUT',
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
          body: JSON.stringify({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
        }).catch(() => {});
      },
      () => setLocationStatus('denied'),
      { timeout: 8000 }
    );
    // eslint-disable-next-line
  }, [isLoggedIn]);

  // Poll global stats every 30s when logged in
  useEffect(() => {
    if (!isLoggedIn) return;
    fetchGlobalStats();
    const interval = setInterval(fetchGlobalStats, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line
  }, [isLoggedIn]);

  // Fetch connection history on login
  useEffect(() => {
    if (isLoggedIn && token) {
      fetchConnectionHistory();
      fetchGamification();
      fetchReports();
      fetchStrikes();
    }
    // eslint-disable-next-line
  }, [isLoggedIn]);

  // Countdown timer for pending focus match acceptance
  useEffect(() => {
    if (pendingFocusMatch) {
      setPendingMatchTimer(300);
      pendingMatchTimerRef.current = setInterval(() => {
        setPendingMatchTimer(prev => {
          if (prev <= 1) {
            clearInterval(pendingMatchTimerRef.current);
            setPendingFocusMatch(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(pendingMatchTimerRef.current);
    }
    return () => clearInterval(pendingMatchTimerRef.current);
  }, [pendingFocusMatch]);

  useEffect(() => {
    let interval;
    if (isInCall && chatMode === 'voice') {
      interval = setInterval(() => setCallDuration(prev => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isInCall, chatMode]);

  // Keep isSearchingRef in sync so retry timeouts see the latest value
  useEffect(() => {
    isSearchingRef.current = isSearching;
  }, [isSearching]);

  // Keep isReportingRef in sync so socket closures see the latest value
  useEffect(() => {
    isReportingRef.current = isReporting;
  }, [isReporting]);

  // Initialize Socket.IO when user logs in
  useEffect(() => {
    if (isLoggedIn && token && !socketRef.current) {
      initializeSocket();
    }
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
    // eslint-disable-next-line
  }, [isLoggedIn, token]);

  // Cleanup on page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      handleBeforeUnload();
    };
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const initializeSocket = () => {
    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket', 'polling']
    });

    socketRef.current.on('connect', () => {
      console.log('Socket connected:', socketRef.current.id);
      setConnectionStatus('connected');
      // Authenticate the socket
      socketRef.current.emit('authenticate', token);
    });

    socketRef.current.on('disconnect', () => {
      console.log('Socket disconnected');
      setConnectionStatus('disconnected');
    });

    socketRef.current.on('auth_error', (error) => {
      console.error('Socket auth error:', error);
      setError('Connection authentication failed');
    });

    socketRef.current.on('room_joined', ({ roomId: joinedRoomId }) => {
      console.log('Joined room:', joinedRoomId);
      setRoomId(joinedRoomId);
    });

    socketRef.current.on('receive_message', ({ text, sender, time, messageId, imageUrl }) => {
      setChatMessages(prev => [...prev, {
        id: messageId,
        sender,
        text,
        imageUrl: imageUrl || null,
        time: new Date(time)
      }]);
    });

    socketRef.current.on('match_found', async ({ matchedUser, roomId: matchRoomId, callType: matchCallType }) => {
      console.log('Match found! Matched with:', matchedUser.username);
      setConnectedUser(matchedUser);
      setRoomId(matchRoomId);
      roomIdRef.current = matchRoomId; // FIX: Sync ref
      setIsSearching(false);
      setFocusOnlyMode(false);
      setPendingFocusMatch(null);
      setSearchAttempts(0);

      // Use chatModeRef, fall back to callType from event (for focus match acceptance)
      const currentMode = chatModeRef.current || matchCallType || 'text';
      if (!chatModeRef.current) {
        setChatMode(currentMode);
        chatModeRef.current = currentMode;
      }

      // Join the Socket.IO room with the correct mode
      socketRef.current.emit('join_room', { roomId: matchRoomId, mode: currentMode });

      if (currentMode === 'voice') {
        setIsInCall(true);
        setCallDuration(0);
        // FIX: Pass roomId directly to avoid state timing issue
        await initializeVoiceCall(matchRoomId);
      } else {
        setChatMessages([{ sender: 'system', text: `Connected with ${matchedUser.username}` }]);
      }
    });

    socketRef.current.on('focus_match_available', ({ roomId: matchRoomId, callType: matchCallType, matchedUser, focusTopic, expiresIn }) => {
      console.log('Focus match available:', matchedUser.username, 'focus:', focusTopic);
      setPendingFocusMatch({ roomId: matchRoomId, callType: matchCallType, matchedUser, focusTopic });
      setPendingMatchTimer(expiresIn || 300);
      setIsSearching(false);
      setFocusOnlyMode(false);
    });

    socketRef.current.on('focus_match_declined', ({ message }) => {
      setIsSearching(false);
      setFocusOnlyMode(false);
      setPendingFocusMatch(null);
      setError(message || 'Focus match declined');
    });

    socketRef.current.on('focus_match_expired', ({ message }) => {
      setPendingFocusMatch(null);
      setError(message || 'Focus match timed out');
    });

    socketRef.current.on('back_in_queue', ({ focus }) => {
      setFocusOnlyMode(true);
      setIsSearching(true);
      console.log('Back in focus queue for:', focus);
    });

    socketRef.current.on('join_room_blocked', ({ reason, strikes }) => {
      setUserPenalty({ strikes, voicePenalty: strikes >= 5, textPenalty: strikes >= 10 });
      setError(`Account restricted from ${reason === 'voice_penalty' ? 'voice' : 'all'} chat (${strikes} violations in last 30 days).`);
      setIsSearching(false);
      setChatMode(null);
      chatModeRef.current = null;
    });

    socketRef.current.on('badge_unlocked', ({ badges, pointsAwarded, streak }) => {
      setCelebrationBadges(badges);
      setCelebrationPoints(pointsAwarded || 0);
      fetchGamification();
    });

    socketRef.current.on('points_awarded', ({ pointsAwarded }) => {
      setCelebrationPoints(pointsAwarded || 0);
      fetchGamification();
    });

    socketRef.current.on('message_reaction', ({ messageId, emoji }) => {
      setMessageReactions(prev => {
        const existing = prev[messageId] || {};
        return { ...prev, [messageId]: { ...existing, [emoji]: (existing[emoji] || 0) + 1 } };
      });
    });

    socketRef.current.on('receive_image', ({ imageData, imageType, sender, time }) => {
      const msgId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setChatMessages(prev => [...prev, {
        id: msgId,
        type: 'image',
        sender,
        imageData,
        imageType,
        time: new Date(time)
      }]);
    });

    socketRef.current.on('user_left', () => {
      console.log('Other user left the chat');
      // Stop call immediately
      setIsInCall(false);
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
        localStreamRef.current = null;
      }
      // If the user is mid-report, defer the disconnect notification until they finish
      if (isReportingRef.current) {
        setPendingDisconnect(true);
        return;
      }
      // Clean up our backend session
      if (socketRef.current && roomIdRef.current) {
        socketRef.current.emit('leave_room', roomIdRef.current);
      }
      // Show notification modal instead of auto-redirecting
      setShowUserLeftModal(true);
    });

    // WebRTC signaling handlers
    socketRef.current.on('voice_offer', async ({ offer }) => {
      console.log('📥 Socket received voice_offer event');
      await handleVoiceOffer(offer);
    });

    socketRef.current.on('voice_answer', async ({ answer }) => {
      console.log('📥 Socket received voice_answer event');
      if (peerConnectionRef.current) {
        console.log('📥 Setting remote description from answer...');
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        console.log('✅ Remote description set successfully!');
      } else {
        console.error('❌ No peer connection available to set answer!');
      }
    });

    socketRef.current.on('ice_candidate', async ({ candidate }) => {
      console.log('🧊 Socket received ICE candidate:', candidate);
      if (peerConnectionRef.current && candidate) {
        console.log('🧊 Adding ICE candidate to peer connection...');
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        console.log('✅ ICE candidate added successfully!');
      } else {
        console.error('❌ Cannot add ICE candidate - no peer connection or candidate!');
      }
    });
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const fetchUserProfile = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/user/profile`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'ngrok-skip-browser-warning': 'true'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setCurrentUser(data);
        setIsLoggedIn(true);
      } else {
        localStorage.removeItem('token');
        setToken(null);
      }
    } catch (err) {
      console.error('Failed to fetch profile:', err);
    }
  };

  const fetchGlobalStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/stats/global`, {
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      if (response.ok) {
        const data = await response.json();
        setGlobalStats(data);
      }
    } catch (err) {
      console.error('Failed to fetch global stats:', err);
    }
  };

  const fetchConnectionHistory = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/user/connections/history`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'ngrok-skip-browser-warning': 'true'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setConnectionHistory(data.history || []);
      }
    } catch (err) {
      console.error('Failed to fetch connection history:', err);
    }
  };

  const fetchGamification = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/user/gamification`, {
        headers: { 'Authorization': `Bearer ${token}`, 'ngrok-skip-browser-warning': 'true' }
      });
      if (res.ok) {
        const data = await res.json();
        setGamification(data);
      }
    } catch (err) {
      console.error('Failed to fetch gamification:', err);
    }
  };

  const fetchReports = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/user/reports-submitted`, {
        headers: { 'Authorization': `Bearer ${token}`, 'ngrok-skip-browser-warning': 'true' }
      });
      if (res.ok) {
        const d = await res.json();
        setSubmittedReports(d.reports);
        setUnreadReports(d.unread);
      }
    } catch (err) {
      console.error('Failed to fetch submitted reports:', err);
    }
  };

  const fetchStrikes = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/user/strikes`, {
        headers: { 'Authorization': `Bearer ${token}`, 'ngrok-skip-browser-warning': 'true' }
      });
      if (res.ok) {
        const d = await res.json();
        setUserPenalty(d);
      }
    } catch (err) {
      console.error('Failed to fetch strikes:', err);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/stats/leaderboard`, {
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      if (res.ok) {
        const data = await res.json();
        setLeaderboard(data.leaderboard || []);
      }
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err);
    }
  };

  // Registration flow handlers
  const handleBasicInfoSubmit = (e) => {
    e.preventDefault();
    setError('');
    setRegistrationStep('terms');
  };

  const handleTermsAccept = () => {
    setRegisterForm({ ...registerForm, acceptedTerms: true });
    setRegistrationStep('privacy');
  };

  const handleTermsDecline = () => {
    setError('You must accept the Terms & Conditions to continue');
    setRegistrationStep('form');
    setShowRegister(false);
  };

  const handlePrivacyAccept = () => {
    setRegisterForm({ ...registerForm, acceptedPrivacy: true });
    setRegistrationStep('skills');
  };

  const handlePrivacyDecline = () => {
    setError('You must accept the Privacy Policy to continue');
    setRegistrationStep('form');
    setShowRegister(false);
  };

  const handleSkillsComplete = (skills) => {
    const updatedForm = {
      ...registerForm,
      skill1: skills.skill1 || '',
      skill2: skills.skill2 || '',
      skill3: skills.skill3 || ''
    };
    setRegisterForm(updatedForm);
    completeRegistration(updatedForm);
  };

  const handleSkillsSkip = () => {
    completeRegistration(registerForm);
  };

  const completeRegistration = async (formData) => {
    setError('');
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setCurrentUser(data.user);
        setIsLoggedIn(true);
        setShowRegister(false);
        setRegistrationStep('form');
      } else {
        setError(data.error || 'Registration failed');
        setRegistrationStep('form');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      setRegistrationStep('form');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(loginForm)
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setCurrentUser(data.user);
        setIsLoggedIn(true);
      } else {
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'ngrok-skip-browser-warning': 'true'
        }
      });
    } catch (err) {
      console.error('Logout error:', err);
    }
    
    // Clean up Socket.IO first
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    // Clean up WebRTC
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    
    // Clear all state
    localStorage.removeItem('token');
    setToken(null);
    setIsLoggedIn(false);
    setShowAuthForm(false);
    setCurrentUser(null);
    setConnectedUser(null);
    setChatMessages([]);
    setChatMode(null);
    chatModeRef.current = null;
    setIsInCall(false);
    setCallDuration(0);
    setRoomId(null);
    roomIdRef.current = null;
    setConnectionStatus('disconnected');
    setShowUserLeftModal(false);
    setCurrentView('main'); // Reset view
  };

  const handleAccountDeleted = () => {
    handleLogout();
    setError('Account deleted successfully');
  };

  const selectChatMode = async (mode) => {
    setChatMode(mode);
    chatModeRef.current = mode; // FIX: Sync ref with state

    setIsSearching(true);
    setFocusOnlyMode(false);
    setSearchAttempts(0);
    searchForUser(mode, focusInput.trim(), false, localOnly);
  };

  const searchForUser = async (mode, focus = '', focusOnly = false, isLocalOnly = false) => {
    if (!token) {
      setIsSearching(false);
      setChatMode(null);
      chatModeRef.current = null;
      setError('Session expired. Please log in again.');
      return;
    }
    try {
      const params = new URLSearchParams({ type: mode });
      if (focus) params.set('focus', focus);
      if (focusOnly) params.set('focusOnly', 'true');
      if (isLocalOnly) params.set('localOnly', 'true');

      const response = await fetch(`${API_BASE_URL}/match/random?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'ngrok-skip-browser-warning': 'true'
        }
      });

      const data = await response.json();

      // Auth / penalty failure — stop retrying, surface the error
      if (response.status === 401) {
        setIsSearching(false);
        setChatMode(null);
        chatModeRef.current = null;
        setError('Session expired. Please log in again.');
        return;
      }
      if (response.status === 403) {
        setIsSearching(false);
        setChatMode(null);
        chatModeRef.current = null;
        if (data.penaltyType) {
          setError(data.error);
          setUserPenalty({ strikes: data.strikes, voicePenalty: data.penaltyType === 'voice' || data.penaltyType === 'all', textPenalty: data.penaltyType === 'all' });
        } else {
          setError('Session expired. Please log in again.');
        }
        return;
      }

      if (response.ok) {
        // 200 — immediate match
        setConnectedUser(data);
        setRoomId(data.roomId);
        roomIdRef.current = data.roomId; // FIX: Sync ref
        setIsSearching(false);
        setFocusOnlyMode(false);
        setSearchAttempts(0);

        if (socketRef.current) {
          socketRef.current.emit('join_room', { roomId: data.roomId, mode });
        }

        if (mode === 'voice') {
          setIsInCall(true);
          setCallDuration(0);
          await initializeVoiceCall(data.roomId);
        } else {
          setChatMessages([{ sender: 'system', text: `Connected with ${data.username}` }]);
        }
      } else if (response.status === 202) {
        if (data.status === 'pending_acceptance') {
          // Both users will receive focus_match_available socket event
          setIsSearching(false);
        } else if (data.status === 'waiting_focus') {
          // In focus queue — waiting for socket event to find a match
          setFocusOnlyMode(true);
          setIsSearching(true);
        }
      } else {
        // 404 — general queue, retry every 5s
        setSearchAttempts(prev => prev + 1);
        setTimeout(() => {
          if (isSearchingRef.current) {
            searchForUser(mode, focus, false, isLocalOnly);
          }
        }, 5000);
      }
    } catch (err) {
      setSearchAttempts(prev => prev + 1);
      setTimeout(() => {
        if (isSearchingRef.current) {
          searchForUser(mode, focus, focusOnly, isLocalOnly);
        }
      }, 5000);
    }
  };

  const handleCloseFlag = () => {
    isReportingRef.current = false;
    setShowFlagModal(false);
    setIsReporting(false);
    setFlagReason('');
    setFlagDetails('');
    setFlagDescription('');
    setFlagSubmitted(false);
    if (pendingDisconnect) {
      setPendingDisconnect(false);
      if (socketRef.current && roomIdRef.current) {
        socketRef.current.emit('leave_room', roomIdRef.current);
      }
      setShowUserLeftModal(true);
    }
  };

  const handleCloseReportsModal = async () => {
    setShowReportsModal(false);
    if (unreadReports > 0) {
      setUnreadReports(0);
      setSubmittedReports(prev => prev.map(r => ({ ...r, viewed_by_reporter: 1 })));
      await fetch(`${API_BASE_URL}/user/reports/mark-viewed`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'ngrok-skip-browser-warning': 'true' }
      });
    }
  };

  const handleSubmitFlag = async (e) => {
    e.preventDefault();
    if (!flagReason || !connectedUser || !roomId || !token) return;
    setFlagSubmitting(true);
    try {
      const r = await fetch(`${API_BASE_URL}/report`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify({ reportedUserId: connectedUser.id, roomId, reason: flagReason, details: flagDetails, description: flagDescription })
      });
      if (r.ok) {
        setFlagSubmitted(true);
        setTimeout(() => { handleCloseFlag(); }, 2000);
      }
    } finally {
      setFlagSubmitting(false);
    }
  };

  const cancelSearch = () => {
    setIsSearching(false);
    setFocusOnlyMode(false);
    setChatMode(null);
    chatModeRef.current = null; // FIX: Sync ref
    setSearchAttempts(0);

    // Notify backend to remove from queue
    if (socketRef.current) {
      socketRef.current.emit('cancel_search');
    }
  };

  // Voice Call Functions
  const initializeVoiceCall = async (callRoomId) => {
    try {
      // FIX: Use passed roomId or fall back to state
      const activeRoomId = callRoomId || roomId;
      console.log('🎤 initializeVoiceCall called with roomId:', activeRoomId);
      
      // Get user's microphone
      console.log('🎤 Requesting microphone access...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      console.log('🎤 Microphone access granted, stream:', stream);

      // Create peer connection
      console.log('🎤 Creating peer connection...');
      peerConnectionRef.current = new RTCPeerConnection(iceServers);
      console.log('🎤 Peer connection created:', peerConnectionRef.current);

      // Add local stream to peer connection
      stream.getTracks().forEach(track => {
        console.log('🎤 Adding track to peer connection:', track);
        peerConnectionRef.current.addTrack(track, stream);
      });

      // Handle incoming stream
      peerConnectionRef.current.ontrack = (event) => {
        console.log('✅ Received remote stream in initializeVoiceCall!', event.streams[0]);
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = event.streams[0];
          // FIX: Explicitly play audio (browser autoplay policy workaround)
          remoteAudioRef.current.play().then(() => {
            console.log('✅ Audio playing successfully!');
          }).catch(err => {
            console.error('❌ Audio play error:', err);
          });
        }
      };

      // Handle ICE candidates
      peerConnectionRef.current.onicecandidate = (event) => {
        if (event.candidate) {
          console.log('🧊 ICE candidate generated:', event.candidate);
          if (socketRef.current && activeRoomId) {
            console.log('🧊 Sending ICE candidate to room:', activeRoomId);
            socketRef.current.emit('ice_candidate', {
              roomId: activeRoomId,
              candidate: event.candidate
            });
          } else {
            console.error('❌ Cannot send ICE candidate - socket or roomId missing!');
          }
        }
      };

      // Monitor connection state
      peerConnectionRef.current.onconnectionstatechange = () => {
        console.log('🔗 Connection state:', peerConnectionRef.current.connectionState);
      };

      peerConnectionRef.current.oniceconnectionstatechange = () => {
        console.log('🧊 ICE connection state:', peerConnectionRef.current.iceConnectionState);
      };

      // Create and send offer
      console.log('🎤 Creating offer...');
      const offer = await peerConnectionRef.current.createOffer();
      await peerConnectionRef.current.setLocalDescription(offer);
      console.log('🎤 Local description set, offer created:', offer);

      if (socketRef.current && activeRoomId) {
        console.log('🎤 Sending voice offer to room:', activeRoomId);
        socketRef.current.emit('voice_offer', { roomId: activeRoomId, offer });
      } else {
        console.error('❌ Cannot send voice offer - socket or roomId missing!');
      }
    } catch (err) {
      console.error('Error initializing voice call:', err);
      setError('Microphone access denied or not available');
    }
  };

  const handleVoiceOffer = async (offer) => {
    try {
      console.log('📥 Received voice offer!', offer);
      
      // Get user's microphone
      if (!localStreamRef.current) {
        console.log('🎤 Getting microphone for answer...');
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        localStreamRef.current = stream;
        console.log('🎤 Microphone access granted for answer');
      }

      // Create peer connection
      console.log('🎤 Creating peer connection for answer...');
      peerConnectionRef.current = new RTCPeerConnection(iceServers);

      // Add local stream
      localStreamRef.current.getTracks().forEach(track => {
        console.log('🎤 Adding track to peer connection (answer):', track);
        peerConnectionRef.current.addTrack(track, localStreamRef.current);
      });

      // Handle incoming stream
      peerConnectionRef.current.ontrack = (event) => {
        console.log('✅ Received remote stream in handleVoiceOffer!', event.streams[0]);
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = event.streams[0];
          // FIX: Explicitly play audio (browser autoplay policy workaround)
          remoteAudioRef.current.play().then(() => {
            console.log('✅ Audio playing successfully!');
          }).catch(err => {
            console.error('❌ Audio play error:', err);
          });
        }
      };

      // Handle ICE candidates
      peerConnectionRef.current.onicecandidate = (event) => {
        if (event.candidate) {
          console.log('🧊 ICE candidate generated (answer):', event.candidate);
          const currentRoomId = roomIdRef.current; // FIX: Use ref instead of state
          if (socketRef.current && currentRoomId) {
            console.log('🧊 Sending ICE candidate (answer) to room:', currentRoomId);
            socketRef.current.emit('ice_candidate', {
              roomId: currentRoomId,
              candidate: event.candidate
            });
          } else {
            console.error('❌ Cannot send ICE candidate - socket or roomId missing!');
          }
        }
      };

      // Monitor connection state
      peerConnectionRef.current.onconnectionstatechange = () => {
        console.log('🔗 Connection state (answer):', peerConnectionRef.current.connectionState);
      };

      peerConnectionRef.current.oniceconnectionstatechange = () => {
        console.log('🧊 ICE connection state (answer):', peerConnectionRef.current.iceConnectionState);
      };

      // Set remote description and create answer
      console.log('📥 Setting remote description...');
      await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(offer));
      console.log('📥 Creating answer...');
      const answer = await peerConnectionRef.current.createAnswer();
      await peerConnectionRef.current.setLocalDescription(answer);
      console.log('📥 Answer created and local description set:', answer);

      const currentRoomId = roomIdRef.current; // FIX: Use ref instead of state
      if (socketRef.current && currentRoomId) {
        console.log('📥 Sending voice answer to room:', currentRoomId);
        socketRef.current.emit('voice_answer', { roomId: currentRoomId, answer });
      } else {
        console.error('❌ Cannot send voice answer - socket or roomId missing! RoomId:', currentRoomId);
      }
    } catch (err) {
      console.error('Error handling voice offer:', err);
      setError('Failed to establish voice connection');
    }
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsVoiceMuted(!audioTrack.enabled);
      }
    }
  };

  const disconnectUser = () => {
    if (connectedUser) {
      setShowRatingModal(true);
      setIsInCall(false);

      // Leave the room
      if (socketRef.current && roomId) {
        socketRef.current.emit('leave_room', roomId);
      }

      // Clean up WebRTC
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
        localStreamRef.current = null;
      }
    }
  };

  const submitRating = async () => {
    if (ratings.overall > 0 && connectedUser) {
      try {
        await fetch(`${API_BASE_URL}/rating/submit`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true'
          },
          body: JSON.stringify({
            ratedUserId: connectedUser.id,
            roomId: roomIdRef.current,
            ratingOverall: ratings.overall,
            ratingKnowledge: ratings.knowledge,
            ratingExperience: ratings.experience,
            ratingListening: ratings.listening
          })
        });
      } catch (err) {
        console.error('Failed to submit rating:', err);
      }
      setShowRatingModal(false);
      setConnectedUser(null);
      setChatMessages([]);
      setMessageReactions({});
      setRatings({ overall: 0, knowledge: 0, experience: 0, listening: 0 });
      setChatMode(null);
      chatModeRef.current = null; // FIX: Clear ref
      setCallDuration(0);
      setIsInCall(false);
      setIsVoiceMuted(false);
      setRoomId(null);
      roomIdRef.current = null; // FIX: Clear roomId ref
      fetchConnectionHistory(); // Refresh history after connection ends
    }
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (messageInput.trim() && connectedUser && socketRef.current && roomId) {
      const msgId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const newMessage = {
        id: msgId,
        sender: 'you',
        text: messageInput,
        time: new Date()
      };
      setChatMessages(prev => [...prev, newMessage]);

      socketRef.current.emit('send_message', {
        roomId,
        message: messageInput,
        sender: currentUser.username,
        messageId: msgId
      });

      setMessageInput('');
    }
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > 5 * 1024 * 1024) { setError('Image must be under 5MB'); return; }
    if (!connectedUser || !socketRef.current || !roomId || !token) return;
    e.target.value = '';

    const formData = new FormData();
    formData.append('image', file);
    try {
      const r = await fetch(`${API_BASE_URL}/messages/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'ngrok-skip-browser-warning': 'true' },
        body: formData
      });
      if (!r.ok) { setError('Image upload failed'); return; }
      const { url } = await r.json();
      const msgId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setChatMessages(prev => [...prev, {
        id: msgId, sender: 'you', imageUrl: url, time: new Date()
      }]);
      socketRef.current.emit('send_message', {
        roomId, message: '', sender: currentUser.username, messageId: msgId, imageUrl: url
      });
    } catch (err) {
      console.error('Image upload error:', err);
      setError('Image upload failed');
    }
  };

  const RatingStars = ({ value, onChange }) => (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className="transform hover:scale-110 transition-transform duration-200"
        >
          <Star
            className={`w-7 h-7 transition-all duration-200 ${
              star <= value ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
            }`}
          />
        </button>
      ))}
    </div>
  );

  if (!isLoggedIn) {
    // Registration multi-step flow
    if (showRegister) {
      if (registrationStep === 'terms') {
        return <TermsAndConditions onAccept={handleTermsAccept} onDecline={handleTermsDecline} />;
      }
      if (registrationStep === 'privacy') {
        return <PrivacyPolicy onAccept={handlePrivacyAccept} onDecline={handlePrivacyDecline} />;
      }
      if (registrationStep === 'skills') {
        return <ExpertSkills onComplete={handleSkillsComplete} onSkip={handleSkillsSkip} />;
      }
    }

    // Show landing page unless user clicked Login / Get Started
    if (!showAuthForm && !showRegister) {
      return (
        <LandingPage
          onLogin={() => setShowAuthForm(true)}
          onRegister={() => { setShowRegister(true); setShowAuthForm(true); }}
        />
      );
    }

    return (
      <div className={`min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center p-4 transition-opacity duration-700 ${fadeIn ? 'opacity-100' : 'opacity-0'}`}>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Playfair+Display:wght@700&display=swap');
          * { font-family: 'Inter', sans-serif; }
          h1, h2, h3 { font-family: 'Playfair Display', serif; }
        `}</style>
        
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl p-10 w-full max-w-md border border-teal-100">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-full mb-6 shadow-lg">
              <MessageCircle className="w-12 h-12 text-white" strokeWidth={2} />
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent mb-3">
              Unscripted
            </h1>
            <p className="text-gray-600 text-lg">Authentic conversations, unfiltered connections</p>
            <button
              type="button"
              onClick={() => { setShowAuthForm(false); setShowRegister(false); setError(''); }}
              className="mt-3 text-xs text-teal-500 hover:text-teal-700 transition-colors"
            >
              ← Back to home
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-400 text-red-700 px-5 py-4 rounded-lg mb-6">
              <p className="font-medium">{error}</p>
            </div>
          )}

          {!showRegister ? (
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="group">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Username or Email</label>
                <input
                  type="text"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300"
                  placeholder="Enter your username or email"
                  required
                />
              </div>

              <div className="group">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                <input
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300"
                  placeholder="Enter your password"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-teal-500 to-emerald-500 text-white py-4 rounded-2xl font-semibold hover:from-teal-600 hover:to-emerald-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleBasicInfoSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="group">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">First Name</label>
                  <input
                    type="text"
                    value={registerForm.firstName}
                    onChange={(e) => setRegisterForm({ ...registerForm, firstName: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300"
                    placeholder="First name"
                    required
                  />
                </div>
                <div className="group">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Country</label>
                  <select
                    value={registerForm.country}
                    onChange={(e) => setRegisterForm({ ...registerForm, country: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300 bg-white"
                    required
                  >
                    <option value="">Select your country</option>
                    {VALID_COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="group">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Username</label>
                <input
                  type="text"
                  value={registerForm.username}
                  onChange={(e) => setRegisterForm({ ...registerForm, username: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300"
                  placeholder="Choose a username"
                  required
                  minLength={3}
                  maxLength={20}
                />
              </div>

              <div className="group">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300"
                  placeholder="your@email.com"
                  required
                />
              </div>

              <div className="group">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                <input
                  type="password"
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300"
                  placeholder="Min 6 characters"
                  required
                  minLength={6}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-teal-500 to-emerald-500 text-white py-4 rounded-2xl font-semibold hover:from-teal-600 hover:to-emerald-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50"
              >
                {loading ? 'Creating account...' : 'Continue'}
              </button>
            </form>
          )}

          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => { 
                setShowRegister(!showRegister); 
                setError(''); 
                setRegistrationStep('form');
              }}
              className="text-teal-600 font-medium hover:text-teal-700 transition-colors duration-200"
            >
              {showRegister ? 'Already have an account? Sign in' : 'New here? Create an account'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Account View
  if (currentView === 'account') {
    return (
      <AccountView
        currentUser={currentUser}
        token={token}
        onLogout={() => setCurrentView('main')}
        onAccountDeleted={handleAccountDeleted}
      />
    );
  }

  // Admin Dashboard
  if (currentView === 'admin') {
    return <AdminDashboard token={token} onBack={() => setCurrentView('main')} />;
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 transition-opacity duration-700 ${fadeIn ? 'opacity-100' : 'opacity-0'}`}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Playfair+Display:wght@700&display=swap');
        @keyframes float {
          0%, 100% { transform: translateY(0px) translateX(0px); }
          25% { transform: translateY(-20px) translateX(10px); }
          50% { transform: translateY(-10px) translateX(-10px); }
          75% { transform: translateY(-25px) translateX(5px); }
        }
        .cloud {
          animation: float 6s ease-in-out infinite;
        }
        .cloud:nth-child(2) { animation-delay: 1s; }
        .cloud:nth-child(3) { animation-delay: 2s; }
        .cloud:nth-child(4) { animation-delay: 0.5s; }
        .cloud:nth-child(5) { animation-delay: 1.5s; }
        @keyframes confettiFall {
          0%   { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
      `}</style>

      {/* Hidden audio element for remote stream */}
      <audio ref={remoteAudioRef} autoPlay />

      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-full flex items-center justify-center shadow-md">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">{currentUser?.first_name || currentUser?.firstName || currentUser?.username}</p>
                <div className="flex items-center space-x-3 text-sm text-gray-600">
                  {currentUser?.country && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {currentUser.country}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {currentUser?.rating?.toFixed(1) || '0.0'} ({currentUser?.total_ratings || currentUser?.totalRatings || 0})
                  </span>
                  {connectionStatus === 'connected' && (
                    <span className="flex items-center gap-1 text-green-600">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      Connected
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {currentUser?.isAdmin && (
                <button
                  type="button"
                  onClick={() => setCurrentView('admin')}
                  className="p-2.5 hover:bg-red-50 rounded-xl transition-all duration-200 text-red-500 hover:text-red-700"
                  title="Admin Dashboard"
                >
                  <ShieldAlert className="w-5 h-5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setCurrentView('account')}
                className="p-2.5 hover:bg-gray-100 rounded-xl transition-all duration-200 text-gray-600 hover:text-gray-900"
                title="Account Settings"
              >
                <Settings className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2.5 hover:bg-gray-100 rounded-xl transition-all duration-200 text-gray-600 hover:text-gray-900"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Global stats banner */}
      <div className="bg-gradient-to-r from-teal-500 to-emerald-500 text-white py-2 text-center text-sm font-medium">
        <span className="mx-3">{globalStats.users_online} Online</span>
        <span className="opacity-60">|</span>
        <span className="mx-3">{globalStats.active_text_chats} Text Chats</span>
        <span className="opacity-60">|</span>
        <span className="mx-3">{globalStats.active_voice_chats} Voice Calls</span>
        <span className="opacity-60">|</span>
        <span className="mx-3">{(globalStats.total_connections || 0).toLocaleString()} Total Connections</span>
        {unreadReports > 0 && (
          <>
            <span className="opacity-60">|</span>
            <button onClick={() => setShowReportsModal(true)}
              className="mx-3 relative inline-flex items-center gap-1 bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded-full transition text-sm font-semibold">
              <Flag className="w-3 h-3" />
              {unreadReports} report{unreadReports > 1 ? 's' : ''} resolved
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-400 rounded-full animate-pulse" />
            </button>
          </>
        )}
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!connectedUser && !isSearching && !chatMode && pendingFocusMatch === null && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left column: Action card */}
            <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl shadow-xl p-8 text-center border border-gray-200">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-full mb-6 shadow-lg">
                <MessageCircle className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-3">
                Choose Your Connection
              </h2>
              <p className="text-gray-600 mb-8 text-lg">
                How would you like to connect today?
              </p>
              {error && (
                <div className="bg-red-50 border-l-4 border-red-400 text-red-700 px-5 py-3 rounded-lg mb-6">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => selectChatMode('voice')}
                  disabled={userPenalty.voicePenalty || userPenalty.textPenalty}
                  className="group bg-gradient-to-br from-teal-500 to-emerald-500 text-white px-8 py-6 rounded-2xl font-semibold hover:from-teal-600 hover:to-emerald-600 transition-all duration-300 shadow-lg hover:shadow-2xl transform hover:-translate-y-1 flex items-center justify-center space-x-3 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
                >
                  <Phone className="w-6 h-6" />
                  <span>Voice Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectChatMode('text')}
                  disabled={userPenalty.textPenalty}
                  className="group bg-gradient-to-br from-cyan-500 to-blue-500 text-white px-8 py-6 rounded-2xl font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all duration-300 shadow-lg hover:shadow-2xl transform hover:-translate-y-1 flex items-center justify-center space-x-3 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
                >
                  <MessageCircle className="w-6 h-6" />
                  <span>Text Chat</span>
                </button>
              </div>

              {(userPenalty.voicePenalty || userPenalty.textPenalty) && (
                <div className="mt-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                  <strong>Account Restricted</strong> — {userPenalty.textPenalty
                    ? 'Your account is temporarily restricted from all chat.'
                    : 'Your account is temporarily restricted from voice chat.'}
                  <br />
                  <span className="text-xs text-red-500">{userPenalty.strikes} violation(s) in last 30 days. Restrictions lift automatically.</span>
                </div>
              )}

              {/* Focus + Local Only inline row */}
              <div className="mt-5">
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={focusInput}
                    onChange={e => setFocusInput(e.target.value)}
                    placeholder="Focus topic (e.g., American History)"
                    className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300 text-gray-700 text-sm"
                    maxLength={100}
                  />
                  <div className="flex flex-col items-center gap-1 flex-shrink-0">
                    <span className="text-[11px] font-semibold text-gray-600 whitespace-nowrap">📍 Local Only</span>
                    <button
                      type="button"
                      disabled={locationStatus === 'denied'}
                      onClick={() => {
                        if (locationStatus === 'denied') return;
                        if (locationStatus !== 'granted') {
                          navigator.geolocation?.getCurrentPosition(
                            (pos) => {
                              setLocationStatus('granted');
                              fetch(`${API_BASE_URL}/user/location`, {
                                method: 'PUT',
                                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
                                body: JSON.stringify({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
                              }).catch(() => {});
                              setLocalOnly(true);
                            },
                            () => setLocationStatus('denied')
                          );
                        } else {
                          setLocalOnly(v => !v);
                        }
                      }}
                      title={locationStatus === 'denied' ? 'Location access denied' : 'Match within 100 miles'}
                      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
                        localOnly && locationStatus !== 'denied' ? 'bg-teal-500' : 'bg-gray-300'
                      } ${locationStatus === 'denied' ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
                        localOnly && locationStatus !== 'denied' ? 'translate-x-5' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>
                {focusInput && <p className="text-xs text-teal-600 mt-2 text-left">Matching with someone knowledgeable in this topic</p>}
              </div>
            </div>

            </div>{/* end left column */}

            {/* Right column: Player Profile + Map */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {(() => {
                const LEVEL_THRESHOLDS = [
                  { level: 1, label: 'Newcomer',          min: 0,    max: 99 },
                  { level: 2, label: 'Conversationalist', min: 100,  max: 249 },
                  { level: 3, label: 'Explorer',          min: 250,  max: 499 },
                  { level: 4, label: 'Connector',         min: 500,  max: 999 },
                  { level: 5, label: 'Elite',             min: 1000, max: Infinity }
                ];
                const pts = gamification.points || 0;
                const lvl = LEVEL_THRESHOLDS.findLast(l => pts >= l.min) || LEVEL_THRESHOLDS[0];
                const pct = lvl.max === Infinity ? 100 : Math.min(100, Math.round(((pts - lvl.min) / (lvl.max - lvl.min + 1)) * 100));
                const BADGE_META = {
                  connections_5:   { label: 'First Steps',      icon: Zap,          color: 'text-blue-500',    bg: 'bg-blue-50' },
                  connections_10:  { label: 'Getting Social',   icon: MessageCircle, color: 'text-teal-500',    bg: 'bg-teal-50' },
                  connections_25:  { label: 'Social Butterfly', icon: Globe,         color: 'text-emerald-500', bg: 'bg-emerald-50' },
                  connections_100: { label: 'Veteran',          icon: Award,         color: 'text-purple-500',  bg: 'bg-purple-50' },
                  top_rated_5:     { label: 'Well Received',    icon: Star,          color: 'text-amber-500',   bg: 'bg-amber-50' },
                  top_rated_10:    { label: 'Fan Favorite',     icon: Heart,         color: 'text-pink-500',    bg: 'bg-pink-50' },
                  top_rated_25:    { label: 'Community Star',   icon: Medal,         color: 'text-yellow-500',  bg: 'bg-yellow-50' },
                  streak_3:        { label: 'On a Roll',        icon: Flame,         color: 'text-orange-500',  bg: 'bg-orange-50' },
                  streak_7:        { label: 'Week Warrior',     icon: Zap,           color: 'text-cyan-500',    bg: 'bg-cyan-50' },
                  streak_30:       { label: 'Dedicated',        icon: Trophy,        color: 'text-rose-500',    bg: 'bg-rose-50' },
                };
                const unlockedSet = new Set((gamification.badges || []).map(b => b.badge_type));
                const allBadges = Object.entries(BADGE_META);
                return (
                  <div className="bg-white rounded-3xl shadow-xl border border-gray-200 overflow-hidden">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-teal-500 to-emerald-500 px-5 py-3.5 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-white font-bold">
                        <TrendingUp className="w-4 h-4" /> Player Profile
                      </div>
                      <button
                        onClick={() => { fetchLeaderboard(); setShowLeaderboard(true); }}
                        className="flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white text-xs font-semibold px-2.5 py-1.5 rounded-xl transition"
                      >
                        <Trophy className="w-3.5 h-3.5" /> Leaderboard
                      </button>
                    </div>

                    <div className="p-5 space-y-4">
                      {/* 5 KPI widgets */}
                      <div className="grid grid-cols-5 gap-2">
                        {[
                          { label: 'Connections', value: currentUser?.total_connections || 0, color: 'text-teal-600',   bg: 'bg-teal-50' },
                          { label: 'Avg Rating',  value: (currentUser?.rating || 0).toFixed(1), color: 'text-amber-500',  bg: 'bg-amber-50' },
                          { label: 'Streak',      value: gamification.current_streak || 0,       color: 'text-cyan-600',   bg: 'bg-cyan-50' },
                          { label: 'Points',      value: pts,                                    color: 'text-yellow-600', bg: 'bg-yellow-50' },
                          { label: 'Rank',        value: `#${gamification.rank || '—'}`,         color: 'text-purple-600', bg: 'bg-purple-50' },
                        ].map(({ label, value, color, bg }) => (
                          <div key={label} className={`text-center ${bg} rounded-xl p-2`}>
                            <p className={`text-base font-bold ${color}`}>{value}</p>
                            <p className="text-[10px] text-gray-500 leading-tight">{label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Level progress bar */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-semibold text-gray-700">Lv {lvl.level} — {lvl.label}</span>
                          <span className="text-xs text-gray-400">{pts} pts</span>
                        </div>
                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-teal-400 to-emerald-500 rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
                        </div>
                        {lvl.max !== Infinity && (
                          <p className="text-[10px] text-gray-400 mt-0.5 text-right">{lvl.max + 1 - pts} pts to Lv {lvl.level + 1}</p>
                        )}
                      </div>

                      {/* My Reports row */}
                      {submittedReports.length > 0 && (
                        <button onClick={() => setShowReportsModal(true)}
                          className="w-full flex items-center justify-between px-3 py-2 bg-orange-50 hover:bg-orange-100 rounded-xl transition">
                          <span className="text-xs font-semibold text-orange-700 flex items-center gap-1.5">
                            <Flag className="w-3 h-3" /> My Reports ({submittedReports.length})
                          </span>
                          {unreadReports > 0 && (
                            <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full font-bold">{unreadReports} new</span>
                          )}
                        </button>
                      )}

                      {/* Badges + Recent Connections side by side */}
                      <div className="grid grid-cols-2 gap-4">
                        {/* Badges */}
                        <div>
                          <p className="text-xs font-semibold text-gray-700 mb-2">Badges ({unlockedSet.size}/{allBadges.length})</p>
                          <div className="grid grid-cols-5 gap-1">
                            {allBadges.map(([key, meta]) => {
                              const unlocked = unlockedSet.has(key);
                              const Icon = meta.icon;
                              return (
                                <div key={key} title={meta.label}
                                  className={`flex items-center justify-center p-1.5 rounded-xl border transition ${
                                    unlocked ? `${meta.bg} border-transparent shadow-sm` : 'bg-gray-50 border-gray-100 opacity-40 grayscale'
                                  }`}>
                                  <Icon className={`w-4 h-4 ${unlocked ? meta.color : 'text-gray-400'}`} />
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Recent Connections */}
                        <div>
                          <p className="text-xs font-semibold text-gray-700 mb-2">Recent Connections</p>
                          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                            {connectionHistory.length === 0
                              ? <p className="text-xs text-gray-400">No connections yet</p>
                              : connectionHistory.map((conn, idx) => (
                                <div key={idx} className="flex items-center gap-2 p-2 bg-gray-50 rounded-xl">
                                  <div className="w-7 h-7 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
                                    {countryToFlag(conn.other_country)
                                      ? <span className="text-xs">{countryToFlag(conn.other_country)}</span>
                                      : <User className="w-3.5 h-3.5 text-white" />
                                    }
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-gray-900 text-xs truncate">{conn.other_username}</p>
                                    <span className={`text-[10px] px-1 py-0.5 rounded font-medium ${conn.call_type === 'voice' ? 'bg-teal-100 text-teal-700' : 'bg-blue-100 text-blue-700'}`}>
                                      {conn.call_type}
                                    </span>
                                  </div>
                                  {conn.rating_overall && (
                                    <div className="flex items-center gap-0.5 text-[10px] text-amber-500 flex-shrink-0">
                                      <Star className="w-2.5 h-2.5 fill-amber-400" />{conn.rating_overall}
                                    </div>
                                  )}
                                </div>
                              ))
                            }
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            {/* World map below Player Profile */}
            <WorldMap token={token} />
            </div>{/* end right column */}
          </div>
        )}

        {/* Submitted Reports Modal */}
        {showReportsModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[70] p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 max-h-[80vh] flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                    <Flag className="w-4 h-4 text-orange-500" />
                  </div>
                  <h3 className="font-bold text-gray-900">My Submitted Reports</h3>
                </div>
                <button onClick={handleCloseReportsModal} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="overflow-y-auto flex-1 space-y-3 pr-1">
                {submittedReports.length === 0
                  ? <p className="text-sm text-gray-500 text-center py-4">No reports submitted yet.</p>
                  : submittedReports.map(r => {
                    const badgeMap = {
                      pending: { label: 'Under Review', cls: 'bg-yellow-100 text-yellow-700' },
                      against_tos: { label: 'Action Taken', cls: 'bg-red-100 text-red-700' },
                      warning: { label: 'Warning Issued', cls: 'bg-blue-100 text-blue-700' },
                      no_issue: { label: 'No Action Taken', cls: 'bg-gray-100 text-gray-600' },
                    };
                    const resKey = r.status === 'pending' ? 'pending' : (r.resolution_type || 'no_issue');
                    const badge = badgeMap[resKey] || badgeMap.pending;
                    return (
                      <div key={r.id} className="border border-gray-100 rounded-2xl p-4 bg-gray-50">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div>
                            <p className="text-sm font-semibold text-gray-900">Reported: {r.reported_username}</p>
                            <p className="text-xs text-gray-500">{r.reason} · {new Date(r.created_at).toLocaleDateString()}</p>
                          </div>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${badge.cls}`}>{badge.label}</span>
                        </div>
                        {r.resolution_notes && (
                          <p className="text-xs text-gray-500 italic mt-1">"{r.resolution_notes}"</p>
                        )}
                        {!r.viewed_by_reporter && r.status !== 'pending' && (
                          <span className="inline-block mt-1 text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded-full font-bold">NEW</span>
                        )}
                      </div>
                    );
                  })
                }
              </div>
            </div>
          </div>
        )}

        {/* Flag / Report modal — stays open even if partner disconnects (isReporting guard) */}
        {showFlagModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                    <Flag className="w-4 h-4 text-orange-500" />
                  </div>
                  <h3 className="font-bold text-gray-900">Report User</h3>
                </div>
                <button onClick={handleCloseFlag} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {pendingDisconnect && (
                <div className="mb-3 px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700">
                  The other user has left. You can still submit your report.
                </div>
              )}
              {flagSubmitted ? (
                <div className="text-center py-4">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2" />
                  <p className="font-semibold text-gray-800">Report submitted</p>
                  <p className="text-sm text-gray-500">Thank you. Our team will review this.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmitFlag} className="space-y-3">
                  {connectedUser && (
                    <p className="text-sm text-gray-600">Reporting: <strong>{connectedUser.username || connectedUser.first_name}</strong></p>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Reason</label>
                    <select
                      value={flagReason}
                      onChange={e => setFlagReason(e.target.value)}
                      required
                      className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-200 focus:border-orange-400 outline-none"
                    >
                      <option value="">Select a reason...</option>
                      <option value="Harassment">Harassment</option>
                      <option value="Hate speech">Hate speech</option>
                      <option value="Spam">Spam</option>
                      <option value="Inappropriate content">Inappropriate content</option>
                      <option value="Underage user">Underage user</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Details (optional)</label>
                    <textarea
                      value={flagDetails}
                      onChange={e => setFlagDetails(e.target.value)}
                      maxLength={500}
                      rows={2}
                      placeholder="Any additional context..."
                      className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-200 focus:border-orange-400 outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Describe what happened <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={flagDescription}
                      onChange={e => setFlagDescription(e.target.value)}
                      required
                      minLength={10}
                      maxLength={1000}
                      rows={3}
                      placeholder="Please describe the incident in your own words..."
                      className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-200 focus:border-orange-400 outline-none resize-none"
                    />
                    <p className="text-[10px] text-gray-400 mt-0.5 text-right">{flagDescription.length}/1000</p>
                  </div>
                  <button
                    type="submit"
                    disabled={!flagReason || flagDescription.trim().length < 10 || flagSubmitting}
                    className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white py-2.5 rounded-xl font-semibold text-sm transition"
                  >
                    {flagSubmitting ? 'Submitting...' : 'Submit Report'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Leaderboard modal */}
        {showLeaderboard && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
              <div className="bg-gradient-to-r from-teal-500 to-emerald-500 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-white font-bold text-xl">
                  <Trophy className="w-6 h-6" /> Global Leaderboard
                </div>
                <button onClick={() => setShowLeaderboard(false)} className="text-white/80 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 space-y-2 max-h-96 overflow-y-auto">
                {leaderboard.map((user, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center gap-3 p-3 rounded-2xl ${
                      user.username === currentUser?.username
                        ? 'bg-teal-50 border border-teal-200'
                        : 'bg-gray-50'
                    }`}
                  >
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold ${
                      idx === 0 ? 'bg-yellow-400 text-white' :
                      idx === 1 ? 'bg-gray-300 text-gray-700' :
                      idx === 2 ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-600'
                    }`}>{idx + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{user.username} {user.username === currentUser?.username && <span className="text-xs text-teal-500">(you)</span>}</p>
                      {user.country && <p className="text-xs text-gray-400">{user.country}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-teal-600">{user.points} pts</p>
                      <p className="text-xs text-gray-400">{user.current_streak}🔥</p>
                    </div>
                  </div>
                ))}
              </div>
              {gamification.rank && (
                <div className="px-4 pb-4">
                  <div className="bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 rounded-2xl p-3 text-center">
                    <p className="text-sm font-semibold text-teal-700">You are ranked <span className="text-lg">#{gamification.rank}</span> globally</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Badge celebration modal */}
        {celebrationBadges.length > 0 && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            {/* Confetti */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
              {Array.from({ length: 30 }).map((_, i) => (
                <div
                  key={i}
                  className="absolute w-2 h-2 rounded-sm"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `-${Math.random() * 20}%`,
                    backgroundColor: ['#14b8a6','#10b981','#f59e0b','#8b5cf6','#ec4899','#3b82f6'][i % 6],
                    animation: `confettiFall ${1.5 + Math.random() * 2}s ${Math.random() * 1}s ease-in forwards`,
                    transform: `rotate(${Math.random() * 360}deg)`
                  }}
                />
              ))}
            </div>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm text-center p-8 relative">
              <div className="w-20 h-20 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Trophy className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">Badge Unlocked!</h2>
              <p className="text-gray-500 text-sm mb-5">+{celebrationPoints} points awarded</p>
              <div className="space-y-2 mb-6">
                {celebrationBadges.map(badge => {
                  const BADGE_LABELS = {
                    connections_5: 'First Steps', connections_10: 'Getting Social',
                    connections_25: 'Social Butterfly', connections_100: 'Veteran',
                    top_rated_5: 'Well Received', top_rated_10: 'Fan Favorite', top_rated_25: 'Community Star',
                    streak_3: 'On a Roll', streak_7: 'Week Warrior', streak_30: 'Dedicated'
                  };
                  return (
                    <div key={badge} className="bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 rounded-2xl px-4 py-2 font-semibold text-teal-700">
                      🏅 {BADGE_LABELS[badge] || badge}
                    </div>
                  );
                })}
              </div>
              <button
                onClick={() => setCelebrationBadges([])}
                className="w-full bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-bold py-3 rounded-2xl hover:opacity-90 transition"
              >
                Awesome!
              </button>
            </div>
          </div>
        )}

        {isSearching && focusOnlyMode && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-3xl shadow-xl p-12 text-center border border-gray-200">
              <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-teal-100 to-emerald-100 rounded-full mb-6">
                <Globe className="w-12 h-12 text-teal-500" />
              </div>

              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                Waiting for a <span className="text-teal-600">{focusInput}</span> expert...
              </h3>

              <p className="text-gray-500 mb-6 text-sm">
                We're looking for someone knowledgeable in this topic. This may take a moment.
              </p>

              <div className="flex items-center justify-center gap-2 text-sm text-gray-400 mb-8">
                <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => { cancelSearch(); setTimeout(() => searchForUser(chatMode, '', false), 100); }}
                  className="px-8 py-3 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-xl font-semibold hover:from-teal-600 hover:to-emerald-600 transition-all duration-200"
                >
                  Match with anyone instead
                </button>
                <button
                  type="button"
                  onClick={cancelSearch}
                  className="px-8 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {isSearching && !focusOnlyMode && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-3xl shadow-xl p-12 text-center border border-gray-200">
              <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-teal-100 to-emerald-100 rounded-full mb-6">
                <div className="text-6xl animate-spin">⏳</div>
              </div>

              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                Searching for Connection...
              </h3>

              <p className="text-gray-600 mb-2">
                {chatMode === 'voice' ? '🎙️ Voice Chat Mode' : '💬 Text Chat Mode'}
                {localOnly && <span className="ml-2 text-xs bg-teal-100 text-teal-700 font-semibold px-2 py-0.5 rounded-full">📍 Local Only</span>}
              </p>

              <div className="bg-teal-50 rounded-xl p-6 my-6">
                <p className="text-teal-700 font-semibold mb-2">
                  In Queue
                </p>
                <p className="text-sm text-gray-600">
                  Checking for available users...
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  Attempt #{searchAttempts + 1} • Rechecking every 5 seconds
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mb-6">
                <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse"></div>
                <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                <div className="w-2 h-2 bg-teal-500 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
              </div>

              <button
                type="button"
                onClick={cancelSearch}
                className="px-8 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-200"
              >
                Cancel Search
              </button>

              <p className="text-xs text-gray-400 mt-4">
                We'll connect you as soon as someone becomes available
              </p>
            </div>
          </div>
        )}

        {/* Focus Match Acceptance Modal */}
        {pendingFocusMatch && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-3xl shadow-xl p-10 text-center border border-teal-200">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-full mb-6 shadow-lg">
                <CheckCircle className="w-10 h-10 text-white" />
              </div>

              <h3 className="text-2xl font-bold text-gray-900 mb-2">Focus Match Available!</h3>

              <div className="inline-block bg-teal-50 text-teal-700 px-4 py-1.5 rounded-full text-sm font-semibold mb-6">
                Topic: {pendingFocusMatch.focusTopic}
              </div>

              <div className="bg-gray-50 rounded-2xl p-5 mb-6 flex items-center gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="w-7 h-7 text-white" />
                </div>
                <div className="text-left">
                  <p className="font-bold text-gray-900 text-lg">{pendingFocusMatch.matchedUser.username}</p>
                  <div className="flex items-center gap-3 text-sm text-gray-500">
                    {pendingFocusMatch.matchedUser.country && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {pendingFocusMatch.matchedUser.country}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {(pendingFocusMatch.matchedUser.rating || 0).toFixed(1)}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${pendingFocusMatch.callType === 'voice' ? 'bg-teal-100 text-teal-700' : 'bg-blue-100 text-blue-700'}`}>
                      {pendingFocusMatch.callType}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 text-gray-500 mb-6">
                <Clock className="w-4 h-4" />
                <span className="font-mono text-lg font-semibold text-gray-700">
                  {Math.floor(pendingMatchTimer / 60)}:{String(pendingMatchTimer % 60).padStart(2, '0')}
                </span>
                <span className="text-sm">remaining to accept</span>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (!socketRef.current || !pendingFocusMatch) return;
                    const mode = pendingFocusMatch.callType;
                    setChatMode(mode);
                    chatModeRef.current = mode;
                    socketRef.current.emit('accept_focus_match', { roomId: pendingFocusMatch.roomId });
                    setPendingFocusMatch(null);
                  }}
                  className="flex-1 py-3.5 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-2xl font-semibold hover:from-teal-600 hover:to-emerald-600 transition-all duration-300 shadow-lg flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-5 h-5" />
                  Accept Connection
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!socketRef.current || !pendingFocusMatch) return;
                    socketRef.current.emit('decline_focus_match', { roomId: pendingFocusMatch.roomId });
                    setPendingFocusMatch(null);
                  }}
                  className="flex-1 py-3.5 border-2 border-gray-200 text-gray-700 rounded-2xl font-semibold hover:bg-gray-50 transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <XCircle className="w-5 h-5" />
                  Decline
                </button>
              </div>
            </div>
          </div>
        )}

        {connectedUser && chatMode === 'voice' && (
          <div className="max-w-3xl mx-auto">
            <div className="bg-gradient-to-br from-teal-500 via-emerald-500 to-cyan-500 rounded-3xl shadow-2xl overflow-hidden text-white p-12 relative">
              <div className="absolute inset-0 overflow-hidden opacity-20">
                <div className="cloud absolute top-10 left-10 w-32 h-20 bg-white rounded-full"></div>
                <div className="cloud absolute bottom-10 right-10 w-28 h-18 bg-white rounded-full"></div>
                <div className="cloud absolute top-1/2 left-1/3 w-24 h-16 bg-white rounded-full"></div>
              </div>

              <div className="relative z-10">
                <div className="flex items-center justify-between mb-12">
                  <div className="flex flex-col items-center">
                    <div className="w-32 h-32 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center shadow-2xl border-4 border-white/30 mb-3 overflow-hidden">
                      {countryToFlag(currentUser?.country)
                        ? <span className="text-6xl leading-none">{countryToFlag(currentUser.country)}</span>
                        : <User className="w-16 h-16" />
                      }
                    </div>
                    <p className="font-semibold text-lg">{currentUser?.first_name || currentUser?.firstName || 'You'}</p>
                    <p className="text-sm opacity-80">{currentUser?.country || ''}</p>
                  </div>

                  <div className="flex-1 mx-8 relative">
                    <div className="h-1 bg-white/30 rounded-full relative overflow-hidden">
                      <div className="absolute inset-0 bg-white/60 animate-pulse"></div>
                    </div>
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-6 bg-white/40 rounded-full animate-pulse"></div>
                  </div>

                  <div className="flex flex-col items-center">
                    <div className="w-32 h-32 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center shadow-2xl border-4 border-white/30 mb-3 overflow-hidden">
                      {countryToFlag(connectedUser?.country)
                        ? <span className="text-6xl leading-none">{countryToFlag(connectedUser.country)}</span>
                        : <User className="w-16 h-16" />
                      }
                    </div>
                    <p className="font-semibold text-lg">{connectedUser.first_name || connectedUser.firstName || connectedUser.username}</p>
                    <p className="text-sm opacity-80">{connectedUser.country || 'Unknown'}</p>
                  </div>
                </div>

                <div className="text-center mb-8">
                  <div className="text-5xl font-mono mb-2">{formatDuration(callDuration)}</div>
                  <p className="text-lg opacity-90">{isInCall ? 'Connected' : 'Connecting...'}</p>
                  <div className="flex items-center justify-center gap-2 mt-2 text-sm">
                    <Star className="w-4 h-4 fill-white/80" />
                    <span>{connectedUser.rating?.toFixed(1)} rating</span>
                  </div>
                </div>

                <div className="flex justify-center gap-6">
                  <button
                    type="button"
                    onClick={toggleMute}
                    className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 transform hover:scale-110 shadow-xl ${
                      isVoiceMuted ? 'bg-red-500 hover:bg-red-600' : 'bg-white/20 backdrop-blur-md hover:bg-white/30'
                    }`}
                  >
                    {isVoiceMuted ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
                  </button>
                  <button
                    type="button"
                    onClick={disconnectUser}
                    className="w-16 h-16 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center transition-all duration-300 transform hover:scale-110 shadow-xl"
                  >
                    <PhoneOff className="w-7 h-7" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { isReportingRef.current = true; setShowFlagModal(true); setIsReporting(true); }}
                    className="w-16 h-16 bg-white/20 backdrop-blur-md hover:bg-white/30 rounded-full flex items-center justify-center transition-all duration-300 transform hover:scale-110 shadow-xl"
                    title="Report user"
                  >
                    <Flag className="w-6 h-6" />
                  </button>
                </div>
                <p className="text-center mt-4 text-sm opacity-80">
                  {isVoiceMuted ? 'Microphone muted' : 'Microphone active'}
                </p>
              </div>
            </div>
          </div>
        )}

        {connectedUser && chatMode === 'text' && (
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-200">
              <div className="bg-gradient-to-r from-teal-50 to-emerald-50 px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-full flex items-center justify-center shadow-md overflow-hidden">
                    {countryToFlag(connectedUser?.country)
                      ? <span className="text-2xl leading-none">{countryToFlag(connectedUser.country)}</span>
                      : <User className="w-6 h-6 text-white" />
                    }
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{connectedUser.first_name || connectedUser.firstName || connectedUser.username}</p>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <MapPin className="w-3 h-3" />
                      <span>{connectedUser.country || 'Unknown'}</span>
                      <span>•</span>
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span>{connectedUser.rating?.toFixed(1) || '0.0'}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => { isReportingRef.current = true; setShowFlagModal(true); setIsReporting(true); }}
                    className="p-2.5 bg-orange-50 text-orange-500 rounded-xl hover:bg-orange-100 transition-all duration-200"
                    title="Report user"
                  >
                    <Flag className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={disconnectUser}
                    className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all duration-200"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="h-[500px] overflow-y-auto p-6 space-y-4 bg-gray-50">
                {chatMessages.map((msg, idx) => (
                  <div key={idx}>
                    {msg.sender === 'system' ? (
                      <div className="flex justify-center">
                        <div className="bg-gray-200 text-gray-700 px-4 py-2 rounded-full text-sm font-medium">
                          {msg.text}
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`flex ${msg.sender === 'you' ? 'justify-end' : 'justify-start'}`}
                        onMouseEnter={() => setHoveredMessage(idx)}
                        onMouseLeave={() => setHoveredMessage(null)}
                      >
                        <div className="max-w-xs lg:max-w-md relative">
                          {hoveredMessage === idx && (
                            <div className={`absolute ${msg.sender === 'you' ? 'right-0' : 'left-0'} -top-10 flex gap-1 bg-white border border-gray-200 rounded-2xl shadow-lg px-2 py-1.5 z-10`}>
                              {['❤️', '😂', '😮', '😢', '👍', '🔥'].map(emoji => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => {
                                    if (!socketRef.current || !roomId || !msg.id) return;
                                    socketRef.current.emit('react_to_message', { roomId, messageId: msg.id, emoji });
                                    setMessageReactions(prev => {
                                      const existing = prev[msg.id] || {};
                                      return { ...prev, [msg.id]: { ...existing, [emoji]: (existing[emoji] || 0) + 1 } };
                                    });
                                    setHoveredMessage(null);
                                  }}
                                  className="text-lg hover:scale-125 transition-transform duration-100"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                          <div
                            className={`${(msg.imageUrl || msg.imageData) ? 'p-1' : 'px-5 py-3'} rounded-3xl shadow-sm ${
                              msg.sender === 'you'
                                ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-br-md'
                                : 'bg-white text-gray-800 rounded-bl-md border border-gray-200'
                            }`}
                          >
                            {(msg.imageUrl || msg.imageData)
                              ? <img src={msg.imageUrl || msg.imageData} alt="shared" className="max-w-full rounded-2xl block" style={{ maxHeight: '300px' }} />
                              : <p className="leading-relaxed">{msg.text}</p>
                            }
                          </div>
                          {msg.id && messageReactions[msg.id] && Object.keys(messageReactions[msg.id]).length > 0 && (
                            <div className={`flex gap-1 mt-1 flex-wrap ${msg.sender === 'you' ? 'justify-end' : 'justify-start'}`}>
                              {Object.entries(messageReactions[msg.id]).map(([emoji, count]) => (
                                <span key={emoji} className="text-xs bg-white border border-gray-200 rounded-full px-2 py-0.5 shadow-sm select-none">
                                  {emoji} {count}
                                </span>
                              ))}
                            </div>
                          )}
                          {msg.time && (
                            <p className={`text-xs text-gray-500 mt-1 px-2 ${msg.sender === 'you' ? 'text-right' : 'text-left'}`}>
                              {new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={sendMessage} className="px-6 py-4 bg-white border-t border-gray-200 flex items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-3 text-gray-400 hover:text-teal-500 hover:bg-teal-50 rounded-full transition-all duration-200 flex-shrink-0"
                  title="Send image"
                >
                  <ImageIcon className="w-5 h-5" />
                </button>
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-5 py-3 border-2 border-gray-200 rounded-3xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300"
                />
                <button
                  type="submit"
                  className="p-3.5 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-full hover:from-teal-600 hover:to-emerald-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {showUserLeftModal && connectedUser && !isReporting && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-sm text-center border border-gray-200">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <PhoneOff className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              {connectedUser.first_name || connectedUser.firstName || connectedUser.username} left the chat
            </h3>
            <p className="text-gray-500 text-sm mb-7">The conversation has ended.</p>
            <button
              type="button"
              onClick={() => {
                setShowUserLeftModal(false);
                setShowRatingModal(true);
              }}
              className="w-full bg-gradient-to-r from-teal-500 to-emerald-500 text-white py-3.5 rounded-2xl font-semibold hover:from-teal-600 hover:to-emerald-600 transition-all duration-300 shadow-lg"
            >
              Close Chat
            </button>
          </div>
        </div>
      )}

      {showRatingModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-lg border border-gray-200">
            <h3 className="text-2xl font-bold text-gray-900 mb-2 text-center">
              Rate Your Experience
            </h3>
            <p className="text-gray-600 text-center mb-8">
              How was your conversation with {connectedUser?.first_name || connectedUser?.firstName || connectedUser?.username}?
            </p>

            <div className="space-y-6">
              <div className="bg-gradient-to-r from-teal-50 to-emerald-50 p-5 rounded-2xl">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-teal-600" />
                    <span className="font-semibold text-gray-900">Overall Experience</span>
                  </div>
                  <RatingStars value={ratings.overall} onChange={(v) => setRatings({...ratings, overall: v})} />
                </div>
              </div>

              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-blue-600" />
                  <span className="font-medium text-gray-700">Knowledge</span>
                </div>
                <RatingStars value={ratings.knowledge} onChange={(v) => setRatings({...ratings, knowledge: v})} />
              </div>

              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-rose-600" />
                  <span className="font-medium text-gray-700">Life Experience</span>
                </div>
                <RatingStars value={ratings.experience} onChange={(v) => setRatings({...ratings, experience: v})} />
              </div>

              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-2">
                  <Ear className="w-5 h-5 text-purple-600" />
                  <span className="font-medium text-gray-700">Listening Skills</span>
                </div>
                <RatingStars value={ratings.listening} onChange={(v) => setRatings({...ratings, listening: v})} />
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button
                type="button"
                onClick={() => {
                  setShowRatingModal(false);
                  setConnectedUser(null);
                  setChatMessages([]);
                  setMessageReactions({});
                  setRatings({ overall: 0, knowledge: 0, experience: 0, listening: 0 });
                  setChatMode(null);
                  chatModeRef.current = null; // FIX: Sync ref
                  setCallDuration(0);
                  setIsInCall(false);
                  setIsVoiceMuted(false);
                  setRoomId(null);
                  roomIdRef.current = null; // FIX: Clear roomId ref
                  fetchConnectionHistory();
                }}
                className="flex-1 px-6 py-3.5 border-2 border-gray-200 text-gray-700 rounded-2xl font-semibold hover:bg-gray-50 transition-all duration-200"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={submitRating}
                disabled={ratings.overall === 0}
                className={`flex-1 px-6 py-3.5 rounded-2xl font-semibold transition-all duration-300 shadow-lg ${
                  ratings.overall > 0
                    ? 'bg-gradient-to-r from-teal-500 to-emerald-500 text-white hover:from-teal-600 hover:to-emerald-600 hover:shadow-xl'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                Submit Rating
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RandomConnectApp;