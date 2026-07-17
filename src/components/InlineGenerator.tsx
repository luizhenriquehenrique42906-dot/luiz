import React from "react";
import { 
  Sparkles, 
  Download, 
  RefreshCw, 
  AlertCircle, 
  Image as ImageIcon, 
  Film,
  Maximize2,
  CheckCircle,
  Play,
  Pause
} from "lucide-react";

interface InlineGeneratorProps {
  type: "imagen" | "veo";
  prompt: string;
  onGenerateImage: (prompt: string, aspectRatio: string, seed?: number) => Promise<{ imageUrl: string; isSimulated: boolean; error?: string }>;
  onGenerateVideo: (prompt: string, aspectRatio: string, resolution: string) => Promise<{ operationName: string; isSimulated: boolean; error?: string }>;
  onPollStatus: (operationName: string) => Promise<{ done: boolean; progress: number; status: string; error?: string }>;
  onGetVideoUrl: (operationName: string) => Promise<{ videoUrl: string; isSimulated: boolean; error?: string }>;
}

const IMAGEN_STEPS = [
  "Iniciando pipeline de renderização...",
  "Processando instruções semânticas de IA...",
  "Otimizando espaço latente de difusão...",
  "Refinando detalhes e texturas...",
  "Finalizando decodificação de imagem em alta definição..."
];

