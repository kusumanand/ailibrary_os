'use client';

import { useState, useEffect } from 'react';
import {
  BookOpen, BookMarked, ShoppingBag, Building2,
  BarChart3, Radio, ArrowLeftRight, Users, Cpu,
  CheckCircle2, Sparkles, Zap
} from 'lucide-react';

const ecosystemNodes = [
  { id: 'catalog', name: 'Book Catalog', icon: BookOpen, angle: 270, desc: 'Hierarchical taxonomy, ISBN auto-enrichment, copy tracking and condition monitoring.' },
  { id: 'ai-engine', name: 'AI Engine', icon: Cpu, angle: 310, desc: 'Neural recommendations, semantic vector search, anomaly detection and smart procurement forecasts.' },
  { id: 'members', name: 'Members', icon: Users, angle: 350, desc: 'Multi-tier membership profiles, RFID smart cards, QR digital passes and reading habits.' },
  { id: 'circulation', name: 'Circulation', icon: ArrowLeftRight, angle: 30, desc: 'Rapid self-service checkout, automated renewal rules, reservation queues and fine calculators.' },
  { id: 'rfid', name: 'RFID & Inventory', icon: Radio, angle: 70, desc: 'Real-time shelf inventory scans, misplacement alerts, and anti-theft gate integrations.' },
  { id: 'analytics', name: 'Analytics & Reports', icon: BarChart3, angle: 110, desc: 'Live circulation telemetry, dead-stock identification, branch utilization and ROI metrics.' },
  { id: 'multibranch', name: 'Multi-Branch', icon: Building2, angle: 150, desc: 'Inter-library branch transfers, centralized tenant control, and cross-branch inventory search.' },
  { id: 'procurement', name: 'Procurement & ERP', icon: ShoppingBag, angle: 190, desc: 'Vendor management, purchase requisition workflows, budget tracking and invoice reconciliation.' },
  { id: 'digital', name: 'Digital Library', icon: BookMarked, angle: 230, desc: 'E-books, DRM-protected audiobooks, academic research papers and institutional archives.' },
];

