import React, { useState, useEffect } from 'react';
import { User, Star, Lock, Trash2, Edit2, Award, BarChart3, Clock, Wifi, MapPin, Save, X, AlertTriangle, ShieldAlert } from 'lucide-react';

const API_BASE_URL = 'https://nu-unsquashable-joette.ngrok-free.dev/api';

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

function AccountView({ currentUser, token, onLogout, onAccountDeleted }) {
  const [accountData, setAccountData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editSkills, setEditSkills] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  
  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    country: ''
  });
  
  const [skillsData, setSkillsData] = useState({
    skill1: '',
    skill2: '',
    skill3: ''
  });
  
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [strikeData, setStrikeData] = useState(null);

  useEffect(() => {
    fetchAccountData();
    fetchStrikeData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAccountData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/user/account`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'ngrok-skip-browser-warning': 'true'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAccountData(data);
        setFormData({
          email: data.profile.email,
          firstName: data.profile.firstName,
          country: data.profile.country
        });
        setSkillsData({
          skill1: data.skills.skill1 || '',
          skill2: data.skills.skill2 || '',
          skill3: data.skills.skill3 || ''
        });
      }
    } catch (err) {
      setError('Failed to load account data');
    } finally {
      setLoading(false);
    }
  };

  const fetchStrikeData = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/user/strikes`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'ngrok-skip-browser-warning': 'true'
        }
      });
      if (response.ok) {
        setStrikeData(await response.json());
      }
    } catch (err) {
      console.error('Failed to fetch strike data');
    }
  };

  const handleSaveProfile = async () => {
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`${API_BASE_URL}/user/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        setSuccess('Profile updated successfully!');
        setEditMode(false);
        fetchAccountData();
      } else {
        setError('Failed to update profile');
      }
    } catch (err) {
      setError('Network error');
    }
  };

  const handleSaveSkills = async () => {
    setError('');
    setSuccess('');
    
    if (accountData.skills.modificationsRemaining <= 0) {
      setError('You have reached the maximum skill modifications (3). Unlock token required.');
      return;
    }
    
    try {
      const response = await fetch(`${API_BASE_URL}/user/skills`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(skillsData)
      });
      
      if (response.ok) {
        setSuccess('Skills updated successfully!');
        setEditSkills(false);
        fetchAccountData();
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to update skills');
      }
    } catch (err) {
      setError('Network error');
    }
  };

  const handleChangePassword = async () => {
    setError('');
    setSuccess('');
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    if (passwordData.newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    
    try {
      const response = await fetch(`${API_BASE_URL}/user/password`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        })
      });
      
      if (response.ok) {
        setSuccess('Password changed successfully!');
        setShowPasswordChange(false);
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        setError('Current password is incorrect');
      }
    } catch (err) {
      setError('Network error');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/user/account`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'ngrok-skip-browser-warning': 'true'
        }
      });
      
      if (response.ok) {
        onAccountDeleted();
      }
    } catch (err) {
      setError('Failed to delete account');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your account...</p>
        </div>
      </div>
    );
  }

  if (!accountData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Failed to load account data</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Playfair+Display:wght@700&display=swap');
        * { font-family: 'Inter', sans-serif; }
        h1, h2, h3 { font-family: 'Playfair Display', serif; }
      `}</style>

      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-full flex items-center justify-center shadow-md">
                <User className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">My Account</h1>
                <p className="text-gray-600">@{accountData.profile.username}</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              Back to App
            </button>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded">
            <p className="text-red-700">{error}</p>
          </div>
        )}
        
        {success && (
          <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-6 rounded">
            <p className="text-green-700">{success}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Profile & Skills */}
          <div className="lg:col-span-2 space-y-6">
            {/* Profile Information */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Profile Information</h2>
                {!editMode ? (
                  <button
                    onClick={() => setEditMode(true)}
                    className="flex items-center gap-2 px-4 py-2 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditMode(false)}
                      className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveProfile}
                      className="flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      Save
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Username</label>
                  <input
                    type="text"
                    value={accountData.profile.username}
                    disabled
                    className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-lg text-gray-500 cursor-not-allowed"
                  />
                  <p className="text-xs text-gray-500 mt-1">Username cannot be changed</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    disabled={!editMode}
                    className={`w-full px-4 py-3 border rounded-lg ${editMode ? 'border-gray-300' : 'bg-gray-50 border-gray-200'}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">First Name</label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    disabled={!editMode}
                    className={`w-full px-4 py-3 border rounded-lg ${editMode ? 'border-gray-300' : 'bg-gray-50 border-gray-200'}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Country</label>
                  <select
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    disabled={!editMode}
                    className={`w-full px-4 py-3 border rounded-lg bg-white ${editMode ? 'border-gray-300' : 'bg-gray-50 border-gray-200 text-gray-500'}`}
                  >
                    <option value="">Select your country</option>
                    {VALID_COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Expert Skills */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-yellow-500" />
                  <h2 className="text-xl font-bold text-gray-900">Expert Skills</h2>
                </div>
                {!editSkills ? (
                  <button
                    onClick={() => setEditSkills(true)}
                    className="flex items-center gap-2 px-4 py-2 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                    disabled={accountData.skills.modificationsRemaining <= 0}
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditSkills(false)}
                      className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveSkills}
                      className="flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      Save
                    </button>
                  </div>
                )}
              </div>

              <div className="mb-4 bg-yellow-50 border-l-4 border-yellow-400 p-3 rounded">
                <p className="text-sm text-yellow-800">
                  <strong>Modifications Remaining:</strong> {accountData.skills.modificationsRemaining} / 3
                  {accountData.skills.modificationsRemaining <= 0 && (
                    <span className="ml-2 text-red-600">- Unlock token required for further changes</span>
                  )}
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Primary Expertise</label>
                  <input
                    type="text"
                    value={skillsData.skill1}
                    onChange={(e) => setSkillsData({ ...skillsData, skill1: e.target.value })}
                    disabled={!editSkills}
                    placeholder="e.g., Civil War History"
                    maxLength={50}
                    className={`w-full px-4 py-3 border rounded-lg ${editSkills ? 'border-gray-300' : 'bg-gray-50 border-gray-200'}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Secondary Expertise</label>
                  <input
                    type="text"
                    value={skillsData.skill2}
                    onChange={(e) => setSkillsData({ ...skillsData, skill2: e.target.value })}
                    disabled={!editSkills}
                    placeholder="e.g., Car Mechanics"
                    maxLength={50}
                    className={`w-full px-4 py-3 border rounded-lg ${editSkills ? 'border-gray-300' : 'bg-gray-50 border-gray-200'}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Tertiary Expertise</label>
                  <input
                    type="text"
                    value={skillsData.skill3}
                    onChange={(e) => setSkillsData({ ...skillsData, skill3: e.target.value })}
                    disabled={!editSkills}
                    placeholder="e.g., Italian Cooking"
                    maxLength={50}
                    className={`w-full px-4 py-3 border rounded-lg ${editSkills ? 'border-gray-300' : 'bg-gray-50 border-gray-200'}`}
                  />
                </div>
              </div>
            </div>

            {/* Account Security */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Account Security</h2>
              
              {!showPasswordChange ? (
                <button
                  onClick={() => setShowPasswordChange(true)}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  <Lock className="w-4 h-4" />
                  Change Password
                </button>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Current Password</label>
                    <input
                      type="password"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">New Password</label>
                    <input
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                      minLength={6}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Confirm New Password</label>
                    <input
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg"
                      minLength={6}
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setShowPasswordChange(false);
                        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                      }}
                      className="flex-1 px-4 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleChangePassword}
                      className="flex-1 px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                    >
                      Update Password
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Danger Zone */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border-2 border-red-200">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <h2 className="text-xl font-bold text-red-600">Danger Zone</h2>
              </div>
              
              {!showDeleteConfirm ? (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex items-center gap-2 px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Account
                </button>
              ) : (
                <div className="bg-red-50 p-4 rounded-lg">
                  <p className="text-red-800 font-semibold mb-3">
                    Are you sure? This action cannot be undone!
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="flex-1 px-4 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDeleteAccount}
                      className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-semibold"
                    >
                      Yes, Delete My Account
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Stats */}
          <div className="space-y-6">
            {/* Rating Stats */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
              <div className="flex items-center gap-2 mb-4">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h2 className="text-xl font-bold text-gray-900">Rating</h2>
              </div>
              
              <div className="text-center mb-4">
                <div className="text-5xl font-bold text-teal-600 mb-2">
                  {accountData.stats.rating.toFixed(1)}
                </div>
                <div className="flex items-center justify-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-5 h-5 ${star <= Math.round(accountData.stats.rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                    />
                  ))}
                </div>
                <p className="text-sm text-gray-600 mt-2">
                  Based on {accountData.stats.totalRatings} rating{accountData.stats.totalRatings !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            {/* Activity Stats */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-5 h-5 text-teal-500" />
                <h2 className="text-xl font-bold text-gray-900">Activity</h2>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-700">Total Connections</span>
                  <span className="font-bold text-teal-600">{accountData.stats.totalConnections}</span>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-700">Voice Calls</span>
                  <span className="font-bold text-purple-600">{accountData.stats.voiceCalls}</span>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-700">Text Chats</span>
                  <span className="font-bold text-blue-600">{accountData.stats.textChats}</span>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-700">Total Call Time</span>
                  </div>
                  <span className="font-bold text-emerald-600">
                    {Math.floor(accountData.stats.totalCallTime / 60)}m {accountData.stats.totalCallTime % 60}s
                  </span>
                </div>
              </div>
            </div>

            {/* Moderation Standing */}
            {strikeData !== null && (
              <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
                <div className="flex items-center gap-2 mb-4">
                  <ShieldAlert className="w-5 h-5 text-red-500" />
                  <h2 className="text-xl font-bold text-gray-900">Moderation Standing</h2>
                </div>
                <div className="text-center mb-3">
                  <p className={`text-4xl font-bold ${strikeData.strikes > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {strikeData.strikes}
                  </p>
                  <p className="text-sm text-gray-500">active strike{strikeData.strikes !== 1 ? 's' : ''} (30-day window)</p>
                </div>
                {strikeData.textPenalty
                  ? <p className="text-sm text-red-700 text-center bg-red-50 p-2 rounded-xl">All chat restricted</p>
                  : strikeData.voicePenalty
                  ? <p className="text-sm text-amber-700 text-center bg-amber-50 p-2 rounded-xl">Voice chat restricted</p>
                  : <p className="text-sm text-green-700 text-center bg-green-50 p-2 rounded-xl">No active restrictions</p>
                }
                <p className="text-xs text-gray-400 text-center mt-2">
                  5 strikes = voice restricted · 10 = all chat restricted · Expire after 30 days
                </p>
              </div>
            )}

            {/* Current Session */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
              <div className="flex items-center gap-2 mb-4">
                <Wifi className="w-5 h-5 text-green-500" />
                <h2 className="text-xl font-bold text-gray-900">Current Session</h2>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${accountData.currentSession.active ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`}></div>
                  <span className="text-gray-700">
                    {accountData.currentSession.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                
                {accountData.currentSession.active && (
                  <div className="bg-green-50 p-3 rounded-lg">
                    <p className="text-sm text-green-800">
                      <strong>Type:</strong> {accountData.currentSession.sessionType === 'voice' ? '🎤 Voice Call' : '💬 Text Chat'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* IP Information */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="w-5 h-5 text-gray-500" />
                <h2 className="text-xl font-bold text-gray-900">Connection Info</h2>
              </div>
              
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-gray-600 mb-1">Registration IP</p>
                  <p className="font-mono text-gray-800 bg-gray-50 p-2 rounded">
                    {accountData.ipInfo.registrationIp || 'N/A'}
                  </p>
                </div>
                
                <div>
                  <p className="text-gray-600 mb-1">Last Login IP</p>
                  <p className="font-mono text-gray-800 bg-gray-50 p-2 rounded">
                    {accountData.ipInfo.lastLoginIp || 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AccountView;
