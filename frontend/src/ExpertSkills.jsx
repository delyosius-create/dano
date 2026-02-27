import React, { useState } from 'react';
import { Sparkles, Award, Lightbulb } from 'lucide-react';

function ExpertSkills({ onComplete, onSkip }) {
  const [skills, setSkills] = useState({
    skill1: '',
    skill2: '',
    skill3: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    // At least one skill required
    if (!skills.skill1.trim() && !skills.skill2.trim() && !skills.skill3.trim()) {
      alert('Please enter at least one area of expertise');
      return;
    }
    onComplete(skills);
  };

  const examples = [
    'Civil War History', 'Car Mechanics', 'Cooking Italian Food',
    'Guitar Playing', 'Photography', 'Gardening',
    'Python Programming', 'Marketing Strategy', 'Fitness Training'
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center p-4">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Playfair+Display:wght@700&display=swap');
        * { font-family: 'Inter', sans-serif; }
        h1, h2, h3 { font-family: 'Playfair Display', serif; }
      `}</style>

      <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl p-10 w-full max-w-2xl border border-teal-100">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full mb-4 shadow-lg">
            <Sparkles className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            What Are You Expert At?
          </h2>
          <p className="text-gray-600 text-lg">
            Share your knowledge and connect with others seeking your expertise
          </p>
        </div>

        <div className="bg-teal-50 border-l-4 border-teal-400 p-4 mb-6 rounded">
          <div className="flex items-start gap-2">
            <Lightbulb className="w-5 h-5 text-teal-600 mt-0.5" />
            <div>
              <p className="font-semibold text-teal-800 mb-1">Share your unique skills!</p>
              <p className="text-sm text-teal-700">
                List up to 3 areas where you're knowledgeable. These help others find you when they need expertise.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
              <Award className="w-4 h-4 text-yellow-500" />
              Primary Expertise
            </label>
            <input
              type="text"
              value={skills.skill1}
              onChange={(e) => setSkills({ ...skills, skill1: e.target.value })}
              placeholder="e.g., Civil War History, Car Mechanics, Cooking..."
              className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300 text-lg"
              maxLength={50}
            />
            <p className="text-xs text-gray-500 mt-1">{skills.skill1.length}/50 characters</p>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
              <Award className="w-4 h-4 text-silver-500" />
              Secondary Expertise (Optional)
            </label>
            <input
              type="text"
              value={skills.skill2}
              onChange={(e) => setSkills({ ...skills, skill2: e.target.value })}
              placeholder="e.g., Photography, Python Programming..."
              className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300"
              maxLength={50}
            />
            <p className="text-xs text-gray-500 mt-1">{skills.skill2.length}/50 characters</p>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
              <Award className="w-4 h-4 text-bronze-500" />
              Tertiary Expertise (Optional)
            </label>
            <input
              type="text"
              value={skills.skill3}
              onChange={(e) => setSkills({ ...skills, skill3: e.target.value })}
              placeholder="e.g., Gardening, Guitar Playing..."
              className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-teal-100 focus:border-teal-400 outline-none transition-all duration-300"
              maxLength={50}
            />
            <p className="text-xs text-gray-500 mt-1">{skills.skill3.length}/50 characters</p>
          </div>

          <div className="bg-gray-50 p-4 rounded-xl">
            <p className="text-sm font-semibold text-gray-700 mb-2">💡 Examples:</p>
            <div className="flex flex-wrap gap-2">
              {examples.map((example, idx) => (
                <span key={idx} className="text-xs bg-white px-3 py-1 rounded-full border border-gray-200 text-gray-600">
                  {example}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded">
            <p className="text-sm text-yellow-800">
              <strong>Note:</strong> You can modify these skills up to 3 times. After that, modifications require a special unlock.
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onSkip}
              className="flex-1 px-6 py-4 border-2 border-gray-200 text-gray-700 rounded-2xl font-semibold hover:bg-gray-50 transition-all duration-200"
            >
              Skip for Now
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-4 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-2xl font-semibold hover:from-teal-600 hover:to-emerald-600 transition-all duration-300 shadow-lg hover:shadow-xl"
            >
              Continue
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ExpertSkills;
