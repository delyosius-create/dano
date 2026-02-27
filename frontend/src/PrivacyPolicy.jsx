import React from 'react';
import { AlertTriangle, Eye } from 'lucide-react';

function PrivacyPolicy({ onAccept, onDecline }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-3xl border-4 border-red-500 max-h-[90vh] flex flex-col">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center animate-pulse">
            <Eye className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-red-600">Privacy Policy - READ CAREFULLY</h2>
            <p className="text-sm text-gray-600">NO EXPECTATION OF PRIVACY</p>
          </div>
        </div>

        <div className="bg-red-100 border-4 border-red-500 p-6 mb-6 rounded-xl">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-8 h-8 text-red-600 flex-shrink-0 mt-1" />
            <div>
              <p className="font-bold text-red-800 text-lg mb-2">
                ⚠️ WARNING: THIS SERVICE HAS NO PRIVACY PROTECTIONS
              </p>
              <p className="text-red-700 font-semibold">
                You have ZERO expectation of privacy. Everything you do, say, or share can be monitored, recorded, and made public.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 mb-6 prose prose-sm max-w-none">
          <h3 className="font-bold text-lg mt-4">1. Introduction</h3>
          <p>
            This Privacy Policy governs your use of Unscripted. Unlike standard applications, this Service operates on a principle of 
            <strong className="text-red-600"> total transparency and zero confidentiality</strong>.
          </p>

          <h3 className="font-bold text-lg mt-4">2. No Expectation of Privacy</h3>
          <p>
            By using Unscripted, you acknowledge and agree that you have <strong className="text-red-600">no expectation of privacy</strong> regarding 
            any information you submit, transmit, or store on the Service.
          </p>
          <ul className="list-disc pl-6">
            <li>
              <strong>Public Nature:</strong> Treat all interactions, messages, uploads, and metadata as if they are being posted on a public billboard.
            </li>
            <li>
              <strong>Monitoring:</strong> The Operator reserves the right to monitor, review, record, and disclose all content and communications 
              passing through the Service at any time, for any reason, without further notice to you.
            </li>
          </ul>

          <h3 className="font-bold text-lg mt-4">3. Information We Collect</h3>
          <p>We collect everything you provide or generate, including but not limited to:</p>
          <ul className="list-disc pl-6">
            <li><strong>Personal Information:</strong> Name, email, phone number, IP addresses, and location data.</li>
            <li><strong>Communications:</strong> The full content of all chats, messages, voice notes, and video calls.</li>
            <li><strong>Usage Data:</strong> Device logs, IP addresses, browsing history within the app, and session data.</li>
            <li><strong>Expert Skills:</strong> Any skills or expertise you claim to have.</li>
          </ul>

          <h3 className="font-bold text-lg mt-4">4. How We Use Your Information</h3>
          <p className="text-red-700 font-semibold">
            Since there is no privacy restriction, your information may be:
          </p>
          <ul className="list-disc pl-6">
            <li>Used for any purpose by the Operator.</li>
            <li>Shared with third parties without restriction.</li>
            <li>Published publicly or accessible by other users.</li>
            <li>Stored indefinitely without deletion rights.</li>
          </ul>

          <h3 className="font-bold text-lg mt-4">5. Security Disclaimer</h3>
          <p>
            We do not guarantee the security of your data. Because this Service operates without privacy barriers, we do not employ 
            standard encryption or security measures intended to keep data confidential. 
            <strong className="text-red-600"> You transmit information entirely at your own risk.</strong>
          </p>

          <h3 className="font-bold text-lg mt-4">6. Your Acknowledgment</h3>
          <p className="font-semibold">
            By clicking "I Understand and Accept," you confirm that:
          </p>
          <ul className="list-disc pl-6 text-gray-700">
            <li>You are 18 years of age or older</li>
            <li>You understand there is NO PRIVACY on this platform</li>
            <li>You accept that all your data can be monitored, recorded, and shared</li>
            <li>You use this service entirely at your own risk</li>
          </ul>
        </div>

        <div className="flex gap-3 pt-4 border-t-4 border-red-500">
          <button
            onClick={onDecline}
            className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
          >
            I Do Not Accept
          </button>
          <button
            onClick={onAccept}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-xl font-semibold hover:from-red-600 hover:to-orange-600 transition-colors shadow-lg"
          >
            I Understand and Accept
          </button>
        </div>
      </div>
    </div>
  );
}

export default PrivacyPolicy;
