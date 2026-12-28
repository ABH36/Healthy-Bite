import React from 'react';

const SplashScreen = () => (
    <div className="fixed inset-0 z-[100] bg-[#0A0A0A] flex flex-col items-center justify-center">
        <img src="/pwa-192x192.png" alt="" className="w-32 h-32 object-contain" />
        <p className="text-4xl font-black text-white mt-6">Healthy<span className="text-[#1DBF73]">Bite</span></p>
    </div>
);

export default SplashScreen;
