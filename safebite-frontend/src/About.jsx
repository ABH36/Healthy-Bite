import React from 'react';
import { useNavigate } from 'react-router-dom';
// ✅ Using Lucide Icons to match HealthyBite Theme
import { 
    ArrowLeft, Scan, Server, ShieldCheck, AlertTriangle, 
    Skull, Database, FileText, Activity, Code, Zap, Heart 
} from 'lucide-react';

const About = () => {
  const navigate = useNavigate();

  // --- 🌳 HEALTHYBITE LOGIC TREE ---
  const flowNodes = [
      { id: 1, label: 'Scan Barcode', icon: Scan, color: 'bg-[#1DBF73]', connectTo: [2] },
      { id: 2, label: 'Fetch Ingredients', icon: Server, color: 'bg-blue-600', connectTo: [3] },
      { id: 3, label: 'AI Risk Analysis', icon: Activity, color: 'bg-purple-600', size: 'large', connectTo: [4, 5, 6] },
      { id: 4, label: 'Safe (Green)', icon: ShieldCheck, color: 'bg-green-500', connectTo: [7] },
      { id: 5, label: 'Moderate (Yellow)', icon: AlertTriangle, color: 'bg-yellow-500', connectTo: [7] },
      { id: 6, label: 'Toxic (Red)', icon: Skull, color: 'bg-red-600', connectTo: [7] },
      { id: 7, label: 'Generate Report', icon: FileText, color: 'bg-orange-500', size: 'large', connectTo: [8, 9] },
      { id: 8, label: 'Poison Library', icon: Database, color: 'bg-cyan-600', connectTo: [10] },
      { id: 9, label: 'User History', icon: Heart, color: 'bg-pink-600', connectTo: [10] },
      { id: 10, label: 'Eat Safe.', isLogo: true, color: 'bg-white', connectTo: [] },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0A] font-sans overflow-x-hidden text-gray-300 selection:bg-[#1DBF73] selection:text-black">
      
      {/* Premium Background Glow */}
      <div className="fixed top-0 left-0 w-full h-96 bg-gradient-to-b from-[#1DBF73]/10 to-transparent pointer-events-none"></div>
      
      {/* Header (Hyper Compact) */}
      <div className="sticky top-0 z-50 bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-white/5 px-4 py-3 flex items-center justify-between safe-top">
        <div className="flex items-center gap-4">
            <button 
            onClick={() => navigate('/')} 
            className="p-2.5 bg-white/5 text-white rounded-full hover:bg-white/10 transition-all border border-white/5 active:scale-95"
            >
            <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-black text-white tracking-tight">System Architecture</h2>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 pb-24">
        
        {/* Intro (Hyper Compact) */}
        <div className="text-center mb-8 mt-4 animate-fade-in-up">
            <h1 className="text-2xl font-black text-white mb-2 tracking-tighter">
                How It <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1DBF73] to-emerald-500">Works.</span>
            </h1>
            <p className="text-gray-500 max-w-xs mx-auto text-[11px] leading-relaxed">
                From a simple scan to a detailed health analysis. Follow the data flow.
            </p>
        </div>

        {/* 🌳 THE VISUAL TREE STRUCTURE (Hyper Compact) */}
        <div className="relative border-l-2 border-white/5 ml-4 pl-6 space-y-6">
            
            {flowNodes.map((node, index) => (
                <div 
                    key={node.id}
                    className="relative animate-fade-in-up"
                    style={{ animationDelay: `${index * 100}ms` }} // Staggered Animation Logic
                >
                    {/* Connection Line Node */}
                    <div className={`absolute -left-[31px] top-0 w-4 h-4 rounded-full border-2 border-[#0A0A0A] ${node.isLogo ? 'bg-white' : node.color} z-10`}></div>

                    {/* Content Card (Hyper Compact) */}
                    <div className={`
                        relative p-3 rounded-xl border border-white/5 bg-[#121212]
                        hover:border-[#1DBF73]/30 transition-all group cursor-default
                        hover:bg-white/5 duration-300
                        ${node.size === 'large' ? 'bg-white/5 border-white/10 py-5' : ''}
                    `}>
                        <div className="flex items-center gap-3">
                            {/* Icon */}
                            <div className={`p-2.5 rounded-lg ${node.isLogo ? 'bg-transparent' : 'bg-black/40 border border-white/5'} text-white`}>
                                {node.isLogo ? (
                                    <img src="/logo.png" alt="Logo" className="w-8 h-8 object-contain" />
                                ) : (
                                    <node.icon className={`text-white ${node.size === 'large' ? 'w-5 h-5' : 'w-4 h-4'}`} />
                                )}
                            </div>
                            
                            {/* Text */}
                            <div>
                                <h3 className={`font-black text-white ${node.size === 'large' ? 'text-lg' : 'text-sm'} tracking-tight`}>
                                    {node.label}
                                </h3>
                                {node.size === 'large' && <p className="text-[#1DBF73] text-[8px] font-black uppercase tracking-widest mt-0.5">Core</p>}
                            </div>
                        </div>

                        {/* Connector Visuals (Decorations) */}
                        {node.connectTo.length > 1 && (
                            <div className="absolute -bottom-6 left-9 w-0.5 h-6 bg-gradient-to-b from-white/10 to-transparent"></div>
                        )}
                    </div>
                </div>
            ))}

        </div>

        {/* 👨‍💻 DEVELOPER SECTION (Hyper Compact) */}
        <div className="mt-16 relative group animate-fade-in-up">
            <div className="bg-[#121212] border border-white/5 rounded-xl p-6 relative overflow-hidden">

                 
                 {/* Background Tech Pattern */}
                 <div className="absolute right-0 top-0 opacity-5">
                     <Code className="w-64 h-64 -mr-16 -mt-16 transform rotate-12 text-white" />
                 </div>

                 <div className="relative z-10 flex items-center gap-6">
                     
                     {/* Photo Frame */}
                     <div className="shrink-0">
                          <div className="w-20 h-20 rounded-full p-0.5 bg-gradient-to-tr from-[#1DBF73] to-emerald-600">
                             <img 
                                src="/developer.jpg" 
                                onError={(e) => {
                                    e.target.onerror = null; 
                                    e.target.src="https://api.dicebear.com/7.x/avataaars/svg?seed=Abhishek"; 
                                }}
                                alt="Abhishek Jain" 
                                className="w-full h-full rounded-full object-cover border-2 border-[#0a0a0a] bg-gray-800"
                             />
                          </div>
                     </div>

                     <div>
                         <h3 className="text-[8px] font-black text-[#1DBF73] tracking-widest uppercase mb-1 flex items-center gap-1.5">
                            <Zap size={10} fill="currentColor" /> Architect
                         </h3>
                         <h2 className="text-xl font-black text-white mb-2">Abhishek Jain</h2>
                         <p className="text-gray-500 text-[10px] leading-relaxed font-medium">
                            Building the digital shield for your health. "HealthyBite is your guardian."
                         </p>
                         
                         <div className="flex gap-2 mt-3 flex-wrap">
                            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/5 text-[8px] font-black text-gray-400">React</span>
                            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/5 text-[8px] font-black text-gray-400">Node.js</span>
                         </div>
                     </div>
                 </div>
            </div>
        </div>

        <div className="text-center text-gray-600 text-[10px] uppercase tracking-[0.2em] mt-16 font-bold">
           v2.0 • System Operational • Made in India
        </div>

      </div>
    </div>
  );
};

export default About;