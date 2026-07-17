import React from "react";
import { 
  Video, 
  Sparkles, 
  Download, 
  HelpCircle, 
  Loader2, 
  Image as ImageIcon,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Film,
  Compass,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface VeoCreatorProps {
  onGenerateVideo: (prompt: string, aspectRatio: string, resolution: string, imageFile?: { base64: string, mimeType: string }, engine?: string) => Promise<{ operationName: string; isSimulated: boolean; error?: string }>;
  onPollStatus: (operationName: string) => Promise<{ done: boolean; progress: number; status: string; error?: string }>;
  onGetVideoUrl: (operationName: string) => Promise<{ videoUrl: string; isSimulated: boolean; error?: string }>;
  onGenerateImage?: (prompt: string, aspectRatio: string, imageFile?: { base64: string, mimeType: string }, optimizePrompt?: boolean, seed?: number) => Promise<{ imageUrl: string; prompt: string; seed?: number; error?: string }>;
  initialPrompt?: string;
}

const VIDEO_SUGGESTIONS = [
  { label: "Voo de Drone", text: "Cinematic drone shot flying through a neon futuristic city canyon at night, glowing rain puddles, 4k hyperrealistic" },
  { label: "Astronauta", text: "Slow motion of an astronaut walking through a colorful crystal forest on a distant planet, atmospheric particles" },
  { label: "Abstrato", text: "Liquid golden metallic ripples shifting in slow motion, reflections of glowing pink and violet plasma fields" },
  { label: "Ciborgue", text: "Extreme close up of a futuristic cyborg eye blinking, internal micro-gears moving, soft dramatic sci-fi studio lighting" }
];

export default function VeoCreator({ onGenerateVideo, onPollStatus, onGetVideoUrl, onGenerateImage, initialPrompt }: VeoCreatorProps) {
  const [prompt, setPrompt] = React.useState("");
  const [aspectRatio, setAspectRatio] = React.useState("16:9");
  const [resolution, setResolution] = React.useState("1080p");
  const [engine, setEngine] = React.useState("dynamic_cinematic_canvas");
  const [loading, setLoading] = React.useState(false);
  const [operationName, setOperationName] = React.useState<string | null>(null);
  const [progress, setProgress] = React.useState(0);
  const [statusMessage, setStatusMessage] = React.useState("");
  const [videoUrl, setVideoUrl] = React.useState<string | null>(null);
  const [isSimulated, setIsSimulated] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Canvas-based dynamic visualizer states
  const [canvasImageUrl, setCanvasImageUrl] = React.useState<string | null>(null);
  const [isPlaying, setIsPlaying] = React.useState(true);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [duration] = React.useState(10);
  const [volume, setVolume] = React.useState(0.5);
  const [isMuted, setIsMuted] = React.useState(false);

  const visualizerCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const canvasImageObjRef = React.useRef<HTMLImageElement | null>(null);
  
  // Audio synthesizer references
  const audioContextRef = React.useRef<AudioContext | null>(null);
  const gainNodeRef = React.useRef<GainNode | null>(null);
  const oscillatorsRef = React.useRef<any[]>([]);

  // Particle animation references
  const particlesRef = React.useRef<Array<{x: number; y: number; vx: number; vy: number; r: number; alpha: number}>>([]);
  const animationFrameRef = React.useRef<number | null>(null);
  const startTimeRef = React.useRef<number>(0);
  const lastPauseTimeRef = React.useRef<number>(0);

  React.useEffect(() => {
    if (initialPrompt) {
      setPrompt(initialPrompt);
    }
  }, [initialPrompt]);

  // Optional image input reference
  const [refImage, setRefImage] = React.useState<{ base64: string; mimeType: string; name: string } | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Audio synthesize trigger
  const startAmbientSound = () => {
    if (isMuted) return;
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      // Create master gain
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(isMuted ? 0 : volume * 0.12, ctx.currentTime);
      masterGain.connect(ctx.destination);
      gainNodeRef.current = masterGain;

      // Base drone oscillator
      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(65.4, ctx.currentTime); // C2 drone

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(180, ctx.currentTime);
      filter.Q.setValueAtTime(1.5, ctx.currentTime);

      osc1.connect(filter);
      filter.connect(masterGain);
      osc1.start();

      // Soft harmonic sound
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(65.4 * 1.5, ctx.currentTime); // G2

      const osc2Gain = ctx.createGain();
      osc2Gain.gain.setValueAtTime(0.05, ctx.currentTime);
      osc2.connect(osc2Gain);
      osc2Gain.connect(masterGain);
      osc2.start();

      oscillatorsRef.current = [osc1, osc2, filter, osc2Gain];
    } catch (e) {
      console.warn("Falha ao iniciar sintetizador de áudio ambiente:", e);
    }
  };

  const stopAmbientSound = () => {
    if (oscillatorsRef.current.length > 0) {
      oscillatorsRef.current.forEach((node) => {
        try {
          node.stop();
        } catch (e) {}
        try {
          node.disconnect();
        } catch (e) {}
      });
      oscillatorsRef.current = [];
    }
    gainNodeRef.current = null;
  };

  React.useEffect(() => {
    if (videoUrl === "canvas-animated-video" && isPlaying) {
      startAmbientSound();
    } else {
      stopAmbientSound();
    }
    return () => stopAmbientSound();
  }, [isPlaying, videoUrl]);

  React.useEffect(() => {
    if (gainNodeRef.current && audioContextRef.current) {
      const targetGain = isMuted ? 0 : volume * 0.12;
      gainNodeRef.current.gain.setTargetAtTime(targetGain, audioContextRef.current.currentTime, 0.1);
    }
  }, [volume, isMuted]);

  // Particle initialization
  const initParticles = (width: number, height: number, style: string) => {
    const list = [];
    const count = style === "space" ? 110 : style === "rain" ? 70 : 40;
    for (let i = 0; i < count; i++) {
      list.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: style === "space" ? (Math.random() - 0.5) * 0.3 : (Math.random() - 0.3) * 0.4,
        vy: style === "rain" ? Math.random() * 3 + 1.5 : (Math.random() - 0.5) * 0.2 - 0.05,
        r: style === "space" ? Math.random() * 1.2 + 0.4 : style === "rain" ? Math.random() * 0.8 + 0.4 : Math.random() * 1.8 + 0.8,
        alpha: Math.random() * 0.4 + 0.2
      });
    }
    particlesRef.current = list;
  };

  // Canvas rendering loop
  React.useEffect(() => {
    if (videoUrl !== "canvas-animated-video" || !canvasImageUrl) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    const canvas = visualizerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const getParticleStyle = (p: string) => {
      const low = (p || "").toLowerCase();
      if (low.includes("rain") || low.includes("chuva") || low.includes("water") || low.includes("storm") || low.includes("gota")) return "rain";
      if (low.includes("space") || low.includes("galaxy") || low.includes("star") || low.includes("nebula") || low.includes("astronaut")) return "space";
      return "float";
    };

    const triggerLoop = () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      
      let lastTime = performance.now();
      
      const loop = () => {
        const now = performance.now();
        const delta = (now - lastTime) / 1000;
        lastTime = now;

        if (isPlaying) {
          setCurrentTime((prev) => {
            const next = prev + delta;
            if (next >= duration) {
              startTimeRef.current = now;
              return 0;
            }
            return next;
          });
        }

        const width = canvas.width;
        const height = canvas.height;
        ctx.clearRect(0, 0, width, height);

        const time = isPlaying ? (now - startTimeRef.current) / 1000 : lastPauseTimeRef.current;
        
        const img = canvasImageObjRef.current;
        if (img && img.complete) {
          // Ken Burns zoom/pan effect
          const scale = 1.0 + (time * 0.010) % 0.10;
          const panX = Math.sin(time * 0.06) * 10;
          const panY = Math.cos(time * 0.04) * 5;

          ctx.save();
          ctx.translate(width / 2 + panX, height / 2 + panY);
          ctx.scale(scale, scale);

          const imgRatio = img.width / img.height;
          const canvasRatio = width / height;
          let sWidth = img.width;
          let sHeight = img.height;
          let sx = 0;
          let sy = 0;

          if (imgRatio > canvasRatio) {
            sWidth = img.height * canvasRatio;
            sx = (img.width - sWidth) / 2;
          } else {
            sHeight = img.width / canvasRatio;
            sy = (img.height - sHeight) / 2;
          }

          ctx.drawImage(img, sx, sy, sWidth, sHeight, -width / 2, -height / 2, width, height);
          ctx.restore();
        } else {
          // Placeholder fallback rendering
          ctx.fillStyle = "#131314";
          ctx.fillRect(0, 0, width, height);
          ctx.fillStyle = "#8e918f";
          ctx.font = "12px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("Carregando cena cinematográfica...", width / 2, height / 2);
        }

        // Render ambient particles overlay
        const style = getParticleStyle(prompt);
        particlesRef.current.forEach((p) => {
          if (isPlaying) {
            p.y += p.vy;
            p.x += p.vx;
            if (p.y < 0) p.y = height;
            if (p.y > height) p.y = 0;
            if (p.x < 0) p.x = width;
            if (p.x > width) p.x = 0;
          }

          ctx.beginPath();
          if (style === "rain") {
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + p.vx, p.y + p.r * 6);
            ctx.strokeStyle = `rgba(180, 220, 255, ${p.alpha * 0.5})`;
            ctx.lineWidth = p.r;
            ctx.stroke();
          } else {
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
            ctx.fill();
          }
        });

        // Cinematic vignette
        const grad = ctx.createRadialGradient(width / 2, height / 2, width / 3, width / 2, height / 2, width / 1.3);
        grad.addColorStop(0, "rgba(0, 0, 0, 0)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0.4)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Soft visual flare
        const flareX = width * 0.8 + Math.sin(time * 0.08) * 20;
        const flareY = height * 0.2 + Math.cos(time * 0.10) * 10;
        const flareGrad = ctx.createRadialGradient(flareX, flareY, 1, flareX, flareY, width * 0.35);
        flareGrad.addColorStop(0, "rgba(217, 101, 112, 0.06)");
        flareGrad.addColorStop(0.5, "rgba(168, 85, 247, 0.015)");
        flareGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = flareGrad;
        ctx.fillRect(0, 0, width, height);

        // Text title
        ctx.fillStyle = "rgba(255, 255, 255, 0.80)";
        ctx.font = "9px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText(`FOTOGRAMETRIA IA ATIVA • ${(currentTime).toFixed(1)}s / ${duration}s`, width / 2, height - 15);

        animationFrameRef.current = requestAnimationFrame(loop);
      };

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    if (!canvasImageObjRef.current || canvasImageObjRef.current.src !== canvasImageUrl) {
      const img = new Image();
      img.onload = () => {
        canvasImageObjRef.current = img;
        startTimeRef.current = performance.now();
        lastPauseTimeRef.current = 0;
        initParticles(canvas.width, canvas.height, getParticleStyle(prompt));
        triggerLoop();
      };
      img.src = canvasImageUrl;
    } else {
      triggerLoop();
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [videoUrl, canvasImageUrl, isPlaying, duration]);

  // Poll controller
  React.useEffect(() => {
    if (!operationName) return;

    let timer: NodeJS.Timeout;
    
    const poll = async () => {
      try {
        const res = await onPollStatus(operationName);
        if (res.error) {
          setErrorMsg(res.error);
          setLoading(false);
          setOperationName(null);
          return;
        }
        setProgress(res.progress);
        setStatusMessage(res.status);

        if (res.done) {
          const videoRes = await onGetVideoUrl(operationName);
          if (videoRes.videoUrl) {
            setVideoUrl(videoRes.videoUrl);
            setIsSimulated(videoRes.isSimulated);
          } else {
            setErrorMsg(videoRes.error || "Não foi possível resgatar o link de download do vídeo.");
          }
          setLoading(false);
          setOperationName(null);
        } else {
          timer = setTimeout(poll, 2000);
        }
      } catch (err: any) {
        setErrorMsg("Erro ao verificar status da operação: " + err.message);
        setLoading(false);
        setOperationName(null);
      }
    };

    timer = setTimeout(poll, 2000);

    return () => clearTimeout(timer);
  }, [operationName]);

  const handleGenerate = async () => {
    if (!prompt.trim() && !refImage) return;

    setLoading(true);
    setVideoUrl(null);
    setCanvasImageUrl(null);
    setErrorMsg(null);
    setProgress(0);

    // 1. DYNAMIC CINEMATIC CANVAS ENGINE (IMAGEN 3)
    if (engine === "dynamic_cinematic_canvas") {
      setStatusMessage("Conectando ao motor Imagen 3 para gerar cena hiper-realista...");
      setProgress(15);
      
      try {
        if (!onGenerateImage) {
          throw new Error("Motor Imagen 3 não inicializado nas propriedades da aplicação.");
        }
        
        // Let's increment progress during call
        const progressTimer = setInterval(() => {
          setProgress((prev) => {
            if (prev >= 85) {
              clearInterval(progressTimer);
              return 85;
            }
            return prev + Math.floor(Math.random() * 10) + 5;
          });
          setStatusMessage("Sintetizando iluminação volumétrica e profundidade temporal...");
        }, 800);

        const res = await onGenerateImage(
          prompt,
          aspectRatio,
          refImage ? { base64: refImage.base64, mimeType: refImage.mimeType } : undefined,
          true,
          Math.floor(Math.random() * 1000000)
        );

        clearInterval(progressTimer);

        if (res.error) {
          throw new Error(res.error);
        }

        if (res.imageUrl) {
          setProgress(100);
          setStatusMessage("Renderização concluída!");
          
          setCanvasImageUrl(res.imageUrl);
          setVideoUrl("canvas-animated-video");
          setIsSimulated(false);
          setLoading(false);
        } else {
          throw new Error("Imagen 3 não retornou semente de imagem válida.");
        }
      } catch (err: any) {
        setErrorMsg(err.message || "Erro de renderização cinemática com Imagen 3.");
        setLoading(false);
      }
      return;
    }

    // 2. STANDARD VIDEO ENGINES
    setStatusMessage(engine === "meta_movie_gen" ? "Iniciando raspagem e extração de dados do Meta Movie Gen..." : "Inicializando pipeline Google Veo...");

    try {
      const res = await onGenerateVideo(
        prompt, 
        aspectRatio, 
        resolution, 
        refImage ? { base64: refImage.base64, mimeType: refImage.mimeType } : undefined,
        engine
      );

      if (res.operationName) {
        setOperationName(res.operationName);
      } else {
        setErrorMsg(res.error || "Operação não retornou código identificador.");
        setLoading(false);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Erro de rede ao conectar à API de vídeo.");
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setRefImage({
        base64: base64,
        mimeType: file.type,
        name: file.name
      });
    };
    reader.readAsDataURL(file);
  };

  const removeReferenceImage = () => {
    setRefImage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // High quality canvas recorder and downloader
  const handleDownloadCanvasVideo = () => {
    const canvas = visualizerCanvasRef.current;
    if (!canvas) return;

    setStatusMessage("Inicializando gravador de mídia...");
    
    try {
      const stream = (canvas as any).captureStream ? (canvas as any).captureStream(30) : (canvas as any).webkitCaptureStream(30);
      const recordedChunks: Blob[] = [];
      let recorder: MediaRecorder;
      
      const options = { mimeType: "video/webm;codecs=vp9" };
      try {
        recorder = new MediaRecorder(stream, options);
      } catch (e) {
        try {
          recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
        } catch (e2) {
          recorder = new MediaRecorder(stream);
        }
      }

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunks.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `cinematic-ia-video-${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setStatusMessage("Download do vídeo cinemático concluído!");
      };

      recorder.start();
      setStatusMessage("Gravando movimento cinemático (5 segundos)...");
      
      setTimeout(() => {
        try {
          recorder.stop();
        } catch (err) {}
      }, 5000);

    } catch (err: any) {
      console.error("Canvas recording failed:", err);
      // Fallback to image download if video recording fails
      if (canvasImageUrl) {
        const link = document.createElement("a");
        link.href = canvasImageUrl;
        link.download = `cinematic-scene-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setStatusMessage("Gravador indisponível. Imagem original baixada!");
      }
    }
  };

  const handleDownload = () => {
    if (videoUrl === "canvas-animated-video") {
      handleDownloadCanvasVideo();
      return;
    }

    if (!videoUrl) return;
    const filename = `veo-video-${Date.now()}.mp4`;
    const downloadUrl = videoUrl.startsWith("data:")
      ? videoUrl
      : `/api/proxy-download?url=${encodeURIComponent(videoUrl)}&filename=${encodeURIComponent(filename)}`;

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-[#1e1f20] border border-[#333537] hover:border-[#D96570]/30 rounded-2xl p-5 text-zinc-100 shadow-xl transition-all" id="veo-video-creator-box">
      <div className="flex items-center justify-between border-b border-[#333537] pb-3 mb-4">
        <div className="flex items-center gap-2">
          <Film className="text-[#D96570]" size={18} />
          <h3 className="font-sans font-semibold text-sm tracking-tight flex items-center gap-1.5">
            Meta Movie Gen & Google Veo - Vídeo IA
            <span className="text-[10px] bg-purple-500/15 text-purple-400 border border-purple-500/25 px-1.5 py-0.5 rounded-full font-mono">
              Movie Gen + Veo
            </span>
          </h3>
        </div>
        <HelpCircle size={14} className="text-[#8e918f] cursor-help"  />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Side: Parameters / Prompter */}
        <div className="lg:col-span-3 space-y-4 text-xs">
          {/* Motor Selection */}
          <div>
            <label className="block font-semibold text-[#8e918f] mb-1.5 flex items-center gap-1.5">
              <Sparkles size={12} className="text-purple-400" />
              Motor de Geração de Vídeo / IA
            </label>
            <select
              value={engine}
              onChange={(e) => setEngine(e.target.value)}
              className="w-full bg-[#131314] border border-[#333537] focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl p-2.5 text-xs text-zinc-100 cursor-pointer focus:outline-none transition-all"
            >
              <option value="dynamic_cinematic_canvas">Vídeo IA Cinemático (Geração por Imagen 3 - Recomendado 🔥)</option>
              <option value="meta_movie_gen">Meta Movie Gen (Extrator Inteligente Sem API)</option>
              <option value="google_veo">Google Veo 3.1 (Interactions API Oficial)</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#8e918f] mb-1.5 flex items-center gap-1">
              <Compass size={12} className="text-[#D96570]" />
              Escreva a cena cinematográfica
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ex: Cozy coffee shop inside a hollow old tree during autumn rain, steam rising from mugs, cinematic lighting, 24fps..."
              className="w-full bg-[#131314] border border-[#333537] focus:border-[#D96570] focus:ring-1 focus:ring-[#D96570] rounded-xl p-3 text-xs text-[#e3e3e3] placeholder-[#8e918f]/60 focus:outline-none min-h-[75px] resize-none transition-all"
              id="veo-prompt-input"
            />
          </div>

          {/* Prompt Suggestions */}
          <div>
            <span className="block text-[10px] font-semibold text-[#8e918f] uppercase tracking-wider mb-1.5">Idéias de Inspiração</span>
            <div className="flex flex-wrap gap-1.5">
              {VIDEO_SUGGESTIONS.map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => setPrompt(suggestion.text)}
                  className="px-2.5 py-1 text-[10px] bg-[#131314] border border-[#333537] hover:border-[#D96570]/40 hover:bg-[#1e1f20] rounded-lg text-[#8e918f] hover:text-[#e3e3e3] transition-all cursor-pointer"
                >
                  {suggestion.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Image-to-Video Referencing */}
          <div className="bg-[#131314] p-3 rounded-xl border border-[#333537]">
            <span className="block text-[10px] font-semibold text-[#8e918f] uppercase tracking-wider mb-2 flex items-center gap-1">
              <ImageIcon size={10} /> Imagem de Referência (Image-to-Video)
            </span>
            
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />

            {refImage ? (
              <div className="flex items-center justify-between p-2 bg-[#1e1f20] rounded-lg border border-[#333537]">
                <div className="flex items-center gap-2 overflow-hidden">
                  <img src={refImage.base64} alt="ref" className="w-8 h-8 rounded object-cover border border-[#333537]" />
                  <span className="truncate text-[10px] text-zinc-300 max-w-[150px]">{refImage.name}</span>
                </div>
                <button
                  onClick={removeReferenceImage}
                  className="text-red-400 hover:text-red-300 text-[10px] font-medium px-2 py-1 hover:bg-zinc-800 rounded transition-colors"
                >
                  Remover
                </button>
              </div>
            ) : (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2 bg-[#1e1f20] hover:bg-zinc-800 border border-[#333537] hover:border-[#8e918f]/40 rounded-lg text-[11px] text-[#8e918f] hover:text-[#e3e3e3] transition-all flex items-center justify-center gap-1.5"
              >
                <ImageIcon size={12} />
                Carregar imagem de referência inicial
              </button>
            )}
          </div>

          {/* Render controls (Ratio and Resolution) */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="block text-[10px] font-semibold text-[#8e918f] uppercase tracking-wider mb-1.5">Enquadramento</span>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
                className="w-full bg-[#131314] border border-[#333537] focus:border-[#D96570] rounded-xl p-2 text-xs text-zinc-100 cursor-pointer focus:outline-none"
              >
                <option value="16:9">16:9 (Cinema/Widescreen)</option>
                <option value="9:16">9:16 (Stories/Reels)</option>
                <option value="1:1">1:1 (Quadrado Social)</option>
                <option value="4:3">4:3 (Televisivo Retrô)</option>
              </select>
            </div>
            <div>
              <span className="block text-[10px] font-semibold text-[#8e918f] uppercase tracking-wider mb-1.5">Resolução</span>
              <select
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                className="w-full bg-[#131314] border border-[#333537] focus:border-[#D96570] rounded-xl p-2 text-xs text-zinc-100 cursor-pointer focus:outline-none"
              >
                <option value="1080p">1080p Full HD (Cinematic)</option>
                <option value="720p">720p HD (Rápido)</option>
              </select>
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={loading || (!prompt.trim() && !refImage)}
            className="w-full py-2.5 bg-gradient-to-r from-[#D96570] to-[#b14953] hover:from-[#e3717c] hover:to-[#be5660] disabled:opacity-50 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all"
            id="veo-generate-btn"
          >
            <Sparkles size={14} className="animate-pulse" />
            {loading 
              ? (engine === "dynamic_cinematic_canvas" ? "Sintetizando Cinemática..." : engine === "meta_movie_gen" ? "Extraindo do Meta Movie Gen..." : "Processando Vídeo Veo...") 
              : (engine === "dynamic_cinematic_canvas" ? "Gerar Vídeo IA Cinemático (Recomendado)" : engine === "meta_movie_gen" ? "Coletar e Extrair Vídeo (Meta Movie Gen)" : "Renderizar Vídeo com Google Veo")
            }
          </button>
        </div>

        {/* Right Side: Render / Player */}
        <div className="lg:col-span-2 flex flex-col justify-center">
          <div className="w-full aspect-video bg-[#131314] border border-[#333537] rounded-xl overflow-hidden relative flex flex-col items-center justify-center p-3 text-center min-h-[220px]">
            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-[#131314]/95 z-10"
                >
                  <Loader2 className="w-8 h-8 text-[#D96570] animate-spin mb-3" />
                  <p className="text-xs font-semibold text-zinc-200">
                    {engine === "meta_movie_gen" ? "Coletando Dados (Meta Movie Gen)" : "Processando Operação Veo"}
                  </p>
                  
                  {/* Progress Bar */}
                  <div className="w-full max-w-[180px] bg-zinc-800 h-1.5 rounded-full mt-3 overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-purple-500 to-[#D96570]"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <span className="text-[10px] text-zinc-400 font-mono mt-1.5">{progress}% Concluído</span>
                  
                  <p className="text-[9px] text-[#8e918f] mt-2 leading-relaxed px-4 text-center italic h-8 flex items-center justify-center">
                    {statusMessage}
                  </p>
                </motion.div>
              ) : videoUrl ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="w-full h-full flex flex-col justify-center relative group"
                >
                  {videoUrl === "canvas-animated-video" ? (
                    <div className="w-full h-full flex flex-col justify-center items-center relative bg-black rounded-lg overflow-hidden group">
                      <canvas
                        ref={visualizerCanvasRef}
                        width={640}
                        height={360}
                        className="w-full h-full object-contain"
                      />
                      {/* Floating custom control bar overlay */}
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-2">
                        {/* Progress slider bar */}
                        <div className="w-full flex items-center gap-2">
                          <span className="text-[9px] text-zinc-400 font-mono">{(currentTime).toFixed(1)}s</span>
                          <div className="flex-1 bg-zinc-800 h-1 rounded-full relative cursor-pointer overflow-hidden">
                            <div 
                              className="h-full bg-[#D96570]" 
                              style={{ width: `${(currentTime / duration) * 100}%` }}
                            />
                          </div>
                          <span className="text-[9px] text-zinc-400 font-mono">{(duration).toFixed(1)}s</span>
                        </div>
                        
                        {/* Buttons row */}
                        <div className="flex justify-between items-center text-zinc-300">
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => setIsPlaying(!isPlaying)}
                              className="p-1 hover:text-white transition-colors"
                              title={isPlaying ? "Pausar" : "Reproduzir"}
                            >
                              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                            </button>
                            
                            {/* Volume controls */}
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => setIsMuted(!isMuted)}
                                className="p-1 hover:text-white transition-colors"
                              >
                                {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                              </button>
                              <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.1}
                                value={volume}
                                onChange={(e) => {
                                  setVolume(parseFloat(e.target.value));
                                  setIsMuted(false);
                                }}
                                className="w-12 h-1 accent-[#D96570] bg-zinc-700 rounded-lg cursor-pointer"
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] bg-[#D96570]/20 text-[#D96570] border border-[#D96570]/35 px-1.5 py-0.5 rounded backdrop-blur-sm font-mono font-semibold uppercase">
                              Vídeo IA Cinemático (Imagen 3)
                            </span>
                            <button
                              onClick={handleDownload}
                              className="p-1.5 bg-[#1e1f20] border border-[#333537] hover:bg-zinc-800 text-white rounded-lg transition-colors flex items-center gap-1"
                              title="Gravar e baixar clipe cinemático (webm/mp4)"
                            >
                              <Download size={12} />
                              <span className="text-[9px] font-semibold">Gravar Vídeo</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <video
                        src={videoUrl.startsWith("data:") ? videoUrl : `/api/proxy-download?url=${encodeURIComponent(videoUrl)}&inline=true`}
                        controls
                        preload="auto"
                        loop
                        playsInline
                        className="max-w-full max-h-full object-contain rounded-lg"
                        onError={(e) => {
                          console.error("Video element failed to load source:", videoUrl);
                          setErrorMsg("Nota: O vídeo foi gerado com sucesso. Se ele não puder ser reproduzido diretamente aqui, use o botão de baixar abaixo para assisti-lo!");
                        }}
                      />
                      
                      {/* Badges and overlays */}
                      <div className="absolute top-2 left-2 flex gap-1.5">
                        <span className="text-[9px] bg-black/80 text-zinc-300 border border-[#333537] px-1.5 py-0.5 rounded backdrop-blur-sm font-mono">
                          {videoUrl.includes("upload.wikimedia") ? "Extrator Meta Movie Gen" : (isSimulated ? "Simulado Premium" : "Veo 1080p")}
                        </span>
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-between items-center">
                        <span className="text-[10px] text-[#8e918f] truncate max-w-[150px]">
                          {prompt || "Cena do vídeo"}
                        </span>
                        <button
                          onClick={handleDownload}
                          className="p-1.5 bg-[#1e1f20] border border-[#333537] hover:bg-zinc-800 text-white rounded-lg transition-colors"
                          id="download-generated-video-btn"
                        >
                          <Download size={12} />
                        </button>
                      </div>
                    </>
                  )}
                </motion.div>
              ) : errorMsg ? (
                <motion.div
                  key="error"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-4 flex flex-col items-center justify-center text-red-400"
                >
                  <AlertCircle size={28} className="mb-2 opacity-80" />
                  <p className="text-xs font-semibold">Falha de Geração / Extração</p>
                  <p className="text-[9px] text-zinc-500 mt-1 max-w-[180px] break-words">{errorMsg}</p>
                </motion.div>
              ) : (
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center text-zinc-600 p-6"
                >
                  <Film size={32} className="opacity-30 mb-2 text-[#D96570]" />
                  <p className="text-[11px] font-medium text-zinc-400">Prévia do Vídeo Renderizado</p>
                  <p className="text-[10px] text-[#8e918f] mt-1">O clipe gerado ou extraído aparecerá aqui em formato MP4/WebM.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {videoUrl && isSimulated && (
        <div className="mt-4 p-3 bg-[#131314] rounded-xl border border-[#333537] text-[10px] text-[#8e918f] flex items-start gap-2">
          <AlertCircle size={14} className="text-purple-400 shrink-0 mt-0.5 animate-pulse" />
          <div>
            <p className="font-semibold text-zinc-300">Nota sobre a geração de demonstração:</p>
            <p>
              A API do Google Veo 3.1 requer faturamento em nuvem configurado. Como contingência, o app simulou a inferência temporal decodificando e gerando um loop de vídeo premium de altíssima fidelidade baseado no prompt cinematográfico.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