export default function ConnectedEcosystem() {
  const [selectedNode, setSelectedNode] = useState(ecosystemNodes[0]);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Slow orbital rotation effect
  useEffect(() => {
    const interval = setInterval(() => {
      setRotationAngle((prev) => (prev + 0.15) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const activeNode = hoveredNode || selectedNode;

  return (
    <section className="relative z-10 py-16 sm:py-24 lg:py-28 px-4 sm:px-6 lg:px-8 bg-transparent overflow-hidden transition-colors duration-200">
      {/* Background ambient lighting - Ultra Subtle */}
      <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-indigo-500/5 dark:bg-indigo-600/10 rounded-full blur-[140px] sm:blur-[180px] pointer-events-none opacity-30" />
      <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-[300px] sm:w-[400px] h-[300px] sm:h-[400px] bg-cyan-500/5 dark:bg-cyan-600/5 rounded-full blur-[120px] sm:blur-[160px] pointer-events-none opacity-20" />

      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Heading */}
          <div className="lg:col-span-4 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
              <Zap size={13} className="text-purple-600 dark:text-cyan-400 animate-pulse" />
              Unified Operating Core
            </div>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
              One Library.<br />
              <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">
                Everything Connected.
              </span>
            </h2>
            <p className="mt-3 sm:mt-4 text-slate-600 dark:text-slate-300 text-xs sm:text-base leading-relaxed font-normal">
              A unified operating system for the entire library ecosystem. Break down operational silos and connect cataloging, circulation, members, RFID gates, and multi-branch logistics seamlessly into one real-time neural hub.
            </p>

            {/* Active Node Detail Card */}
            <div className="mt-6 sm:mt-8 p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white/90 dark:bg-[#0c1328]/85 border border-slate-200 dark:border-white/10 backdrop-blur-xl shadow-lg sm:shadow-xl shadow-purple-500/5 dark:shadow-none">
              <div className="flex items-center gap-2.5 sm:gap-3 mb-2 sm:mb-2.5">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-600 to-cyan-400 flex items-center justify-center text-white shadow-md shadow-purple-500/20 shrink-0">
                  <activeNode.icon size={18} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">{activeNode.name}</h4>
                  <span className="text-[9px] sm:text-[10px] text-purple-600 dark:text-cyan-400 font-bold uppercase tracking-wider font-mono">Live Module Sync Active</span>
                </div>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                {activeNode.desc}
              </p>
            </div>
          </div>

          {/* Center Column: Interactive Circular Orbit Hub */}
          <div className="lg:col-span-5 relative flex items-center justify-center min-h-[340px] sm:min-h-[460px] lg:min-h-[500px]">
            {/* Outer Orbit Rings */}
            <div className="absolute w-[240px] h-[240px] sm:w-[420px] sm:h-[420px] rounded-full border border-slate-300/60 dark:border-white/10 animate-spin" style={{ animationDuration: '60s' }} />
            <div className="absolute w-[170px] h-[170px] sm:w-[300px] sm:h-[300px] rounded-full border border-dashed border-purple-300/50 dark:border-purple-500/25 animate-spin" style={{ animationDuration: '40s', animationDirection: 'reverse' }} />
            <div className="absolute w-[120px] h-[120px] sm:w-[200px] sm:h-[200px] rounded-full bg-purple-500/5 dark:bg-purple-900/10 blur-xl" />

            {/* Central Glowing LIBRARICORE Core */}
            <div className="relative z-20 w-20 h-20 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-indigo-600 via-purple-600 to-cyan-500 p-0.5 sm:p-1 shadow-[0_0_24px_rgba(147,51,234,0.2)] flex items-center justify-center animate-pulse">
              <div className="w-full h-full rounded-full bg-white dark:bg-[#070b18] flex flex-col items-center justify-center text-center p-1 sm:p-2 shadow-inner">
                <Sparkles size={14} className="sm:hidden text-purple-600 dark:text-cyan-400 mb-0.5" />
                <Sparkles size={18} className="hidden sm:block text-purple-600 dark:text-cyan-400 mb-1" />
                <span className="text-[8.5px] sm:text-[11px] font-black uppercase tracking-wider text-slate-900 dark:text-white leading-tight">
                  LIBRARI<br /><span className="text-purple-600 dark:text-cyan-400">CORE</span>
                </span>
                <span className="text-[6.5px] sm:text-[8px] text-purple-600 dark:text-cyan-400 font-mono font-bold mt-0.5">HUB</span>
              </div>
            </div>

            {/* Orbiting Module Nodes */}
            {ecosystemNodes.map((node) => {
              const currentAngle = (node.angle + rotationAngle) * (Math.PI / 180);
              const radius = isMobile ? 108 : 165; // px radius adapted for viewport
              const x = Math.cos(currentAngle) * radius;
              const y = Math.sin(currentAngle) * radius;
              const isSelected = activeNode.id === node.id;
              const Icon = node.icon;

              return (
                <div
                  key={node.id}
                  style={{
                    transform: `translate(${x}px, ${y}px)`,
                  }}
                  onMouseEnter={() => setHoveredNode(node)}
                  onMouseLeave={() => setHoveredNode(null)}
                  onClick={() => setSelectedNode(node)}
                  className={`absolute z-30 flex items-center gap-2 group cursor-pointer transition-transform duration-200 ${
                    isSelected ? 'scale-115 sm:scale-125 z-40' : 'hover:scale-110'
                  }`}
                >
                  <div
                    className={`w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center border transition-all duration-300 ${
                      isSelected
                        ? 'bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 text-white border-white shadow-[0_0_20px_rgba(147,51,234,0.5)]'
                        : 'bg-white dark:bg-[#0c1328]/90 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 group-hover:border-purple-400 group-hover:text-purple-600 dark:group-hover:text-cyan-300 shadow-md'
                    }`}
                  >
                    <Icon size={isMobile ? 14 : 18} />
                  </div>
                  <span className={`hidden sm:inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md whitespace-nowrap backdrop-blur-md transition-all ${
                    isSelected
                      ? 'bg-purple-600 dark:bg-cyan-500/90 text-white shadow-md'
                      : 'bg-white/95 dark:bg-[#0c1328]/90 text-slate-800 dark:text-slate-300 border border-slate-200 dark:border-white/10 shadow-sm group-hover:text-purple-600 dark:group-hover:text-cyan-300'
                  }`}>
                    {node.name}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Right Column: Platform Capabilities Card */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 backdrop-blur-xl p-5 sm:p-8 shadow-xl shadow-purple-500/5 dark:shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

              <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                All your modules.<br />
                <span className="bg-gradient-to-r from-purple-600 to-cyan-500 dark:from-purple-400 dark:to-cyan-400 bg-clip-text text-transparent">One unified platform.</span>
              </h3>
              <p className="mt-1.5 sm:mt-2 text-xs text-slate-600 dark:text-slate-300 font-normal">
                Architected for zero friction, multi-tenant synchronization and high data integrity.
              </p>

              <div className="mt-5 sm:mt-6 space-y-3 sm:space-y-4">
                {[
                  { title: 'Centralized management', desc: 'Control books, users & branches from one unified screen.' },
                  { title: 'Real-time data sync', desc: 'Instant RFID, circulation & status updates across branches.' },
                  { title: 'AI-driven insights', desc: 'Predictive dead-stock analytics & demand forecasting.' },
                  { title: 'Seamless integrations', desc: 'Barcode scanners, RFID gates, payment gateways & ERP.' },
                ].map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 sm:gap-3 group">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white shrink-0 mt-0.5 shadow-sm">
                      <CheckCircle2 size={12} className="sm:hidden" strokeWidth={3} />
                      <CheckCircle2 size={13} className="hidden sm:block" strokeWidth={3} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-cyan-300 transition-colors">
                        {item.title}
                      </h4>
                      <p className="text-[10.5px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
                <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">Total Connected Modules</span>
                <span className="text-xs sm:text-sm font-black text-purple-600 dark:text-cyan-400 font-mono">09 Systems</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

