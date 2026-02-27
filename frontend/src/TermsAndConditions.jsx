import React from 'react';
import { AlertTriangle } from 'lucide-react';

function TermsAndConditions({ onAccept, onDecline }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-3xl border border-teal-100 max-h-[90vh] flex flex-col">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Terms & Conditions</h2>
            <p className="text-sm text-gray-600">Please read carefully before continuing</p>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 mb-6 prose prose-sm max-w-none">
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
            <p className="font-semibold text-yellow-800">⚠️ IMPORTANT: You must be 18+ to use this service</p>
          </div>

          <h3 className="font-bold text-lg mt-4">1. Acceptance of Terms</h3>
          <p>
            By downloading, installing, or using the app "Unscripted" ("Service"), you agree to be bound by these Terms and Conditions ("Terms"). 
            If you do not agree to these Terms, including the mandatory age requirement and the complete waiver of privacy, you must delete the app immediately.
          </p>

          <h3 className="font-bold text-lg mt-4">2. Age Requirement (Strict 18+)</h3>
          <p>
            You must be at least 18 years of age to access or use Unscripted. By creating an account or using the Service, you represent and warrant that you are 18 years of age or older. 
            We reserve the right to request proof of age at any stage and to block users who are unable to provide such proof.
          </p>

          <h3 className="font-bold text-lg mt-4">3. No Corporate Affiliation</h3>
          <p>
            This Service is provided by an independent developer/operator ("Operator") and is not affiliated with any corporation or registered business entity at this time.
          </p>

          <h3 className="font-bold text-lg mt-4">4. User Conduct</h3>
          <p>You agree that you will not use the Service to:</p>
          <ul className="list-disc pl-6">
            <li>Violate any applicable federal, state, local, or international law.</li>
            <li>Harass, abuse, defame, or threaten other users.</li>
            <li>Post content that is illegal, obscene, or promotes violence.</li>
            <li>Attempt to reverse engineer or disrupt the Service's infrastructure.</li>
          </ul>

          <h3 className="font-bold text-lg mt-4">5. User Content & License</h3>
          <p>
            <strong>Ownership:</strong> You retain ownership of the content you post.
          </p>
          <p>
            <strong>License:</strong> By posting content to Unscripted, you grant the Operator a non-exclusive, worldwide, royalty-free, perpetual, 
            and irrevocable license to use, display, reproduce, modify, and distribute your content in connection with the Service.
          </p>

          <h3 className="font-bold text-lg mt-4">6. Disclaimer of Warranties</h3>
          <p>
            The Service is provided on an "AS IS" and "AS AVAILABLE" basis. The Operator makes no warranties, expressed or implied, 
            regarding the reliability, accuracy, or availability of the Service.
          </p>

          <h3 className="font-bold text-lg mt-4">7. Limitation of Liability</h3>
          <p>
            To the fullest extent permitted by law, the Operator shall not be liable for any indirect, incidental, special, consequential, 
            or punitive damages, including loss of profits or data, arising out of your use of the Service.
          </p>

          <h3 className="font-bold text-lg mt-4">8. Governing Law</h3>
          <p>
            These Terms shall be governed by the laws of the United States, without regard to its conflict of law provisions.
          </p>
        </div>

        <div className="flex gap-3 pt-4 border-t">
          <button
            onClick={onDecline}
            className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
          >
            Decline
          </button>
          <button
            onClick={onAccept}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-xl font-semibold hover:from-teal-600 hover:to-emerald-600 transition-colors shadow-lg"
          >
            I Accept
          </button>
        </div>
      </div>
    </div>
  );
}

export default TermsAndConditions;
