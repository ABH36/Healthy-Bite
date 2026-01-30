import React from 'react';

const SplashScreen = () => {
  return (
    // 🌑 BACKGROUND: Deep Matte Black with a subtle radial gradient feel
    <div className="fixed inset-0 z-[100] bg-[#0A0A0A] flex flex-col items-center justify-center overflow-hidden">

      {/* 🔦 SPOTLIGHT EFFECT: A subtle emerald glow behind the logo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#1DBF73] opacity-[0.08] blur-[120px] rounded-full pointer-events-none animate-pulse"></div>

      {/* LOGO CONTAINER */}
      <div className="relative z-10 flex flex-col items-center">
        
        {/* Logo Image */}
        <div className="relative w-36 h-36 sm:w-44 sm:h-44 mb-8 animate-bounce-slow">
          {/* Inner Glow for Glass Effect */}
          <div className="absolute inset-0 bg-emerald-500/20 blur-2xl rounded-full scale-75"></div>

          <img
            src="/logo.png"
            alt="HealthyBite Logo"
            className="w-full h-full object-contain relative z-10 drop-shadow-[0_10px_30px_rgba(29,191,115,0.3)]"
          />
        </div>

        {/* Brand Text */}
        <div className="text-center animate-fade-in-up">
          <h1 className="text-5xl sm:text-6xl font-black text-white tracking-tighter">
            Healthy<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1DBF73] to-[#059669]">Bite</span>
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm tracking-[0.3em] mt-3 uppercase font-medium">
            Food Safety Guardian
          </p>
        </div>
      </div>

      {/* LOADING BAR (Sleek & Thin) */}
      <div className="absolute bottom-24 w-32 h-1 bg-gray-800 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[#1DBF73] to-[#059669] w-full rounded-full animate-[loading_1.5s_ease-in-out_infinite] origin-left"></div>
      </div>

      {/* FOOTER */}
      <div className="absolute bottom-8 text-[10px] font-bold text-gray-600 uppercase tracking-widest flex items-center gap-1.5">
        <span>Made for India</span> 🇮🇳
      </div>

      {/* CUSTOM ANIMATION FOR LOADER */}
      <style>{`
        @keyframes loading {
          0% { transform: scaleX(0); }
          50% { transform: scaleX(1); }
          100% { transform: scaleX(0); transform-origin: right; }
        }
      `}</style>
    </div>
  );
};

export default SplashScreen;