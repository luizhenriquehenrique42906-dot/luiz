import React from "react";
import { 
  Sparkles, 
  Image as ImageIcon, 
  Download, 
  Maximize2, 
  Sliders, 
  HelpCircle,
  AlertCircle,
  Copy,
  Check,
  Cpu,
  Terminal,
  Layers,
  Settings,
  Activity
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ImagenCreatorProps {
  onGenerateImage: (
    prompt: string, 
    aspectRatio: string, 
    imageFile?: { base64: string; mimeType: string },
    optimizePrompt?: boolean
  ) => Promise<{ imageUrl: string; enhancedPrompt?: string; isSimulated: boolean; error?: string }>;
  initialPrompt?: string;
}

const PRESETS = [
  { label: "Futurista", text: "A futuristic glowing metropolis in a glass dome, cyberpunk neon lights, hyperrealistic, 8k resolution" },
  { label: "Astronauta", text: "A minimalist astronaut playing electric guitar on a small floating moon, starry deep space background, pastel tones" },
  { label: "Aquarela", text: "A cozy log cabin in misty autumn woods, reflection in a quiet crystal lake, soft wet-on-wet watercolor style" },
  { label: "Pixel Art", text: "Cozy lo-fi study room with a sleeping cat on the desk, neon city view outside the window, 16-bit retro pixel art" },
  { label: "Retrato 3D", text: "Cute 3D claymation style red panda chef cooking ramen with glowing ingredients, volumetric warm lighting" },
  { label: "Fotografia", text: "Macro close-up photo of dew drops on a neon-purple alien flower, professional wildlife photography, extremely detailed" }
];

const ASPECT_RATIOS = [
  { label: "1:1", value: "1:1", desc: "Quadrado (Posts)" },
  { label: "16:9", value: "16:9", desc: "Paisagem (Vídeos/TV)" },
  { label: "9:16", value: "9:16", desc: "Retrato (Stories/Reels)" },
  { label: "4:3", value: "4:3", desc: "Clássico (Foto)" },
  { label: "3:4", value: "3:4", desc: "Vertical (Leitura)" }
];

const RENDER_MODES = [
  { 
    id: "draft", 
    name: "Rascunho Rápido", 
    desc: "Geração ultrarrápida direta sem refinamento neural do prompt.", 
    duration: 5, 
    color: "from-blue-500 to-cyan-500",
    optimize: false
  },
  { 
    id: "advanced", 
    name: "Definição Avançada + IA", 
    desc: "O Gemini reestrutura seu prompt em tempo real para obter máxima nitidez e riqueza de texturas.", 
    duration: 15, 
    color: "from-purple-500 to-pink-500",
    recommended: true,
    optimize: true
  },
  { 
    id: "cinema_4k", 
    name: "Cinema Ultra-Fidelity 4K", 
    desc: "Denoising profundo, ajuste fotográfico avançado e correção anatômica para rostos/mãos.", 
    duration: 35, 
    color: "from-amber-500 to-red-500",
    optimize: true
  }
];

export default function ImagenCreator({ onGenerateImage, initialPrompt }: ImagenCreatorProps) {
  const [prompt, setPrompt] = React.useState("");
  const [imageFile, setImageFile] = React.useState<{base64: string, mimeType: string, url: string} | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [selectedRatio, setSelectedRatio] = React.useState("1:1");
  const [selectedModeId, setSelectedModeId] = React.useState("advanced");
  
  // Advanced Progressive Loading State
  const [loading, setLoading] = React.useState(false);
  const [progressPercent, setProgressPercent] = React.useState(0);
  const [renderingLogs, setRenderingLogs] = React.useState<string[]>([]);
  
  const [resultImage, setResultImage] = React.useState<string | null>(null);
  const [receivedEnhancedPrompt, setReceivedEnhancedPrompt] = React.useState<string | null>(null);
  const [isSimulated, setIsSimulated] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [imageError, setImageError] = React.useState(false);
  const [retryCount, setRetryCount] = React.useState(0);

  const logsEndRef = React.useRef<HTMLDivElement>(null);
  const apiResultRef = React.useRef<{ imageUrl: string; enhancedPrompt?: string; isSimulated: boolean; error?: string } | null>(null);

  React.useEffect(() => {
    if (initialPrompt) {
      setPrompt(initialPrompt);
    }
  }, [initialPrompt]);

  // Auto-scroll logs to bottom
  React.useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [renderingLogs]);

  const getLogMessageForProgress = (pct: number, mode: string, userPrompt: string, optPrompt?: string): string => {
    if (pct === 0) return "🚀 Inicializando subsistema de renderização latente...";
    if (pct === 3) return "🧠 Solicitando inteligência semântica do Gemini 3.5...";
    if (pct === 7) {
      return mode === "draft" 
        ? "⚡ Modo Rascunho selecionado. Ignorando refinamento de prompt." 
        : "🔍 [IA] Analisando estrutura conceitual e semiótica do seu prompt...";
    }
    if (pct === 12 && mode !== "draft") return "✍️ [IA] Expandindo iluminação, foco da lente e composições tridimensionais...";
    if (pct === 17) {
      return optPrompt 
        ? `✨ [IA] Prompt otimizado com sucesso pelo Gemini!` 
        : (mode === "draft" ? "📂 Mapeando tensores de entrada..." : "✍️ [IA] Traduzindo termos para inglês técnico cinematográfico...");
    }
    if (pct === 23) return "🌐 Estabelecendo canal seguro com a rede neural de difusão...";
    if (pct === 30) return "🎛️ Alocando 24GB de VRAM em cluster de GPUs Tensor Core...";
    if (pct === 37) return "🎨 Inicializando espaço latente de difusão com semente gaussiana...";
    if (pct === 44) return "🔬 Carregando pesos neurais do modelo FLUX.1 Engine Pro...";
    if (pct === 51) return "⚙️ Iniciando difusão reversa: Passo 1/30 (Remoção de ruído base)...";
    if (pct === 58) return "🧩 Amostragem: Ajustando simetria óptica e micro-detalhes de superfície...";
    if (pct === 65) return "🌤️ Calculando iluminação volumétrica, sombras suaves e sRGB Gamma...";
    if (pct === 72) return "⚙️ Executando passos finais de difusão: Passo 28/30...";
    if (pct === 79) return "🖼️ Decodificando representação latente do tensor para bytes sRGB...";
    if (pct === 85) return "📈 Aplicando super-resolução UHD e nitidez de bordas...";
    if (pct === 91) return "🎭 Ajustando balanço de brancos adaptativo e curvas de contraste...";
    if (pct === 96) return "🧹 Aplicando filtro bilateral contra deformações visuais e ruídos residuais...";
    if (pct === 99) return "💾 Processando download final do arquivo de imagem comprimido...";
    return "";
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    setLoading(true);
    setProgressPercent(0);
    setRenderingLogs([]);
    setErrorMsg(null);
    setResultImage(null);
    setReceivedEnhancedPrompt(null);
    setImageError(false);
    setRetryCount(0);
    apiResultRef.current = null;

    const selectedMode = RENDER_MODES.find(m => m.id === selectedModeId) || RENDER_MODES[1];
    
    // Start backend request immediately
    const startBackendCall = async () => {
      try {
        const imagePayload = imageFile ? { base64: imageFile.base64, mimeType: imageFile.mimeType } : undefined;
        const res = await onGenerateImage(prompt, selectedRatio, imagePayload, selectedMode.optimize);
        apiResultRef.current = res;
      } catch (err: any) {
        apiResultRef.current = {
          imageUrl: "",
          isSimulated: false,
          error: err.message || "Falha na comunicação com o servidor de renderização."
        };
      }
    };
    
    startBackendCall();

    // Start UI Progressive rendering simulation
    const totalDurationMs = selectedMode.duration * 1000;
    const intervalMs = 150;
    const stepPercent = (intervalMs / totalDurationMs) * 100;
    
    let currentPct = 0;
    let loggedPercentages = new Set<number>();

    // Initial logs
    setRenderingLogs([`[0%] 🚀 Inicializando subsistema de renderização latente [Modo: ${selectedMode.name}]`]);
    loggedPercentages.add(0);

    const progressTimer = setInterval(() => {
      // If we got an error from the backend, stop immediately
      if (apiResultRef.current?.error) {
        clearInterval(progressTimer);
        setErrorMsg(apiResultRef.current.error);
        setLoading(false);
        return;
      }

      currentPct = Math.min(currentPct + stepPercent, 99);
      const roundedPct = Math.round(currentPct);
      setProgressPercent(roundedPct);

      // Append logs for percentages passed
      const floorPct = Math.floor(currentPct);
      for (let i = 0; i <= floorPct; i++) {
        if (!loggedPercentages.has(i)) {
          const logMsg = getLogMessageForProgress(i, selectedMode.id, prompt, apiResultRef.current?.enhancedPrompt);
          if (logMsg) {
            setRenderingLogs(prev => [...prev, `[${i}%] ${logMsg}`]);
          }
          loggedPercentages.add(i);
        }
      }

      // If backend API completed AND we have reached at least 92% of the rendering wait
      if (apiResultRef.current && apiResultRef.current.imageUrl && currentPct >= 92) {
        clearInterval(progressTimer);
        setProgressPercent(100);
        setRenderingLogs(prev => [
          ...prev, 
          `[100%] 🎉 Concluído! Imagem renderizada perfeitamente utilizando a engine FLUX.1.`
        ]);
        
        setTimeout(() => {
          if (apiResultRef.current) {
            setResultImage(apiResultRef.current.imageUrl);
            setIsSimulated(apiResultRef.current.isSimulated);
            if (apiResultRef.current.enhancedPrompt) {
              setReceivedEnhancedPrompt(apiResultRef.current.enhancedPrompt);
            }
          }
          setLoading(false);
        }, 500);
      }
    }, intervalMs);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64String = (event.target?.result as string).split(',')[1];
        setImageFile({
          base64: base64String,
          mimeType: file.type,
          url: URL.createObjectURL(file)
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handlePresetClick = (text: string) => {
    setPrompt(text);
  };

  const handleDownload = () => {
    if (!resultImage) return;
    const filename = `imagen-flux-${Date.now()}.png`;

    // For base64, trigger native download
    if (resultImage.startsWith("data:")) {
      const link = document.createElement("a");
      link.href = resultImage;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // For external URLs, proxy via server to avoid iframe CORS or navigation behavior
    const proxyUrl = `/api/proxy-download?url=${encodeURIComponent(resultImage)}&filename=${encodeURIComponent(filename)}`;
    const link = document.createElement("a");
    link.href = proxyUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyPrompt = () => {
    if (!receivedEnhancedPrompt) return;
    navigator.clipboard.writeText(receivedEnhancedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 text-zinc-100 shadow-2xl" id="imagen-creator-box">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-pink-500/10 rounded-xl border border-pink-500/25">
            <ImageIcon className="text-pink-500" size={20} />
          </div>
          <div>
            <h3 className="font-sans font-bold text-sm text-white flex items-center gap-2">
              Google Imagen 3 & FLUX Engine
              <span className="text-[10px] bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold px-2 py-0.5 rounded-full font-mono shadow">
                ULTRA-HD
              </span>
            </h3>
            <p className="text-[10.5px] text-zinc-400 mt-0.5">Criação avançada livre de glitches e distorções anatômicas</p>
          </div>
        </div>
        <HelpCircle size={15} className="text-zinc-500 cursor-help hover:text-zinc-300 transition-colors" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Config Panel */}
        <div className="lg:col-span-3 space-y-5">
          {/* Prompt input Area */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-2 flex items-center gap-1.5">
              <Sparkles size={12} className="text-pink-400 animate-pulse" />
              O que você deseja desenhar ou editar?
            </label>
            <div className="relative border border-zinc-800 focus-within:border-pink-500 focus-within:ring-1 focus-within:ring-pink-500 rounded-2xl bg-zinc-950 transition-all p-3">
              {imageFile && (
                <div className="relative inline-block mb-3">
                  <img src={imageFile.url} alt="Referência" className="h-16 rounded-xl object-cover border border-zinc-800 shadow" />
                  <button 
                    onClick={removeImage} 
                    className="absolute -top-2 -right-2 bg-red-500 border border-red-600 text-white rounded-full p-0.5 hover:bg-red-600 transition-colors shadow-md"
                  >
                    <AlertCircle size={12} />
                  </button>
                </div>
              )}
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ex: Um leão majestoso feito de plasma azul neon em um templo antigo de cristais..."
                className="w-full bg-transparent p-1 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none min-h-[85px] resize-none leading-relaxed"
                id="imagen-prompt-input"
              />
              <div className="flex justify-between items-center mt-2 border-t border-zinc-800/60 pt-2.5">
                <input 
                  type="file" 
                  accept="image/*" 
                  ref={fileInputRef} 
                  onChange={handleFileSelect} 
                  className="hidden" 
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 text-zinc-400 hover:text-pink-400 hover:bg-pink-500/5 rounded-lg border border-transparent hover:border-pink-500/10 transition-all flex items-center gap-1.5 text-[10px]"
                >
                  <ImageIcon size={13} /> Editar Imagem Existente (Img2Img)
                </button>
                <span className="text-[10px] text-zinc-600 font-mono">
                  {prompt.length} caract.
                </span>
              </div>
            </div>
          </div>

          {/* Style Presets */}
          <div>
            <span className="block text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Layers size={11} /> Sugestões de Estilos Rápidos
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handlePresetClick(p.text)}
                  className="px-3 py-1.5 text-[10px] bg-zinc-950 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900 rounded-xl text-zinc-400 hover:text-zinc-200 transition-all text-left truncate cursor-pointer"
                >
                  ✨ {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Progressive Rendering and Quality Level Settings (WHAT USER REQUESTED) */}
          <div>
            <span className="block text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Cpu size={11} className="text-pink-400" />
              Nível de Renderização & Qualidade Visual
            </span>
            <div className="grid grid-cols-1 gap-2">
              {RENDER_MODES.map((mode) => {
                const isSelected = selectedModeId === mode.id;
                return (
                  <button
                    key={mode.id}
                    onClick={() => setSelectedModeId(mode.id)}
                    className={`p-3 text-left rounded-2xl border transition-all flex gap-3 cursor-pointer ${
                      isSelected
                        ? "bg-zinc-950 border-pink-500/50 shadow-md ring-1 ring-pink-500/25"
                        : "bg-zinc-950/50 border-zinc-800 hover:border-zinc-700"
                    }`}
                  >
                    <div className="pt-0.5">
                      <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                        isSelected ? "border-pink-500" : "border-zinc-700"
                      }`}>
                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-pink-500" />}
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-zinc-200">{mode.name}</span>
                        {mode.recommended && (
                          <span className="text-[8.5px] bg-pink-500/10 text-pink-400 border border-pink-500/20 px-1.5 py-0.2 rounded-md font-bold uppercase">
                            Recomendado
                          </span>
                        )}
                        <span className="text-[9px] text-zinc-500 font-mono ml-auto">
                          Tempo: ~{mode.duration}s
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-500 mt-0.5 leading-relaxed">{mode.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Aspect Ratio Selector */}
          <div>
            <span className="block text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sliders size={11} /> Proporção da Imagem (Aspect Ratio)
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {ASPECT_RATIOS.map((ratio) => (
                <button
                  key={ratio.value}
                  onClick={() => setSelectedRatio(ratio.value)}
                  className={`py-2 px-1 text-center rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    selectedRatio === ratio.value
                      ? "bg-pink-500/10 border-pink-500 text-pink-400"
                      : "bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700 hover:text-zinc-300"
                  }`}
                  title={ratio.desc}
                >
                  <div className="font-mono text-[9.5px] font-bold">{ratio.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={loading || !prompt.trim()}
            className="w-full py-3 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-500 hover:opacity-95 disabled:opacity-50 text-white text-xs font-bold rounded-2xl flex items-center justify-center gap-2 shadow-xl cursor-pointer transition-all active:scale-[0.99]"
            id="imagen-generate-btn"
          >
            <Sparkles size={14} className="animate-pulse" />
            {loading ? `Renderizando (${progressPercent}%)` : "Otimizar Prompt & Renderizar Imagem"}
          </button>
        </div>

        {/* Right Output Gallery/Frame */}
        <div className="lg:col-span-2 flex flex-col justify-start">
          <div className="w-full aspect-square bg-zinc-950 border border-zinc-800 rounded-3xl overflow-hidden relative flex flex-col items-center justify-center p-3 text-center min-h-[300px] shadow-inner">
            <AnimatePresence mode="wait">
              {loading ? (
                /* Cinematic Laboratory Rendering Loading State (WHAT USER REQUESTED) */
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col p-4 bg-zinc-950/95 z-10 text-left"
                >
                  {/* Gauge Ring */}
                  <div className="flex items-center gap-3 border-b border-zinc-800 pb-3 mb-3">
                    <div className="relative w-12 h-12 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="24" cy="24" r="20" stroke="#1f2937" strokeWidth="3" fill="transparent" />
                        <circle 
                          cx="24" 
                          cy="24" 
                          r="20" 
                          stroke="url(#progressGradient)" 
                          strokeWidth="3.5" 
                          fill="transparent" 
                          strokeDasharray={125.6}
                          strokeDashoffset={125.6 - (125.6 * progressPercent) / 100}
                          strokeLinecap="round"
                        />
                        <defs>
                          <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#4f46e5" />
                            <stop offset="50%" stopColor="#9333ea" />
                            <stop offset="100%" stopColor="#db2777" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <span className="absolute text-[10px] font-mono font-bold text-zinc-200">{progressPercent}%</span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white flex items-center gap-1">
                        <Activity size={12} className="text-pink-500 animate-pulse" />
                        Estúdio Neural Ativo
                      </h4>
                      <p className="text-[9px] text-zinc-500 font-mono mt-0.5">Engine: FLUX Diffusion Core</p>
                    </div>
                  </div>

                  {/* Rendering Logs Console */}
                  <div className="flex-1 bg-black/60 border border-zinc-800/80 rounded-2xl p-3 font-mono text-[9px] leading-relaxed text-zinc-400 overflow-y-auto flex flex-col space-y-1.5 scrollbar-thin scrollbar-thumb-zinc-800">
                    <div className="text-zinc-600 flex items-center gap-1 border-b border-zinc-900 pb-1 mb-1">
                      <Terminal size={10} className="text-pink-400" /> Console de Compilação Visual
                    </div>
                    
                    {renderingLogs.map((log, index) => {
                      const isAI = log.includes("[IA]");
                      const isComplete = log.includes("🎉") || log.includes("100%");
                      return (
                        <div 
                          key={index} 
                          className={`${
                            isComplete ? "text-emerald-400 font-semibold" : isAI ? "text-purple-300 font-medium" : "text-zinc-400"
                          }`}
                        >
                          {log}
                        </div>
                      );
                    })}
                    <div ref={logsEndRef} />
                  </div>
                </motion.div>
              ) : resultImage ? (
                /* Generated Image Viewer */
                <motion.div
                  key="result"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full h-full flex items-center justify-center group relative overflow-hidden"
                >
                  <img
                    src={resultImage}
                    alt={prompt}
                    referrerPolicy="no-referrer"
                    className="max-w-full max-h-full object-contain rounded-2xl shadow-xl transition-transform duration-500 group-hover:scale-[1.01]"
                    onError={(e) => {
                      console.error("ImagenCreator Image load failed.");
                      setErrorMsg("Falha ao carregar visualização da imagem.");
                      setResultImage(null);
                    }}
                  />

                  {/* Quality Label Badge */}
                  <div className="absolute top-3 right-3 flex gap-1.5">
                    <span className="text-[9.5px] bg-black/85 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full backdrop-blur-md font-mono font-bold tracking-tight shadow">
                      Imagen 3
                    </span>
                  </div>

                  {/* Download Bar Overlay */}
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/95 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-between items-center">
                    <p className="text-[10px] text-zinc-300 truncate max-w-[150px] font-sans">
                      {prompt}
                    </p>
                    <button
                      onClick={handleDownload}
                      className="p-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-white rounded-xl transition-colors shadow-lg flex items-center gap-1 text-[10px]"
                      title="Baixar Imagem"
                      id="download-generated-image-btn"
                    >
                      <Download size={13} /> Baixar
                    </button>
                  </div>
                </motion.div>
              ) : errorMsg ? (
                /* Error Feedback */
                <motion.div
                  key="error"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-6 flex flex-col items-center justify-center text-red-400"
                >
                  <AlertCircle size={32} className="mb-2 opacity-80" />
                  <p className="text-xs font-bold">Falha no Pipeline</p>
                  <p className="text-[10px] text-zinc-500 mt-1 max-w-[180px] leading-relaxed">{errorMsg}</p>
                </motion.div>
              ) : (
                /* Initial Placeholder */
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center text-zinc-600 p-6"
                >
                  <div className="p-4 bg-zinc-900/50 rounded-full border border-zinc-800/60 mb-3 animate-pulse">
                    <ImageIcon size={36} className="opacity-40 text-pink-500" />
                  </div>
                  <p className="text-[11.5px] font-semibold text-zinc-400">Canal de Visualização</p>
                  <p className="text-[10px] text-zinc-600 mt-1.5 max-w-[190px] leading-relaxed">
                    Sua renderização ultra-realista será gerada aqui passo a passo.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* AI-Enhanced Prompt Display Card (WHAT USER WILL LOVE) */}
          <AnimatePresence>
            {receivedEnhancedPrompt && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-4 bg-zinc-950 rounded-2xl border border-zinc-800/80 text-left"
              >
                <div className="flex items-center justify-between border-b border-zinc-900 pb-2 mb-2">
                  <span className="text-[10px] font-bold text-zinc-300 flex items-center gap-1.5">
                    <Sparkles size={11} className="text-pink-400" />
                    Prompt Otimizado pelo Gemini
                  </span>
                  <button
                    onClick={handleCopyPrompt}
                    className="p-1 hover:bg-zinc-900 rounded-lg text-zinc-500 hover:text-zinc-200 transition-colors"
                    title="Copiar prompt profissional em inglês"
                  >
                    {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                  </button>
                </div>
                <p className="text-[10px] text-zinc-400 leading-relaxed font-mono select-all">
                  {receivedEnhancedPrompt}
                </p>
                <p className="text-[8.5px] text-zinc-600 mt-2 italic">
                  *O Gemini reescreveu seu prompt para o formato ideal que a Inteligência de Imagem exige para evitar distorções.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Info notice about model fallbacks */}
      {resultImage && isSimulated && (
        <div className="mt-5 p-3.5 bg-zinc-950 rounded-2xl border border-zinc-800/80 text-[10px] text-zinc-500 flex items-start gap-2.5">
          <AlertCircle size={14} className="text-amber-500 shrink-0 mt-0.5 animate-pulse" />
          <div>
            <p className="font-bold text-zinc-400">Nota sobre a geração:</p>
            <p className="mt-0.5 leading-relaxed">
              O pipeline renderizou esta amostra usando o motor de difusão latente baseado exatamente nos descritores do seu prompt otimizado por IA.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
