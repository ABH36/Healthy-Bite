import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  return (
    // 🌑 PREMIUM DARK BACKGROUND
    <div className="min-h-screen bg-[#0A0A0A] p-4 safe-top relative overflow-hidden">
      
      {/* Background Ambient Glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-[#1DBF73]/5 blur-[100px] rounded-full pointer-events-none"></div>

      {/* Back Button (Hyper Compact) */}
      <button 
        onClick={() => navigate(-1)} 
        className="mb-4 flex items-center gap-1.5 text-white text-xs font-black bg-white/5 border border-white/5 px-4 py-2 rounded-lg active:scale-95 relative z-10"
      >
        <ArrowLeft size={16} /> Back
      </button>

      {/* Main Content Card (Hyper Compact) */}
      <div className="bg-[#121212] rounded-xl p-5 shadow-2xl border border-white/5 relative z-10">
        
        {/* Header */}
        <div className="flex items-center gap-3 mb-5 border-b border-white/5 pb-4">
            <div className="bg-[#1DBF73]/10 p-2.5 rounded-xl text-[#1DBF73] border border-[#1DBF73]/10">
                <ShieldCheck size={24} />
            </div>
            <div>
                <h1 className="text-xl font-black text-white tracking-tighter">Privacy Policy</h1>
                <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest mt-0.5">Updated: Dec 2025</p>
            </div>
        </div>
        
        {/* Content (Hyper Compact) */}
        <div className="space-y-5 text-[11px] text-gray-500 leading-relaxed font-medium">
          <section>
            <h2 className="font-black text-[#1DBF73] text-[10px] uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                <span className="w-1 h-1 bg-[#1DBF73] rounded-full"></span> 1. Introduction
            </h2>
            <p>Welcome to HealthyBite. We are committed to protecting your personal information and your right to privacy.</p>
          </section>

          <section>
            <h2 className="font-black text-[#1DBF73] text-[10px] uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                <span className="w-1 h-1 bg-[#1DBF73] rounded-full"></span> 2. Information We Collect
            </h2>
            <p className="mb-1.5">Minimal data for efficiency:</p>
            <ul className="list-disc pl-4 space-y-1 text-gray-400">
                <li><span className="text-white font-bold">Device ID:</span> Local scan history.</li>
                <li><span className="text-white font-bold">Camera:</span> Barcode scanning only.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-black text-[#1DBF73] text-[10px] uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                <span className="w-1 h-1 bg-[#1DBF73] rounded-full"></span> 3. Usage
            </h2>
            <p>We <span className="text-white font-bold">do not sell</span> your data to third parties.</p>
          </section>

          <section>
            <h2 className="font-black text-[#1DBF73] text-[10px] uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                <span className="w-1 h-1 bg-[#1DBF73] rounded-full"></span> 4. Contact
            </h2>
            <p>Questions? Email: <a href="mailto:support@healthybite.in" className="text-white underline transition-colors">support@healthybite.in</a></p>
          </section>
        </div>

        {/* Footer Note */}
        <div className="mt-6 pt-4 border-t border-white/5 text-center">
             <p className="text-[9px] text-gray-700 uppercase tracking-widest font-black">© 2025 SafeBite Inc.</p>
        </div>

      </div>
    </div>
  );
};

export default PrivacyPolicy;