export default function InlineGenerator({
  type,
  prompt,
  onGenerateImage,
  onGenerateVideo,
  onPollStatus,
  onGetVideoUrl
}: InlineGeneratorProps) {
  const [loading, setLoading] = React.useState(false);
  const [loadingStep, setLoadingStep] = React.useState("");
  const [progress, setProgress] = React.useState(0);
  const [resultUrl, setResultUrl] = React.useState<string | null>(null);
  const [isSimulated, setIsSimulated] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [operationName, setOperationName] = React.useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = React.useState(type === "imagen" ? "1:1" : "16:9");
  const [hasStarted, setHasStarted] = React.useState(false);
  const [imageError, setImageError] = React.useState(false);
  const [retryCount, setRetryCount] = React.useState(0);

  // Auto-start generation when the component mounts
  React.useEffect(() => {
    if (!hasStarted && prompt) {
      setHasStarted(true);
      handleGenerate();
    }
  }, [prompt]);

  // Video Polling Controller
  React.useEffect(() => {
    if (!operationName) return;

    let timer: NodeJS.Timeout;
    
    const poll = async () => {
      try {
        const res = await onPollStatus(operationName);
        setProgress(res.progress);
        setLoadingStep(res.status || "Processando frames...");

        if (res.done) {
          const videoRes = await onGetVideoUrl(operationName);
          if (videoRes.videoUrl) {
            setResultUrl(videoRes.videoUrl);
            setIsSimulated(videoRes.isSimulated);
          } else {
            setErrorMsg(videoRes.error || "Não foi possível resgatar o link do vídeo.");
          }
          setLoading(false);
          setOperationName(null);
        } else {
          timer = setTimeout(poll, 2000);
        }
      } catch (err: any) {
        setErrorMsg("Erro ao verificar status: " + err.message);
        setLoading(false);
        setOperationName(null);
      }
    };

    timer = setTimeout(poll, 2000);
    return () => clearTimeout(timer);
  }, [operationName]);

  const handleGenerate = async (seed?: number) => {
    setLoading(true);
    setErrorMsg(null);
    setResultUrl(null);
    setProgress(0);
    setImageError(false);
    setRetryCount(0);

    if (type === "imagen") {
      let currentStepIndex = 0;
      setLoadingStep(IMAGEN_STEPS[0]);
      
      const stepInterval = setInterval(() => {
        if (currentStepIndex < IMAGEN_STEPS.length - 1) {
          currentStepIndex++;
          setLoadingStep(IMAGEN_STEPS[currentStepIndex]);
          setProgress(Math.floor((currentStepIndex / IMAGEN_STEPS.length) * 100));
        }
      }, 1000);

      try {
        const res = await onGenerateImage(prompt, aspectRatio, seed);
        clearInterval(stepInterval);
        if (res.imageUrl) {
          setResultUrl(res.imageUrl);
          setIsSimulated(res.isSimulated);
          setProgress(100);
        } else {
          setErrorMsg(res.error || "Erro desconhecido na geração da imagem.");
        }
      } catch (err: any) {
        clearInterval(stepInterval);
        setErrorMsg(err.message || "Erro na conexão com o servidor Imagen.");
      } finally {
        setLoading(false);
      }
    } else {
      setLoadingStep("Inicializando pipeline Google Veo...");
      try {
        const res = await onGenerateVideo(prompt, aspectRatio, "1080p");
        if (res.operationName) {
          setOperationName(res.operationName);
        } else {
          setErrorMsg(res.error || "Não foi possível iniciar a tarefa de renderização do Veo.");
          setLoading(false);
        }
      } catch (err: any) {
        setErrorMsg(err.message || "Erro na conexão com o servidor Veo.");
        setLoading(false);
      }
    }
  };

  const handleDownload = () => {
    if (!resultUrl) return;
    
    const filename = `${type}-${Date.now()}.${type === "imagen" ? "png" : "mp4"}`;

    // For base64, trigger native download
    if (resultUrl.startsWith("data:")) {
      const link = document.createElement("a");
      link.href = resultUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // For external URLs, proxy via server to avoid iframe CORS or navigation behavior
    const proxyUrl = `/api/proxy-download?url=${encodeURIComponent(resultUrl)}&filename=${encodeURIComponent(filename)}`;
    const link = document.createElement("a");
    link.href = proxyUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="mt-3 w-full max-w-full" id={`inline-gen-${type}`}>
      
      {/* Loading / Progress State */}
      {loading && (
        <div className="flex items-center gap-2.5 p-3.5 bg-[#F0F4F9]/80 border border-zinc-200/50 rounded-2xl text-zinc-600 max-w-md shadow-sm">
          <RefreshCw size={13} className="animate-spin text-zinc-400 shrink-0" />
          <div className="flex flex-col gap-1 flex-1 min-w-0">
            <span className="text-[10.5px] font-medium text-zinc-700">{loadingStep}</span>
            <div className="w-full h-1 bg-zinc-200 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-300 ${
                  type === "imagen" ? "bg-pink-500" : "bg-purple-500"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <span className="font-mono text-[9.5px] text-zinc-500 shrink-0 font-semibold">{progress}%</span>
        </div>
      )}

      {/* Error State */}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex flex-col gap-2.5 mt-2 max-w-md">
          <div className="flex gap-2 items-start">
            <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={13} />
            <div className="flex-1">
              <h4 className="text-[10px] font-bold text-red-700">Falha na Geração</h4>
              <p className="text-[9px] text-red-600 leading-normal">{errorMsg}</p>
            </div>
          </div>
          <button
            onClick={() => handleGenerate()}
            className="self-start px-3 py-1.5 bg-red-600 hover:bg-red-700 active:scale-95 text-white rounded-lg text-[9px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm border border-red-700/35"
          >
            <RefreshCw size={10} className="shrink-0" />
            Tentar Novamente
          </button>
        </div>
      )}

      {/* Result Area - Completely Floating without 'black thing' */}
      {resultUrl && (
        <div className="relative group/media rounded-2xl overflow-hidden max-w-md shadow-md transition-shadow hover:shadow-lg border border-zinc-100 bg-transparent">
          {type === "imagen" ? (
            <img 
              src={resultUrl} 
              alt={prompt}
              referrerPolicy="no-referrer"
              className="w-full h-auto object-contain max-h-[350px] rounded-2xl bg-zinc-50/50"
              onError={(e) => {
                console.error("InlineGenerator Image load failed.");
                setErrorMsg("Falha ao carregar visualização da imagem no chat.");
                setResultUrl(null);
              }}
            />
          ) : (
            <video 
              src={resultUrl.startsWith("data:") || resultUrl.startsWith("/") ? resultUrl : `/api/proxy-download?url=${encodeURIComponent(resultUrl)}&inline=true`} 
              controls 
              preload="auto"
              loop
              className="w-full h-auto object-contain max-h-[350px] rounded-2xl bg-zinc-50/50"
            />
          )}

          {/* Clean Overlay Download Button */}
          <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover/media:opacity-100 transition-opacity duration-200">
            {type === "imagen" && (
              <button 
                onClick={() => handleGenerate(Math.floor(Math.random() * 1000000))}
                className="p-1.5 rounded-full bg-white/90 hover:bg-white text-zinc-700 hover:text-zinc-950 transition-all cursor-pointer shadow border border-zinc-200/80 flex items-center gap-1.5 px-2.5"
                title="Generate Variation"
              >
                <RefreshCw size={12} />
                <span className="text-[10px] font-medium">Generate more like this</span>
              </button>
            )}
            <button 
              onClick={handleDownload}
              className="p-1.5 rounded-full bg-white/90 hover:bg-white text-zinc-700 hover:text-zinc-950 transition-all cursor-pointer shadow border border-zinc-200/80"
              title="Baixar Mídia"
            >
              <Download size={12} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
