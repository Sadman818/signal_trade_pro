'use client';

import React, { useState, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  TrendingUp, 
  ShieldCheck, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Copy, 
  RefreshCw,
  Image as ImageIcon,
  BarChart3,
  ArrowUpCircle,
  ArrowDownCircle,
  Target,
  Skull,
  Zap,
  Clock,
  Globe,
  Layers,
  Droplets,
  Box,
  Activity,
  Info
} from 'lucide-react';
import { ANALYSIS_PROMPT, VALIDATION_PROMPT, FORMATTER_PROMPT } from '@/lib/prompts';

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY as string });

type Step = 'upload' | 'analyzing' | 'validating' | 'formatting' | 'result';

export default function SignalProApp() {
  const [step, setStep] = useState<Step>('upload');
  const [images, setImages] = useState<Record<string, string>>({});
  const [analysis, setAnalysis] = useState<string>('');
  const [validation, setValidation] = useState<string>('');
  const [finalSignal, setFinalSignal] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // New Inputs
  const [market, setMarket] = useState('Forex');
  const [pair, setPair] = useState('');
  const [timeframe, setTimeframe] = useState('H1');
  const [bdTime, setBdTime] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const multiFileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, tf?: string) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (tf) {
          setImages(prev => ({ ...prev, [tf]: reader.result as string }));
        } else {
          // Default to current selected timeframe if tf not provided
          setImages(prev => ({ ...prev, [timeframe]: reader.result as string }));
        }
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const reset = () => {
    setStep('upload');
    setImages({});
    setAnalysis('');
    setValidation('');
    setFinalSignal('');
    setError(null);
  };

  const runAgentWorkflow = async () => {
    const imageList = Object.entries(images);
    if (imageList.length === 0) {
      setError("Please upload at least one chart image.");
      return;
    }
    
    setIsProcessing(true);
    setError(null);
    
    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
    
    try {
      const inputContext = `
Input Data:
- Market: ${market}
- Pair: ${pair || 'Not specified'}
- Primary Entry Timeframe: ${timeframe}
- Time (Bangladesh, UTC+6): ${bdTime || 'Current time'}
- Available Charts: ${Object.keys(images).join(', ')}
`;

      // Step 1: Analysis
      setStep('analyzing');
      await sleep(500); // Give UI time to update
      
      const imageParts = imageList.map(([tf, data]) => ({
        inlineData: { 
          mimeType: "image/png", 
          data: data.split(',')[1] 
        }
      }));

      const analysisResponse = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: {
          parts: [
            ...imageParts,
            { text: inputContext + ANALYSIS_PROMPT }
          ]
        }
      });
      
      const analysisText = analysisResponse.text || '';
      setAnalysis(analysisText);

      // Step 2: Validation
      setStep('validating');
      await sleep(500);
      
      const validationResponse = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: `Technical Analysis Data:\n${analysisText}\n\nTask:\n${VALIDATION_PROMPT}`,
      });
      
      const validationText = validationResponse.text || '';
      setValidation(validationText);

      // Step 3: Formatting
      setStep('formatting');
      await sleep(500);
      
      const formatterResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview", 
        contents: `Trade Parameters:\n${validationText}\n\nTask:\n${FORMATTER_PROMPT}`,
      });
      
      setFinalSignal(formatterResponse.text || '');
      setStep('result');
      
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred during processing.");
      setStep('upload');
    } finally {
      setIsProcessing(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(finalSignal);
  };

  const VisualSignalCard = ({ signal }: { signal: string }) => {
    const isNoTrade = signal.includes("NO TRADE ZONE");
    
    if (isNoTrade) {
      const pair = signal.match(/📊 Pair: (.*)/)?.[1] || 'N/A';
      const tf = signal.match(/⏱ TF: (.*)/)?.[1] || 'N/A';
      const session = signal.match(/🌍 Session: (.*)/)?.[1] || 'N/A';
      const condition = signal.match(/- Condition: (.*)/)?.[1] || 'N/A';
      const volatility = signal.match(/- Volatility: (.*)/)?.[1] || 'N/A';
      const reason = signal.match(/🚫 Reason:\n- (.*)/)?.[1] || 'N/A';
      const action = signal.match(/⚠️ Action:\n(.*)/)?.[1] || 'WAIT';

      return (
        <div className="bg-[#1A1A1C] border border-yellow-500/20 rounded-3xl overflow-hidden shadow-2xl">
          <div className="bg-yellow-500/10 p-6 border-b border-yellow-500/20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-yellow-500/20 rounded-xl flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-yellow-500" />
              </div>
              <div>
                <h3 className="font-bold text-yellow-500 uppercase tracking-wider">No Trade Zone</h3>
                <p className="text-[10px] text-yellow-500/60 font-mono">Market Direction: UNCLEAR</p>
              </div>
            </div>
          </div>
          
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                <p className="text-[10px] text-white/40 uppercase font-bold mb-1">Pair</p>
                <p className="text-sm font-bold">{pair}</p>
              </div>
              <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                <p className="text-[10px] text-white/40 uppercase font-bold mb-1">TF</p>
                <p className="text-sm font-bold">{tf}</p>
              </div>
              <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                <p className="text-[10px] text-white/40 uppercase font-bold mb-1">Session</p>
                <p className="text-sm font-bold">{session}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Activity className="w-5 h-5 text-white/20 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-white/60">Market Status</p>
                  <p className="text-sm text-white/40">{condition} • {volatility}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Skull className="w-5 h-5 text-red-500/40 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-red-500/60">Reason</p>
                  <p className="text-sm text-white/40">{reason}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-blue-500/40 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-blue-500/60">Action</p>
                  <p className="text-sm text-blue-400 font-bold">{action}</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="bg-black/20 p-4 text-center border-t border-white/5">
            <p className="text-[10px] font-mono text-white/20 uppercase tracking-widest">Abdullah Al Sadman BOT</p>
          </div>
        </div>
      );
    }

    const isBuy = signal.includes("BUY SIGNAL");
    const pair = signal.match(/📊 Pair: (.*)/)?.[1] || 'N/A';
    const tf = signal.match(/⏱ TF: (.*)/)?.[1] || 'N/A';
    const session = signal.match(/🌍 Session: (.*)/)?.[1] || 'N/A';
    const entry = signal.match(/🎯 Entry:\n(.*)/)?.[1] || 'N/A';
    const sl = signal.match(/🛑 SL:\n(.*)/)?.[1] || 'N/A';
    const tp1 = signal.match(/TP1: (.*)/)?.[1] || 'N/A';
    const tp2 = signal.match(/TP2: (.*)/)?.[1] || 'N/A';
    const structure = signal.match(/Structure: (.*)/)?.[1] || 'N/A';
    const liquidity = signal.match(/Liquidity: (.*)/)?.[1] || 'N/A';
    const ob = signal.match(/OB: (.*)/)?.[1] || 'N/A';
    const fvg = signal.match(/FVG: (.*)/)?.[1] || 'N/A';
    const confidence = signal.match(/Confidence: (.*)/)?.[1] || 'N/A';

    return (
      <div className={`bg-[#1A1A1C] border ${isBuy ? 'border-green-500/20' : 'border-red-500/20'} rounded-3xl overflow-hidden shadow-2xl`}>
        <div className={`${isBuy ? 'bg-green-500/10' : 'bg-red-500/10'} p-6 border-b ${isBuy ? 'border-green-500/20' : 'border-red-500/20'} flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 ${isBuy ? 'bg-green-500/20' : 'bg-red-500/20'} rounded-xl flex items-center justify-center`}>
              {isBuy ? <ArrowUpCircle className="w-6 h-6 text-green-500" /> : <ArrowDownCircle className="w-6 h-6 text-red-500" />}
            </div>
            <div>
              <h3 className={`font-bold ${isBuy ? 'text-green-500' : 'text-red-500'} uppercase tracking-wider`}>{isBuy ? 'Buy Signal' : 'Sell Signal'}</h3>
              <p className={`text-[10px] ${isBuy ? 'text-green-500/60' : 'text-red-500/60'} font-mono`}>{isBuy ? '⬆️ UP TREND' : '⬇️ DOWN TREND'}</p>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <p className="text-[10px] text-white/20 uppercase font-bold">Confidence</p>
            <p className={`text-xs font-bold ${confidence === 'High' ? 'text-green-400' : confidence === 'Medium' ? 'text-yellow-400' : 'text-red-400'}`}>{confidence}</p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
              <div className="flex items-center gap-1.5 mb-1">
                <Globe className="w-3 h-3 text-white/20" />
                <p className="text-[10px] text-white/40 uppercase font-bold">Pair</p>
              </div>
              <p className="text-sm font-bold">{pair}</p>
            </div>
            <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
              <div className="flex items-center gap-1.5 mb-1">
                <Clock className="w-3 h-3 text-white/20" />
                <p className="text-[10px] text-white/40 uppercase font-bold">TF</p>
              </div>
              <p className="text-sm font-bold">{tf}</p>
            </div>
            <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
              <div className="flex items-center gap-1.5 mb-1">
                <Zap className="w-3 h-3 text-white/20" />
                <p className="text-[10px] text-white/40 uppercase font-bold">Session</p>
              </div>
              <p className="text-sm font-bold">{session}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-600/5 border border-blue-500/10 p-4 rounded-2xl space-y-1">
              <div className="flex items-center gap-2 text-blue-400 mb-1">
                <Target className="w-4 h-4" />
                <p className="text-[10px] uppercase font-bold">Entry Zone</p>
              </div>
              <p className="text-lg font-mono font-bold text-blue-100">{entry}</p>
            </div>
            <div className="bg-red-600/5 border border-red-500/10 p-4 rounded-2xl space-y-1">
              <div className="flex items-center gap-2 text-red-400 mb-1">
                <Skull className="w-4 h-4" />
                <p className="text-[10px] uppercase font-bold">Stop Loss</p>
              </div>
              <p className="text-lg font-mono font-bold text-red-100">{sl}</p>
            </div>
          </div>

          <div className="bg-green-600/5 border border-green-500/10 p-4 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-green-400">
              <TrendingUp className="w-4 h-4" />
              <p className="text-[10px] uppercase font-bold">Take Profit Targets</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] text-white/20 uppercase font-bold">TP1</p>
                <p className="text-md font-mono font-bold text-green-100">{tp1}</p>
              </div>
              <div>
                <p className="text-[10px] text-white/20 uppercase font-bold">TP2</p>
                <p className="text-md font-mono font-bold text-green-100">{tp2}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {[
              { label: 'Structure', val: structure, icon: Layers },
              { label: 'Liquidity', val: liquidity, icon: Droplets },
              { label: 'OB', val: ob, icon: Box },
              { label: 'FVG', val: fvg, icon: Info }
            ].map((item, i) => (
              <div key={i} className="bg-white/[0.02] border border-white/5 p-2 rounded-xl flex items-center gap-2">
                <item.icon className="w-3 h-3 text-white/20" />
                <div>
                  <p className="text-[8px] text-white/20 uppercase font-bold">{item.label}</p>
                  <p className="text-[10px] font-bold text-white/60 truncate">{item.val}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-black/20 p-4 text-center border-t border-white/5">
          <p className="text-[10px] font-mono text-white/20 uppercase tracking-widest">Abdullah Al Sadman BOT</p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">SignalPro <span className="text-blue-500">AI</span></span>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden lg:block text-[10px] font-mono text-white/20 uppercase tracking-[0.2em]">
              Powered by Abdullah Al Sadman
            </div>
            <div className="hidden md:flex items-center gap-1 text-xs font-mono text-white/40 uppercase tracking-widest">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              Agent Online
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Progress Stepper */}
        <div className="mb-12">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-1/2 left-0 w-full h-0.5 bg-white/5 -translate-y-1/2 z-0"></div>
            {[
              { id: 'upload', icon: Upload, label: 'Upload' },
              { id: 'analyzing', icon: BarChart3, label: 'Analyze' },
              { id: 'validating', icon: ShieldCheck, label: 'Validate' },
              { id: 'result', icon: Send, label: 'Signal' }
            ].map((s, i) => {
              const stepOrder = ['upload', 'analyzing', 'validating', 'formatting', 'result'];
              const currentIdx = stepOrder.indexOf(step);
              const targetIdx = stepOrder.indexOf(s.id === 'result' ? 'formatting' : s.id);
              
              const isActive = step === s.id || (step === 'formatting' && s.id === 'result');
              const isPast = currentIdx > targetIdx;
              
              return (
                <div key={s.id} className="relative z-10 flex flex-col items-center gap-2">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 ${
                    isActive ? 'bg-blue-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.4)]' : 
                    isPast ? 'bg-green-600 text-white' : 'bg-[#1A1A1C] text-white/30 border border-white/5'
                  }`}>
                    {isPast ? <CheckCircle2 className="w-5 h-5" /> : <s.icon className="w-5 h-5" />}
                  </div>
                  <span className={`text-[10px] uppercase tracking-tighter font-bold ${isActive ? 'text-blue-400' : 'text-white/20'}`}>
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 'upload' && (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-8"
            >
              <div className="text-center space-y-4">
                <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Generate High-Probability <br /><span className="text-blue-500">Trading Signals</span></h1>
                <p className="text-white/50 max-w-xl mx-auto">Upload a chart image and let our AI Agent analyze, validate, and format professional signals for your community.</p>
              </div>

              {/* Input Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Market</label>
                  <select 
                    value={market} 
                    onChange={(e) => setMarket(e.target.value)}
                    className="w-full bg-[#1A1A1C] border border-white/5 rounded-xl px-4 py-3 text-sm focus:border-blue-500/50 outline-none transition-all"
                  >
                    <option>Forex</option>
                    <option>Crypto</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Pair (e.g. EURUSD)</label>
                  <input 
                    type="text" 
                    placeholder="EURUSD"
                    value={pair}
                    onChange={(e) => setPair(e.target.value)}
                    className="w-full bg-[#1A1A1C] border border-white/5 rounded-xl px-4 py-3 text-sm focus:border-blue-500/50 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Timeframe</label>
                  <select 
                    value={timeframe} 
                    onChange={(e) => setTimeframe(e.target.value)}
                    className="w-full bg-[#1A1A1C] border border-white/5 rounded-xl px-4 py-3 text-sm focus:border-blue-500/50 outline-none transition-all"
                  >
                    <option>M1</option>
                    <option>M5</option>
                    <option>M15</option>
                    <option>M30</option>
                    <option>M45</option>
                    <option>H1</option>
                    <option>H2</option>
                    <option>H4</option>
                    <option>H8</option>
                    <option>H12</option>
                    <option>D1</option>
                    <option>W1</option>
                    <option>MN1</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold">BD Time (UTC+6)</label>
                  <input 
                    type="time" 
                    value={bdTime}
                    onChange={(e) => setBdTime(e.target.value)}
                    className="w-full bg-[#1A1A1C] border border-white/5 rounded-xl px-4 py-3 text-sm focus:border-blue-500/50 outline-none transition-all"
                  />
                </div>
              </div>

              {/* Multi-Timeframe Upload Section */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-white/40">Multi-Timeframe Charts (Optional)</h3>
                  <p className="text-[10px] text-blue-400 font-mono">Upload more for higher confluence</p>
                </div>
                
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-13 gap-2">
                  {['M1', 'M5', 'M15', 'M30', 'M45', 'H1', 'H2', 'H4', 'H8', 'H12', 'D1', 'W1', 'MN1'].map((tf) => (
                    <div 
                      key={tf}
                      onClick={() => multiFileInputRefs.current[tf]?.click()}
                      className={`relative aspect-square rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-1 group ${
                        images[tf] 
                          ? 'border-blue-500/50 bg-blue-500/5' 
                          : 'border-white/5 hover:border-white/20 hover:bg-white/5'
                      }`}
                    >
                      {images[tf] ? (
                        <>
                          <img src={images[tf]} alt={tf} className="absolute inset-0 w-full h-full object-cover rounded-2xl opacity-40" />
                          <div className="relative z-10 flex flex-col items-center">
                            <CheckCircle2 className="w-5 h-5 text-blue-400" />
                            <span className="text-[10px] font-bold text-white">{tf}</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 text-white/20 group-hover:text-white/40" />
                          <span className="text-[10px] font-bold text-white/20 group-hover:text-white/40">{tf}</span>
                        </>
                      )}
                      <input 
                        type="file" 
                        ref={el => { multiFileInputRefs.current[tf] = el; }}
                        onChange={(e) => handleImageUpload(e, tf)}
                        className="hidden"
                        accept="image/*"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div 
                onClick={() => {
                  if (Object.keys(images).length === 0) {
                    multiFileInputRefs.current[timeframe]?.click();
                  }
                }}
                className={`group relative border-2 border-dashed border-white/10 rounded-3xl p-12 text-center transition-all duration-300 overflow-hidden ${
                  Object.keys(images).length > 0 ? 'bg-blue-500/[0.02] border-blue-500/20' : 'cursor-pointer hover:border-blue-500/50 hover:bg-blue-500/[0.02]'
                }`}
              >
                {Object.keys(images).length > 0 ? (
                  <div className="space-y-4">
                    <div className="flex justify-center -space-x-4 overflow-hidden">
                      {Object.entries(images).map(([tf, data], i) => (
                        <div key={tf} className="relative w-32 h-32 rounded-xl border-2 border-[#0A0A0B] overflow-hidden shadow-2xl transform hover:scale-110 hover:z-50 transition-all duration-300" style={{ zIndex: 10 - i }}>
                          <img src={data} alt={tf} className="w-full h-full object-cover" />
                          <div className="absolute bottom-0 left-0 right-0 bg-black/60 backdrop-blur-sm py-1 text-[8px] font-bold uppercase">{tf}</div>
                        </div>
                      ))}
                    </div>
                    <p className="text-sm text-white/40">{Object.keys(images).length} Charts Selected. Ready for MTF Analysis.</p>
                  </div>
                ) : (
                  <div className="space-y-4 py-8">
                    <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform duration-300">
                      <ImageIcon className="w-8 h-8 text-white/40 group-hover:text-blue-400" />
                    </div>
                    <div>
                      <p className="text-lg font-medium">Upload primary chart to begin</p>
                      <p className="text-sm text-white/40">Or use the timeframe slots above for MTF confluence</p>
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-center gap-3 text-red-400 text-sm">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  {error}
                </div>
              )}

              <button
                disabled={Object.keys(images).length === 0 || isProcessing}
                onClick={runAgentWorkflow}
                className="w-full py-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl font-bold text-lg shadow-xl shadow-blue-600/20 transition-all flex items-center justify-center gap-2"
              >
                {isProcessing ? <Loader2 className="w-6 h-6 animate-spin" /> : <TrendingUp className="w-6 h-6" />}
                {isProcessing ? 'Agent Working...' : 'Start AI Analysis'}
              </button>

              {/* How it Works / Improvements */}
                <div className="mt-20 border-t border-white/5 pt-12 space-y-12">
                  <div className="text-center space-y-4">
                    <h2 className="text-3xl font-bold tracking-tight">Agent Architecture</h2>
                    <p className="text-white/40 max-w-2xl mx-auto">This system uses a multi-step &quot;Chain of Thought&quot; workflow to ensure maximum accuracy and risk control.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                      {
                        title: "Multi-Step Reasoning",
                        desc: "Instead of one prompt, we separate Analysis, Validation, and Formatting to reduce 'hallucinations' and ensure technical rigor.",
                        icon: BarChart3
                      },
                      {
                        title: "Strict Risk Logic",
                        desc: "The Validation Agent is programmed to reject any setup that doesn't meet a 1:2 Risk/Reward ratio or lacks confluence.",
                        icon: ShieldCheck
                      },
                      {
                        title: "Vision-First",
                        desc: "Powered by Gemini 3.1 Pro, the agent 'sees' the chart just like a human trader, identifying patterns and levels visually.",
                        icon: ImageIcon
                      }
                    ].map((item, i) => (
                      <div key={i} className="bg-[#1A1A1C] border border-white/5 p-6 rounded-2xl space-y-3">
                        <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
                          <item.icon className="w-5 h-5 text-blue-400" />
                        </div>
                        <h4 className="font-bold">{item.title}</h4>
                        <p className="text-sm text-white/40 leading-relaxed">{item.desc}</p>
                      </div>
                    ))}
                  </div>

                  <div className="bg-blue-600/5 border border-blue-500/10 rounded-3xl p-8 space-y-6">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                      <RefreshCw className="w-5 h-5 text-blue-400" /> Future Improvements
                    </h3>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-white/60">
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 shrink-0"></div>
                        <span><strong>Multi-Timeframe Analysis</strong>: Feed the agent 1H, 4H, and Daily charts simultaneously for higher confluence.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 shrink-0"></div>
                        <span><strong>Real-time Data Integration</strong>: Use Google Search grounding to fetch live economic news (NFP, CPI) that might impact the trade.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 shrink-0"></div>
                        <span><strong>Sentiment Analysis</strong>: Incorporate Fear & Greed index or Twitter sentiment to gauge market mood.</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 shrink-0"></div>
                        <span><strong>Automated Execution</strong>: Connect the signal output to a MetaTrader or Binance API for 1-click execution.</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}

          {(step === 'analyzing' || step === 'validating' || step === 'formatting') && (
            <motion.div 
              key="processing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-20 space-y-8"
            >
              <div className="relative">
                <div className="w-32 h-32 border-4 border-blue-500/20 rounded-full"></div>
                <div className="absolute top-0 left-0 w-32 h-32 border-4 border-t-blue-500 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  {step === 'analyzing' && <BarChart3 className="w-10 h-10 text-blue-400" />}
                  {step === 'validating' && <ShieldCheck className="w-10 h-10 text-blue-400" />}
                  {step === 'formatting' && <Send className="w-10 h-10 text-blue-400" />}
                </div>
              </div>
              
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold capitalize tracking-tight">{step}...</h2>
                <p className="text-white/40 text-sm animate-pulse">
                  {step === 'analyzing' && "Identifying trends and key support/resistance levels..."}
                  {step === 'validating' && "Applying risk management and confluence checks..."}
                  {step === 'formatting' && "Preparing your Telegram-ready signal..."}
                </p>
              </div>
            </motion.div>
          )}

          {step === 'result' && (
            <motion.div 
              key="result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              {/* Top: Final Signal Card (Full Width) */}
              <div className="max-w-2xl mx-auto w-full space-y-6">
                <div className="bg-blue-600/10 border border-blue-500/20 rounded-3xl p-8 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4">
                    <div className="bg-blue-500/20 text-blue-400 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-widest">
                      Final Output
                    </div>
                  </div>
                  
                  <div className="space-y-6">
                    <VisualSignalCard signal={finalSignal} />
                    
                    <div className="flex gap-4 pt-4">
                      <button 
                        onClick={copyToClipboard}
                        className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95"
                      >
                        <Copy className="w-4 h-4" /> Copy Signal
                      </button>
                      <button 
                        onClick={reset}
                        className="px-4 py-3 bg-white/5 hover:bg-white/10 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
                      >
                        <RefreshCw className="w-4 h-4" /> New
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom: Analysis Details (Two Columns) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left: Analysis Summary */}
                <div className="space-y-6">
                  <div className="bg-[#1A1A1C] border border-white/5 rounded-3xl p-6 space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-white/40 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4" /> Technical Analysis
                    </h3>
                    <div className="text-sm text-white/70 leading-relaxed whitespace-pre-wrap max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                      {analysis}
                    </div>
                  </div>
                </div>

                {/* Right: Validation & Preview */}
                <div className="space-y-6">
                  <div className="bg-[#1A1A1C] border border-white/5 rounded-3xl p-6 space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-white/40 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4" /> Validation Logic
                    </h3>
                    <div className="text-sm text-white/70 leading-relaxed italic">
                      {validation}
                    </div>
                  </div>

                  {/* Telegram Preview Mockup */}
                  <div className="bg-[#1A1A1C] border border-white/5 rounded-3xl p-6 space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-white/40">Telegram Preview</h3>
                    <div className="bg-[#242F3D] rounded-2xl p-4 shadow-xl max-w-[300px] relative">
                      <div className="absolute -left-2 top-4 w-4 h-4 bg-[#242F3D] rotate-45"></div>
                      <div className="text-xs text-white/90 whitespace-pre-wrap leading-tight">
                        {finalSignal}
                      </div>
                      <div className="text-[10px] text-white/30 text-right mt-1">
                        15:20
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-white/5 text-center">
        <p className="text-white/20 text-xs font-mono uppercase tracking-[0.2em]">
          Powered by Abdullah Al Sadman
        </p>
      </footer>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
}
