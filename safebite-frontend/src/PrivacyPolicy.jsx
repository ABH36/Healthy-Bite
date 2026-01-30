import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  return (
    // 🌑 PREMIUM DARK BACKGROUND
    <div className="min-h-screen bg-[#0A0A0A] p-6 safe-top relative overflow-hidden">
      
      {/* Background Ambient Glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-[#1DBF73]/5 blur-[100px] rounded-full pointer-events-none"></div>

      {/* Back Button (Dark Glass) */}
      <button 
        onClick={() => navigate(-1)} 
        className="mb-8 flex items-center gap-2 text-white font-bold bg-white/5 border border-white/10 px-5 py-2.5 rounded-full shadow-lg hover:bg-white/10 transition-all active:scale-95 backdrop-blur-md relative z-10"
      >
        <ArrowLeft size={20} /> Back
      </button>

      {/* Main Content Card */}
      <div className="bg-[#121212] rounded-[2rem] p-8 shadow-2xl border border-white/5 relative z-10">
        
        {/* Header */}
        <div className="flex items-center gap-4 mb-8 border-b border-white/5 pb-6">
            <div className="bg-[#1DBF73]/10 p-3.5 rounded-2xl text-[#1DBF73] border border-[#1DBF73]/20">
                <ShieldCheck size={32} />
            </div>
            <div>
                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Privacy Policy</h1>
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.2em] mt-1">Last Updated: Dec 2025</p>
            </div>
        </div>
        
        {/* Content */}
        <div className="space-y-8 text-sm text-gray-400 leading-relaxed font-medium">
          <section>
            <h2 className="font-bold text-[#1DBF73] text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#1DBF73] rounded-full"></span> 1. Introduction
            </h2>
            <p>Welcome to HealthyBite. We are committed to protecting your personal information and your right to privacy. Your trust is our top priority.</p>
          </section>

          <section>
            <h2 className="font-bold text-[#1DBF73] text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#1DBF73] rounded-full"></span> 2. Information We Collect
            </h2>
            <p className="mb-2">We collect minimal data necessary for the app to function efficiently:</p>
            <ul className="list-disc pl-5 space-y-2 text-gray-300">
                <li><span className="text-white font-bold">Device ID:</span> Used solely for saving your scan history locally on your device.</li>
                <li><span className="text-white font-bold">Camera Access:</span> Strictly used for scanning barcodes to fetch product data. We do not record video.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-bold text-[#1DBF73] text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#1DBF73] rounded-full"></span> 3. How We Use Your Data
            </h2>
            <p>Your data is used solely to provide food safety analysis. We <span className="text-white font-bold">do not sell or share</span> your personal data with third parties, advertisers, or external organizations.</p>
          </section>

          <section>
            <h2 className="font-bold text-[#1DBF73] text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-[#1DBF73] rounded-full"></span> 4. Contact Us
            </h2>
            <p>If you have any questions regarding your privacy, please contact our support team at <a href="mailto:support@healthybite.in" className="text-white hover:text-[#1DBF73] underline decoration-dotted transition-colors">support@healthybite.in</a></p>
          </section>
        </div>

        {/* Footer Note */}
        <div className="mt-10 pt-6 border-t border-white/5 text-center">
             <p className="text-[10px] text-gray-600 uppercase tracking-widest">© 2025 HealthyBite Inc.</p>
        </div>

      </div>
    </div>
  );
};

export default PrivacyPolicy;