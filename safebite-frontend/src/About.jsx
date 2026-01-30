import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

// ✅ Using Lucide Icons to match HealthyBite Theme
import { 
    ArrowLeft, Scan, Server, ShieldCheck, AlertTriangle, 
    Skull, Database, FileText, Activity, Code, Zap, Heart 
} from 'lucide-react';

const About = () => {
  const navigate = useNavigate();

  // --- 🌳 HEALTHYBITE LOGIC TREE ---
  const flowNodes = [
      // Step 1: Input
      { id: 1, label: 'Scan Barcode', icon: Scan, color: 'bg-[#1DBF73]', connectTo: [2] },
      
      // Step 2: Processing
      { id: 2, label: 'Fetch Ingredients', icon: Server, color: 'bg-blue-600', connectTo: [3] },
      
      // Step 3: The Brain (Branching)
      { id: 3, label: 'AI Risk Analysis', icon: Activity, color: 'bg-purple-600', size: 'large', connectTo: [4, 5, 6] },
      
      // Branches (The 3 States)
      { id: 4, label: 'Safe (Green)', icon: ShieldCheck, color: 'bg-green-500', connectTo: [7] },
      { id: 5, label: 'Moderate (Yellow)', icon: AlertTriangle, color: 'bg-yellow-500', connectTo: [7] },
      { id: 6, label: 'Toxic (Red)', icon: Skull, color: 'bg-red-600', connectTo: [7] },

      // Step 4: Output
      { id: 7, label: 'Generate Report', icon: FileText, color: 'bg-orange-500', size: 'large', connectTo: [8, 9] },

      // Step 5: Features
      { id: 8, label: 'Poison Library', icon: Database, color: 'bg-cyan-600', connectTo: [10] },
      { id: 9, label: 'User History', icon: Heart, color: 'bg-pink-600', connectTo: [10] },

      // The Leaf Node (Logo)
      { id: 10, label: 'Eat Safe.', isLogo: true, color: 'bg-white', connectTo: [] },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0A] font-sans overflow-x-hidden text-gray-300 selection:bg-[#1DBF73] selection:text-black">
      
      {/* Premium Background Glow */}
      <div className="fixed top-0 left-0 w-full h-96 bg-gradient-to-b from-[#1DBF73]/10 to-transparent pointer-events-none"></div>
      
      {/* Header */}
      <div className="sticky top-0 z-50 bg-[#0A0A0A]/80 backdrop-blur-xl border-b border-white/5 px-6 py-4 flex items-center justify-between safe-top">
        <div className="flex items-center gap-4">
            <button 
            onClick={() => navigate('/')} 
            className="p-2.5 bg-white/5 text-white rounded-full hover:bg-white/10 transition-all border border-white/5"
            >
            <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-black text-white tracking-tight">System Architecture</h2>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-6 pb-32">
        
        {/* Intro */}
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-16 mt-8"
        >
            <h1 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tighter">
                How It <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1DBF73] to-emerald-500">Works.</span>
            </h1>
            <p className="text-gray-400 max-w-lg mx-auto text-sm md:text-base leading-relaxed">
                From a simple scan to a detailed health analysis. Follow the data flow to see how we protect you from hidden toxins.
            </p>
        </motion.div>

        {/* 🌳 THE VISUAL TREE STRUCTURE */}
        <div className="relative border-l-2 border-white/10 ml-4 md:ml-10 pl-8 md:pl-12 space-y-12">
            
            {flowNodes.map((node, index) => (
                <motion.div 
                    key={node.id}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    className="relative"
                >
                    {/* Connection Line Node */}
                    <div className={`absolute -left-[41px] md:-left-[59px] top-0 w-6 h-6 rounded-full border-4 border-[#0A0A0A] ${node.isLogo ? 'bg-white' : node.color} shadow-[0_0_15px_rgba(29,191,115,0.2)] z-10`}></div>

                    {/* Content Card */}
                    <div className={`
                        relative p-5 rounded-2xl border border-white/5 bg-[#121212] backdrop-blur-sm
                        hover:border-[#1DBF73]/30 transition-all group cursor-default shadow-lg
                        ${node.size === 'large' ? 'bg-white/5 border-white/10 py-8' : ''}
                    `}>
                        <div className="flex items-center gap-5">
                            {/* Icon */}
                            <div className={`p-3.5 rounded-xl ${node.isLogo ? 'bg-transparent' : 'bg-black/40 border border-white/5'} text-white`}>
                                {node.isLogo ? (
                                    <img src="/logo.png" alt="Logo" className="w-12 h-12 object-contain drop-shadow-[0_0_20px_rgba(29,191,115,0.6)]" />
                                ) : (
                                    <node.icon className={`text-white ${node.size === 'large' ? 'w-8 h-8' : 'w-6 h-6'}`} />
                                )}
                            </div>
                            
                            {/* Text */}
                            <div>
                                <h3 className={`font-bold text-white ${node.size === 'large' ? 'text-2xl' : 'text-lg'}`}>
                                    {node.label}
                                </h3>
                                {node.size === 'large' && <p className="text-[#1DBF73] text-[10px] font-bold uppercase tracking-widest mt-1">Core Processing</p>}
                            </div>
                        </div>

                        {/* Connector Visuals (Decorations) */}
                        {node.connectTo.length > 1 && (
                            <div className="absolute -bottom-6 left-9 w-0.5 h-6 bg-gradient-to-b from-white/10 to-transparent"></div>
                        )}
                    </div>
                </motion.div>
            ))}

        </div>

        {/* 👨‍💻 DEVELOPER SECTION (Abhishek Jain) */}
        <motion.div 
             initial={{ opacity: 0, y: 30 }}
             whileInView={{ opacity: 1, y: 0 }}
             viewport={{ once: true }}
             className="mt-32 relative group"
        >
            <div className="absolute inset-0 bg-gradient-to-r from-[#1DBF73] to-emerald-700 rounded-[2rem] blur-3xl opacity-10 group-hover:opacity-20 transition-opacity duration-700"></div>
            
            <div className="bg-[#121212] border border-white/10 rounded-[2rem] p-8 md:p-12 relative overflow-hidden shadow-2xl">
                 
                 {/* Background Tech Pattern */}
                 <div className="absolute right-0 top-0 opacity-5">
                     <Code className="w-64 h-64 -mr-16 -mt-16 transform rotate-12 text-white" />
                 </div>

                 <div className="relative z-10 md:flex items-center gap-8">
                     
                     {/* Photo Frame */}
                     <div className="mb-6 md:mb-0 shrink-0 flex justify-center md:justify-start">
                          <div className="w-32 h-32 md:w-40 md:h-40 rounded-full p-1 bg-gradient-to-tr from-[#1DBF73] to-emerald-600 shadow-[0_0_30px_rgba(29,191,115,0.4)]">
                             {/* ✅ User Image Placeholder */}
                             <img 
                                src="/developer.jpg" 
                                onError={(e) => {
                                    e.target.onerror = null; 
                                    e.target.src="https://api.dicebear.com/7.x/avataaars/svg?seed=Abhishek"; // Fallback
                                }}
                                alt="Abhishek Jain" 
                                className="w-full h-full rounded-full object-cover border-4 border-[#0a0a0a] bg-gray-800"
                             />
                          </div>
                     </div>

                     <div className="text-center md:text-left">
                         <h3 className="text-xs font-bold text-[#1DBF73] tracking-[0.2em] uppercase mb-2 flex items-center justify-center md:justify-start gap-2">
                            <Zap size={14} fill="currentColor" /> Architect & Founder
                         </h3>
                         <h2 className="text-3xl font-black text-white mb-4">Abhishek Jain</h2>
                         <p className="text-gray-400 leading-relaxed text-sm md:text-base font-medium">
                             Building the digital shield for your health. 
                             <br className="hidden md:block"/>
                             "HealthyBite isn't just an app; it's the guardian I wish I had before buying packaged food."
                         </p>
                         
                         <div className="flex gap-3 mt-6 justify-center md:justify-start flex-wrap">
                            <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-gray-300">React</span>
                            <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-gray-300">Node.js</span>
                            <span className="px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-gray-300">AI</span>
                         </div>
                     </div>
                 </div>
            </div>
        </motion.div>

        <div className="text-center text-gray-600 text-[10px] uppercase tracking-[0.2em] mt-16 font-bold">
           v2.0 • System Operational • Made in India
        </div>

      </div>
    </div>
  );
};

export default About;