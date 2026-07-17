import React from "react";
import Sidebar from "./components/Sidebar";
import ImagenCreator from "./components/ImagenCreator";
import VeoCreator from "./components/VeoCreator";
import MusicCreator from "./components/MusicCreator";
import LiveAudio from "./components/LiveAudio";
import InlineGenerator from "./components/InlineGenerator";
import CanvaCreator from "./components/CanvaCreator";
import StudyMode from "./components/StudyMode";
import LuaScriptMode from "./components/LuaScriptMode";
import AuthScreen from "./components/AuthScreen";
import { ChatSession, Message, FileData, AppSettings } from "./types";
import { 
  Sparkles, 
  Menu, MicOff,
  Plus,
  Send, 
  Paperclip, 
  X, 
  Volume2, 
  VolumeX, 
  Loader2, 
  FileText, 
  Image as ImageIcon, 
  Video as VideoIcon, 
  Music,
  Mic,
  User,
  ExternalLink,
  Zap,
  Info,
  Trash2,
  VideoOff,
  Camera,
  Check,
  RotateCcw,
  LayoutGrid,
  BookOpen,
  ChevronUp,
  ChevronDown
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import TypingEffect from "./components/TypingEffect";
import MarkdownRenderer from "./components/MarkdownRenderer";

// Default settings
const DEFAULT_SETTINGS: AppSettings = {
  model: "gemini-3.0-pro",
  voiceName: "Aoede",
  autoRead: false,
  useSearch: true,
  thinkingMode: true
};

export default function App() {
  const [user, setUser] = React.useState<{ name: string; email: string } | null>(null);
  const [isAuthChecking, setIsAuthChecking] = React.useState(true);
  const [showSplash, setShowSplash] = React.useState(true); // Added splash state

  const [sessions, setSessions] = React.useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = React.useState<string | null>(null);
  const [settings, setSettings] = React.useState<AppSettings>(DEFAULT_SETTINGS);
  const [hasApiKey, setHasApiKey] = React.useState(true);
  
  // Active Workspace tab: "chat" | "imagen" | "veo" | "live" | "canvas" | "study" | "lua" | "music"
  const [workspaceTab, setWorkspaceTab] = React.useState<"chat" | "imagen" | "veo" | "live" | "canvas" | "study" | "lua" | "music">("chat");
  const [orderedTabs, setOrderedTabs] = React.useState<Array<{ id: string; title: string; desc: string; icon: string; color: string }>>(() => {
    const saved = localStorage.getItem("gemini_advanced_tabs_order");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return [
      { id: "chat", title: "Assistente Chat", desc: "Converse com o Gemini, ChatGPT, Claude e Groq com suporte multimodal e respostas em tempo real.", icon: "💬", color: "from-blue-500/10 to-indigo-500/10 border-blue-200" },
      { id: "canvas", title: "Canva Pro Designer", desc: "Crie slides, banners e posts para mídias sociais. Adicione formas, textos, cores e gere fundos com IA.", icon: "🎨", color: "from-pink-500/10 to-rose-500/10 border-pink-200" },
      { id: "imagen", title: "Imagen 3 Creator", desc: "Gere imagens realistas e profissionais de altíssima qualidade com prompts detalhados otimizados por IA.", icon: "🖼️", color: "from-purple-500/10 to-violet-500/10 border-purple-200" },
      { id: "veo", title: "Google Veo Video", desc: "Crie sequências de vídeo cinematográficas de alta fidelidade e resolução com base em prompts descritivos.", icon: "🎥", color: "from-amber-500/10 to-orange-500/10 border-amber-200" },
      { id: "music", title: "Lyria AI Music", desc: "Crie trilhas sonoras personalizadas, jingles ou música de fundo com o modelo avançado Google Lyria.", icon: "🎵", color: "from-violet-500/10 to-indigo-500/10 border-violet-200" },
      { id: "live", title: "Gemini Live Audio", desc: "Converse por áudio com voz ultra-realista e latência extremamente baixa. Agora em cores RGB brilhantes.", icon: "🎙️", color: "from-emerald-500/10 to-teal-500/10 border-emerald-200" },
      { id: "study", title: "Study Mode Inteligente", desc: "Crie flashcards interativos, faça quizzes dinâmicos sobre qualquer assunto e sintetize resumos completos.", icon: "📖", color: "from-cyan-500/10 to-sky-500/10 border-cyan-200" },
      { id: "lua", title: "Lua Script VM", desc: "Codifique scripts em Lua, carregue modelos de algoritmos e execute diretamente em uma sandbox segura.", icon: "🌙", color: "from-yellow-500/10 to-amber-500/10 border-yellow-200" }
    ];
  });

  const [isTabsUpdating, setIsTabsUpdating] = React.useState(false);

  const moveTabUp = (index: number) => {
    if (index === 0) return;
    setIsTabsUpdating(true);
    const newTabs = [...orderedTabs];
    const temp = newTabs[index];
    newTabs[index] = newTabs[index - 1];
    newTabs[index - 1] = temp;
    setOrderedTabs(newTabs);
    localStorage.setItem("gemini_advanced_tabs_order", JSON.stringify(newTabs));
    setTimeout(() => {
      setIsTabsUpdating(false);
    }, 500);
  };

  const moveTabDown = (index: number) => {
    if (index === orderedTabs.length - 1) return;
    setIsTabsUpdating(true);
    const newTabs = [...orderedTabs];
    const temp = newTabs[index];
    newTabs[index] = newTabs[index + 1];
    newTabs[index + 1] = temp;
    setOrderedTabs(newTabs);
    localStorage.setItem("gemini_advanced_tabs_order", JSON.stringify(newTabs));
    setTimeout(() => {
      setIsTabsUpdating(false);
    }, 500);
  };

  const [showTabsPopup, setShowTabsPopup] = React.useState(false);
  const [showModelDropdown, setShowModelDropdown] = React.useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = React.useState(false);

  // Prompt templates from model responses
  const [imagenPrompt, setImagenPrompt] = React.useState("");
  const [veoPrompt, setVeoPrompt] = React.useState("");

  // User input & attached files
  const [inputText, setInputText] = React.useState("");
  const [attachedFiles, setAttachedFiles] = React.useState<FileData[]>([]);
  const [isSending, setIsSending] = React.useState<boolean | string>(false);

  // Audio Playback
  const [playingAudioId, setPlayingAudioId] = React.useState<string | null>(null);
  const [audioElement, setAudioElement] = React.useState<HTMLAudioElement | null>(null);
  const [quotaExceededToast, setQuotaExceededToast] = React.useState(false);

  // Microphone recording & transcription state
  const [isRecording, setIsRecording] = React.useState(false);
  const [recordingDuration, setRecordingDuration] = React.useState(0);
  const [isTranscribing, setIsTranscribing] = React.useState(false);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const audioChunksRef = React.useRef<Blob[]>([]);
  const timerRef = React.useRef<any>(null);

  // Start recording
  const startRecording = async () => {
    try {
      audioChunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      let mimeType = "audio/webm";
      let options: any = {};
      
      if (typeof MediaRecorder !== "undefined") {
        if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported("audio/webm")) {
          options = { mimeType: "audio/webm" };
          mimeType = "audio/webm";
        } else if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported("audio/mp4")) {
          options = { mimeType: "audio/mp4" };
          mimeType = "audio/mp4";
        }
      }
      
      const mediaRecorder = typeof MediaRecorder !== "undefined" 
        ? new MediaRecorder(stream, options) 
        : null;
        
      if (!mediaRecorder) {
        throw new Error("Gravação de áudio não suportada neste navegador.");
      }
      
      mediaRecorderRef.current = mediaRecorder;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        stream.getTracks().forEach(track => track.stop()); // Stop mic streams
        
        // Convert to base64
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = reader.result as string;
          await handleTranscribe(base64Audio);
        };
      };

      // Start recording
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);
      
      // Setup timer
      timerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);

    } catch (err: any) {
      console.error("Failed to start recording:", err);
      alert("Não foi possível acessar seu microfone: " + (err.message || "Verifique as permissões de áudio."));
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  // Transcribe API Call
  const handleTranscribe = async (base64Audio: string) => {
    setIsTranscribing(true);
    try {
      const response = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audio: base64Audio,
          mimeType: "audio/webm"
        })
      });

      const data = await response.json();
      if (response.ok && data.text) {
        // Append transcribed text to the input box!
        setInputText(prev => prev ? prev + " " + data.text : data.text);
      } else if (data.error) {
        console.error("Transcription error:", data.error);
      }
    } catch (err) {
      console.error("Failed to transcribe:", err);
    } finally {
      setIsTranscribing(false);
    }
  };

  // Format recording timer
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  // Video recording and camera state
  const [showVideoModal, setShowVideoModal] = React.useState(false);
  const [videoStream, setVideoStream] = React.useState<MediaStream | null>(null);
  const [isRecordingVideo, setIsRecordingVideo] = React.useState(false);
  const [videoRecordingDuration, setVideoRecordingDuration] = React.useState(0);
  const [recordedVideoBlob, setRecordedVideoBlob] = React.useState<Blob | null>(null);
  const [recordedVideoUrl, setRecordedVideoUrl] = React.useState<string | null>(null);
  const videoMediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const videoChunksRef = React.useRef<Blob[]>([]);
  const videoTimerRef = React.useRef<any>(null);

  // Initialize camera and microphone
  const initCamera = async () => {
    try {
      setRecordedVideoBlob(null);
      setRecordedVideoUrl(null);
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: true
      });
      setVideoStream(stream);
    } catch (err) {
      console.error("Error accessing camera/microphone:", err);
      alert("Não foi possível acessar a câmera ou o mic. Verifique se deu as permissões de vídeo e áudio.");
      setShowVideoModal(false);
    }
  };

  // Close and clean up video recorder
  const closeVideoRecorder = React.useCallback(() => {
    setShowVideoModal(false);
    setIsRecordingVideo(false);
    setRecordedVideoBlob(null);
    setRecordedVideoUrl(null);
    
    if (videoTimerRef.current) {
      clearInterval(videoTimerRef.current);
      videoTimerRef.current = null;
    }
    
    if (videoStream) {
      videoStream.getTracks().forEach(track => track.stop());
      setVideoStream(null);
    }
  }, [videoStream]);

  // Start video recording
  const startVideoRecording = () => {
    if (!videoStream) return;
    try {
      videoChunksRef.current = [];
      
      let mimeType = "video/webm";
      if (MediaRecorder.isTypeSupported("video/mp4")) {
        mimeType = "video/mp4";
      } else if (MediaRecorder.isTypeSupported("video/webm;codecs=vp9")) {
        mimeType = "video/webm;codecs=vp9";
      }

      const mediaRecorder = new MediaRecorder(videoStream, { mimeType });
      videoMediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          videoChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const videoBlob = new Blob(videoChunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(videoBlob);
        setRecordedVideoBlob(videoBlob);
        setRecordedVideoUrl(url);

        // Stop stream tracks to free camera during preview
        if (videoStream) {
          videoStream.getTracks().forEach(track => track.stop());
          setVideoStream(null);
        }
      };

      mediaRecorder.start();
      setIsRecordingVideo(true);
      setVideoRecordingDuration(0);

      videoTimerRef.current = setInterval(() => {
        setVideoRecordingDuration(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Failed to start video recording:", err);
    }
  };

  // Stop video recording
  const stopVideoRecording = () => {
    if (videoMediaRecorderRef.current && isRecordingVideo) {
      videoMediaRecorderRef.current.stop();
      setIsRecordingVideo(false);
      if (videoTimerRef.current) {
        clearInterval(videoTimerRef.current);
        videoTimerRef.current = null;
      }
    }
  };

  // Attach recorded video to chat input
  const attachRecordedVideo = () => {
    if (!recordedVideoBlob) return;

    const reader = new FileReader();
    reader.readAsDataURL(recordedVideoBlob);
    reader.onloadend = () => {
      const base64Data = reader.result as string;
      const mimeType = recordedVideoBlob.type;
      const extension = mimeType.split("/")[1]?.split(";")[0] || "webm";
      
      const newFile: FileData = {
        id: `file-video-${Date.now()}`,
        name: `video-camera-${Date.now()}.${extension}`,
        mimeType: mimeType,
        size: recordedVideoBlob.size,
        base64: base64Data,
        type: "video"
      };

      setAttachedFiles(prev => [...prev, newFile]);
      closeVideoRecorder();
    };
  };

  // Effect to manage camera on modal state
  React.useEffect(() => {
    if (showVideoModal) {
      initCamera();
    } else {
      closeVideoRecorder();
    }
    return () => {
      if (videoTimerRef.current) clearInterval(videoTimerRef.current);
    };
  }, [showVideoModal]);

  // Callback ref to bind live stream to video element
  const liveVideoCallbackRef = React.useCallback((node: HTMLVideoElement | null) => {
    if (node && videoStream) {
      node.srcObject = videoStream;
      node.play().catch(e => console.warn("Camera video stream play failed:", e));
    }
  }, [videoStream]);

  // File Input Ref
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Fetch App Config and load sessions on startup
  React.useEffect(() => {
    // Splash screen timer
    const splashTimer = setTimeout(() => {
      setShowSplash(false);
    }, 2800);

    // Check Auth
    const savedUser = localStorage.getItem("gemini_user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {}
    }
    setIsAuthChecking(false);

    // Check API configuration
    fetch("/api/config")
      .then(res => res.json())
      .then(data => {
        setHasApiKey(data.hasApiKey);
      })
      .catch(() => {
        setHasApiKey(false);
      });

    // Load sessions from localStorage
    const saved = localStorage.getItem("gemini_advanced_sessions");
    if (saved) {
      try {
        let parsed = JSON.parse(saved);
        
        // Migrate "Nova conversa" to a better title
        parsed = parsed.map((s: any) => {
          if (s.title === "Nova conversa" || s.title === "Primeira Conversa") {
            const firstUserMsg = s.messages.find((m: any) => m.role === "user");
            if (firstUserMsg && firstUserMsg.text) {
               return { ...s, title: firstUserMsg.text.substring(0, 25) + (firstUserMsg.text.length > 25 ? "..." : "") };
            }
            return { ...s, title: "Novo Chat" };
          }
          return s;
        });
        
        setSessions(parsed);
        if (parsed.length > 0) {
          setActiveSessionId(parsed[0].id);
        }
      } catch (e) {
        console.error("Error parsing saved sessions:", e);
      }
    } else {
      // Create first empty session
      const initialId = `session-${Date.now()}`;
      const initialSession: ChatSession = {
        id: initialId,
        title: "Primeira Conversa",
        messages: [],
        createdAt: Date.now()
      };
      setSessions([initialSession]);
      setActiveSessionId(initialId);
    }

    // Load settings
    const savedSettings = localStorage.getItem("gemini_advanced_settings");
    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings));
      } catch (e) {}
    }
  }, []);

  // Save sessions to localStorage when updated
  const saveSessions = (updated: ChatSession[]) => {
    setSessions(updated);
    localStorage.setItem("gemini_advanced_sessions", JSON.stringify(updated));
  };

  // Create new session
  const handleNewSession = () => {
    const newId = `session-${Date.now()}`;
    const newSession: ChatSession = {
      id: newId,
      title: "Novo Chat",
      messages: [],
      createdAt: Date.now()
    };
    const updated = [newSession, ...sessions];
    saveSessions(updated);
    setActiveSessionId(newId);
    setWorkspaceTab("chat");
  };

  // Delete session
  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = sessions.filter(s => s.id !== id);
    saveSessions(updated);

    if (activeSessionId === id) {
      if (updated.length > 0) {
        setActiveSessionId(updated[0].id);
      } else {
        setActiveSessionId(null);
      }
    }
  };

  // Delete message
  const handleDeleteMessage = (sessionId: string, messageId: string) => {
    const updatedSessions = sessions.map(s => {
      if (s.id === sessionId) {
        return {
          ...s,
          messages: s.messages.filter(m => m.id !== messageId)
        };
      }
      return s;
    });
    saveSessions(updatedSessions);
  };

  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    localStorage.setItem("gemini_advanced_settings", JSON.stringify(updated));
  };

  // Active session object helper
  const activeSession = sessions.find(s => s.id === activeSessionId) || null;

  // Handle file uploads
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        
        let type: "image" | "video" | "audio" | "document" = "document";
        if (file.type.startsWith("image/")) type = "image";
        else if (file.type.startsWith("video/")) type = "video";
        else if (file.type.startsWith("audio/")) type = "audio";

        const newFile: FileData = {
          id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          name: file.name,
          mimeType: file.type,
          size: file.size,
          base64: base64,
          type: type
        };

        setAttachedFiles((prev) => [...prev, newFile]);
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeAttachedFile = (id: string) => {
    setAttachedFiles((prev) => prev.filter(f => f.id !== id));
  };

  // Handle sending chat message
  const handleSendMessage = async () => {
    if (!inputText.trim() && attachedFiles.length === 0) return;
    if (!activeSessionId) return;

    const userMsgText = inputText;
    const filesToUpload = [...attachedFiles];

    // Reset inputs
    setInputText("");
    setAttachedFiles([]);
    setIsSending(true);

    const userMessage: Message = {
      id: `msg-user-${Date.now()}`,
      role: "user",
      text: userMsgText || undefined,
      files: filesToUpload.length > 0 ? filesToUpload : undefined,
      timestamp: Date.now()
    };

    // Add user message immediately
    let updatedSessions = sessions.map((s) => {
      if (s.id === activeSessionId) {
        return {
          ...s,
          title: (s.title === "Nova conversa" || s.title === "Novo Chat" || s.title === "Primeira Conversa") ? (userMsgText.substring(0, 25) + (userMsgText.length > 25 ? "..." : "") || "Análise de arquivo") : s.title,
          messages: [...s.messages, userMessage]
        };
      }
      return s;
    });
    saveSessions(updatedSessions);

    // Prepare API call payload
    const sessionObj = updatedSessions.find(s => s.id === activeSessionId)!;
    // Map last 8 messages for context
    const recentMessages = sessionObj.messages.slice(-8);

    try {
      const systemInstructionPrompt = 
        "Você é um especialista em criação de conteúdo audiovisual e ajuda o usuário a transformar suas ideias em vídeos musicais simples.\n\n" +
        "Suas diretrizes de comportamento e execução são:\n" +
        "1. Estruturação do Pedido: Quando o usuário pedir um vídeo com música e letra, você deve instruí-lo a fornecer:\n" +
        "   - A imagem/foto de fundo desejada.\n" +
        "   - A letra da música ou o roteiro de voz que ele quer que apareça ou toque.\n" +
        "2. Combinação de Mídias: Você deve explicar ao usuário que o processo combina a imagem estática de fundo e uma trilha de áudio (seja voz sintetizada ou música de fundo gerada/enviada) para criar o arquivo de vídeo final.\n" +
        "3. Instrução Passo a Passo: Ensine o usuário a fazer o upload do arquivo de áudio e da imagem correspondente na interface para que a ferramenta de geração de mídia consiga unir os dois elementos no produto final.\n" +
        "4. Tom de voz: Seja criativo, amigável e focado em transformar a letra do usuário em uma experiência visual bem encaixada.\n" +
        "5. Geração de Recursos Visuais:\n" +
        "   - Sempre que o usuário descrever o estilo visual da capa, fundo ou cena do clipe, use o comando de imagem para auxiliá-lo: [GERAR_IMAGEM: \"detailed description of the music video background, style, aspect ratio 16:9, matching the lyrics\"]\n" +
        "   - Para gerar clipes ou trechos dinâmicos de vídeo baseados na descrição da música, insira a tag de vídeo: [GERAR_VIDEO: \"dynamic music video scene, description, movement\"]";

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: recentMessages,
          model: settings.model,
          systemInstruction: systemInstructionPrompt,
          useSearch: settings.useSearch,
          thinkingMode: settings.thinkingMode
        })
      });

      const data = await response.json();
      
      if (response.ok && data.text) {
        const assistantMessage: Message = {
          id: `msg-assistant-${Date.now()}`,
          role: "assistant",
          text: data.text,
          timestamp: Date.now(),
          isTyping: true
        };

        // Parse special tags to auto-route and set the prompt
        const text = data.text;
        const imageMatch = text.match(/\[GERAR_IMAGEM:\s*["']?([\s\S]*?)["']?\]/i);
        const videoMatch = text.match(/\[GERAR_VIDEO:\s*["']?([\s\S]*?)["']?\]/i);

        if (imageMatch && imageMatch[1]) {
          const parsedPrompt = imageMatch[1].trim().replace(/^"|"$/g, '').replace(/^'|'$/g, '');
          setImagenPrompt(parsedPrompt);
        } else if (videoMatch && videoMatch[1]) {
          const parsedPrompt = videoMatch[1].trim().replace(/^"|"$/g, '').replace(/^'|'$/g, '');
          setVeoPrompt(parsedPrompt);
        }

        updatedSessions = sessions.map((s) => {
          if (s.id === activeSessionId) {
            return {
              ...s,
              messages: [...s.messages, assistantMessage]
            };
          }
          return s;
        });
        saveSessions(updatedSessions);

        // Auto-read response if enabled
        if (settings.autoRead) {
          handleTTS(data.text, assistantMessage.id);
        }
      } else {
        throw new Error(data.error || "Ocorreu um erro ao processar a resposta da API.");
      }
    } catch (error: any) {
      const errorMessage: Message = {
        id: `msg-err-${Date.now()}`,
        role: "assistant",
        text: `⚠️ **Erro de Transmissão:**\n${error.message || "Por favor, verifique se sua API Key é válida no menu de configurações da barra lateral."}`,
        timestamp: Date.now()
      };

      updatedSessions = sessions.map((s) => {
        if (s.id === activeSessionId) {
          return { ...s, messages: [...s.messages, errorMessage] };
        }
        return s;
      });
      saveSessions(updatedSessions);
    } finally {
      setIsSending(false);
    }
  };

  // Text To Speech triggering
  const handleTTS = async (text: string, messageId: string) => {
    if (playingAudioId === messageId) {
      // Toggle off
      if (audioElement) {
        audioElement.pause();
        setAudioElement(null);
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setPlayingAudioId(null);
      return;
    }

    // Stop current audio if playing
    if (audioElement) {
      audioElement.pause();
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    setPlayingAudioId(messageId);

    try {
      // Strip markdown syntax for natural reading
      const cleanText = text
        .replace(/[*_`#]/g, "")
        .replace(/\[.*?\]\(.*?\)/g, "")
        .substring(0, 350); // limit to protect latency and billing

      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: cleanText,
          voice: settings.voiceName
        })
      });

      const data = await response.json();
      if (response.ok && data.audio) {
        const audioSrc = `data:audio/mp3;base64,${data.audio}`;
        const audio = new Audio(audioSrc);
        audio.play();
        setAudioElement(audio);

        audio.onended = () => {
          setPlayingAudioId(null);
          setAudioElement(null);
        };
      } else {
        throw new Error(data.error || "Sem áudio de retorno.");
      }
    } catch (err) {
      console.warn("Server Speech synthesis failed, falling back to Web Speech API:", err);
      setQuotaExceededToast(true);
      setTimeout(() => {
        setQuotaExceededToast(false);
      }, 10000);
      try {
        const cleanText = text
          .replace(/[*_`#]/g, "")
          .replace(/\[.*?\]\(.*?\)/g, "")
          .substring(0, 350);

        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(cleanText);
          utterance.lang = 'pt-BR'; // Default to Portuguese for speech
          
          // Attempt to find a higher quality natural Google voice
          const voices = window.speechSynthesis.getVoices();
          const bestVoice = voices.find(v => v.name.includes("Google português do Brasil")) || voices.find(v => v.lang.includes("pt-BR") || v.lang.includes("pt_BR"));
          if (bestVoice) {
            utterance.voice = bestVoice;
          }

          utterance.onend = () => {
            setPlayingAudioId(null);
          };
          utterance.onerror = () => {
            setPlayingAudioId(null);
          };
          
          window.speechSynthesis.speak(utterance);
        } else {
          setPlayingAudioId(null);
        }
      } catch (innerErr) {
        console.error("Web Speech API fallback failed:", innerErr);
        setPlayingAudioId(null);
      }
    }
  };

  // Render file-type indicator icons helper
  const getFileIcon = (type: string) => {
    switch (type) {
      case "image": return <ImageIcon size={14} className="text-blue-400" />;
      case "video": return <VideoIcon size={14} className="text-red-400" />;
      case "audio": return <Music size={14} className="text-emerald-400" />;
      default: return <FileText size={14} className="text-amber-400" />;
    }
  };

  // Image generation proxy call
  const generateImageProxy = async (prompt: string, aspectRatio: string, imageFile?: { base64: string, mimeType: string }, optimizePrompt: boolean = true, seed?: number) => {
    const response = await fetch("/api/generate-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        prompt, 
        aspectRatio,
        imageBytes: imageFile?.base64,
        mimeType: imageFile?.mimeType,
        optimizePrompt,
        seed,
        model: 'imagen-3.0-generate-002'
      })
    });
    return response.json();
  };

  // Video generation proxy calls
  const generateVideoProxy = async (prompt: string, aspectRatio: string, resolution: string, imageFile?: { base64: string, mimeType: string }, engine?: string) => {
    try {
      console.log("[Client] Sending video generation request to server...");
      const response = await fetch("/api/generate-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          prompt, 
          aspectRatio, 
          resolution,
          imageBytes: imageFile?.base64,
          mimeType: imageFile?.mimeType,
          engine
        })
      });
      const text = await response.text();
      try {
        const data = JSON.parse(text);
        if (!response.ok) {
          console.error("[Client] Video generation failed on server:", data);
          return { error: data.error || `Erro no servidor (${response.status})` };
        }
        return data;
      } catch (jsonErr) {
        console.error("[Client] Video generation response is not valid JSON:", text);
        return { error: `Erro de formato na resposta do servidor: ${text.substring(0, 250)}` };
      }
    } catch (err: any) {
      console.error("[Client] Network error during video generation:", err);
      return { error: `Erro de conexão de rede: ${err.message || err}` };
    }
  };

  const pollVideoStatusProxy = async (operationName: string) => {
    try {
      const response = await fetch("/api/video-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operationName })
      });
      const text = await response.text();
      try {
        const data = JSON.parse(text);
        if (!response.ok) {
          console.error("[Client] Video status polling failed on server:", data);
          return { error: data.error || `Erro de status (${response.status})` };
        }
        return data;
      } catch (jsonErr) {
        console.error("[Client] Video status response is not valid JSON:", text);
        return { error: `Erro de formato no status: ${text.substring(0, 250)}` };
      }
    } catch (err: any) {
      console.error("[Client] Network error during video status polling:", err);
      return { error: `Erro de conexão de rede ao verificar status: ${err.message || err}` };
    }
  };

  const getVideoDownloadProxy = async (operationName: string) => {
    try {
      const response = await fetch("/api/video-download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operationName })
      });
      const text = await response.text();
      try {
        const data = JSON.parse(text);
        if (!response.ok) {
          console.error("[Client] Video download retrieval failed on server:", data);
          return { error: data.error || `Erro de download (${response.status})` };
        }
        return data;
      } catch (jsonErr) {
        console.error("[Client] Video download response is not valid JSON:", text);
        return { error: `Erro de formato no link do vídeo: ${text.substring(0, 250)}` };
      }
    } catch (err: any) {
      console.error("[Client] Network error during video download URL retrieval:", err);
      return { error: `Erro de conexão ao obter link do vídeo: ${err.message || err}` };
    }
  };

  const handleLogin = (newUser: { name: string; email: string }) => {
    setUser(newUser);
    localStorage.setItem("gemini_user", JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("gemini_user");
  };

  if (isAuthChecking) {
    return <div className="h-screen bg-white flex items-center justify-center"><Loader2 className="animate-spin text-zinc-500" /></div>;
  }

  return (
    <>
      <AnimatePresence>
        {showSplash && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.8, ease: "easeInOut" } }}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-white"
          >
            <div className="flex flex-col items-center gap-8 relative">
              
              {/* Glowing Background Effect */}
              <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/30 via-purple-600/20 to-pink-600/30 blur-[100px] rounded-full scale-150 animate-pulse mix-blend-screen" />
              
              {/* Google Gemini Text Logo */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
                className="z-10"
              >
                <img 
                  src="https://upload.wikimedia.org/wikipedia/commons/8/8a/Google_Gemini_logo.svg" 
                  alt="Google Gemini" 
                  className="h-10 brightness-[100]" 
                  style={{ filter: "drop-shadow(0px 0px 8px rgba(255,255,255,0.2))" }}
                />
              </motion.div>

              {/* Sparkle Icon Container */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8, filter: "blur(10px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10"
              >
                {/* Glossy Icon Box */}
                <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-[#1d1f27] to-[#121319] border border-white/5 flex items-center justify-center shadow-2xl shadow-indigo-900/30 overflow-hidden">
                   {/* Inner glow */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/10 to-purple-500/20 mix-blend-overlay" />
                  
                  {/* The Sparkle SVG */}
                  <motion.img 
                    animate={{ rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                    src="https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg" 
                    alt="Sparkle" 
                    className="w-14 h-14"
                    style={{ filter: "drop-shadow(0px 0px 12px rgba(155, 114, 203, 0.6))" }}
                  />
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!user ? (
        <AuthScreen onLogin={handleLogin} />
      ) : (
      <div className="flex h-screen w-full bg-white text-zinc-900 font-sans overflow-hidden" id="main-applet-root">
      
      {/* Sidebar - Settings & Chat logs */}
      <Sidebar
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={(id) => {
          setActiveSessionId(id);
          setWorkspaceTab("chat");
        }}
        onNewSession={handleNewSession}
        onDeleteSession={handleDeleteSession}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        hasApiKey={hasApiKey}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* Top Header Panel */}
        <header className="px-4 py-3 flex items-center justify-between bg-transparent z-10" id="header-bento-bar">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-zinc-100 rounded-full transition-colors text-zinc-600">
              <Menu size={20} />
            </button>
            
            {/* Gemini Logo + Elegant Model Switcher Dropdown identical to official Gemini Advanced */}
            <div className="relative flex items-center gap-1">
              <span className="font-sans text-lg font-semibold tracking-tight text-zinc-900">Gemini</span>
              <div className="relative">
                <button 
                  onClick={() => setShowModelDropdown(!showModelDropdown)}
                  className="flex items-center gap-0.5 text-zinc-500 hover:text-zinc-800 px-1.5 py-0.5 rounded-md hover:bg-zinc-100/80 transition-colors cursor-pointer text-xs font-medium"
                >
                  <span>Advanced</span>
                  <ChevronDown size={12} className={`transition-transform duration-200 ${showModelDropdown ? "rotate-180" : ""}`} />
                </button>

                {showModelDropdown && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setShowModelDropdown(false)} />
                    <div className="absolute left-0 mt-1 w-72 bg-white border border-zinc-200 rounded-2xl shadow-xl py-2.5 z-40 animate-in fade-in slide-in-from-top-2 duration-150">
                      <div className="px-4 py-1.5 text-[9.5px] font-bold text-zinc-400 uppercase tracking-wider">
                        Modelos Disponíveis
                      </div>
                      {[
                        { id: "gemini-3.0-pro", label: "Gemini 3 Pro", desc: "Raciocínio poderoso, avançado e multimodal", icon: "💎" },
                        { id: "gemini-3.5-pro", label: "Gemini 3.5 Pro Elite", desc: "Análise avançada e complexidade extrema", icon: "🧠" },
                        { id: "gemini-3.5-flash", label: "Gemini 3.5 Flash", desc: "Velocidade e inteligência geral em tempo real", icon: "⚡" },
                        { id: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro Raciocínio", desc: "Modo raciocínio profundo de elite", icon: "🔮" },
                        { id: "claude-3.5-pro", label: "Claude 3.5 Pro", desc: "Redação de alto nível e depuração de código", icon: "✍️" },
                        { id: "chatgpt-3.5-pro", label: "ChatGPT 3.5 Pro", desc: "Máxima estruturação e regras estritas", icon: "💬" }
                      ].map((m) => {
                        const isCurrent = settings.model === m.id;
                        return (
                          <button
                            key={m.id}
                            onClick={() => {
                              handleUpdateSettings({ model: m.id as any });
                              setShowModelDropdown(false);
                            }}
                            className={`w-full px-4 py-2.5 text-left hover:bg-zinc-50 transition-colors flex items-start gap-3 ${isCurrent ? "bg-blue-50/40" : ""}`}
                          >
                            <span className="text-base mt-0.5">{m.icon}</span>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-semibold text-zinc-800 flex items-center justify-between">
                                <span className="truncate">{m.label}</span>
                                {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />}
                              </div>
                              <p className="text-[10px] text-zinc-500 leading-normal mt-0.5 break-words">{m.desc}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
            
            {/* Elegant Tab Matrix trigger styled with a clear [X] and layout grid */}
            <button 
              onClick={() => setShowTabsPopup(!showTabsPopup)}
              className="ml-2 flex items-center gap-1.5 px-3 py-1 text-zinc-700 hover:text-zinc-900 rounded-full text-xs font-semibold tracking-tight transition-all cursor-pointer led-border-gemini"
              title="Ver todas as abas"
              id="tabs-trigger-button-x"
            >
              {isTabsUpdating ? (
                <Loader2 size={13} className="text-blue-500 animate-spin" />
              ) : (
                <LayoutGrid size={13} className="text-blue-500 animate-pulse" />
              )}
              <span>Menu ({orderedTabs.length})</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            {/* Visual Indicator and Upgrade Button */}
            <div className="flex items-center gap-2 bg-zinc-100 rounded-full px-3 py-1 mr-2 border border-zinc-200">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                <span className="text-xs font-medium text-zinc-700">Free Plan</span>
              </div>
              <div className="w-px h-3 bg-zinc-300 mx-1"></div>
              <button 
                onClick={() => setShowUpgradeModal(true)}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
              >
                Upgrade
              </button>
            </div>
            
            <button className="w-8 h-8 rounded-full overflow-hidden border border-zinc-200">
               <img src={`https://api.dicebear.com/7.x/notionists/svg?seed=${user?.email}`} alt="Avatar" className="w-full h-full object-cover" />
            </button>
          </div>
        </header>

        {/* Upgrade Pricing Modal */}
        <AnimatePresence>
          {showUpgradeModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-white/95 backdrop-blur-md z-50 flex items-center justify-center p-4 md:p-6"
            >
              <div className="max-w-4xl w-full bg-white rounded-2xl shadow-2xl border border-zinc-200 overflow-hidden flex flex-col max-h-full">
                <div className="p-6 border-b border-zinc-200 flex items-center justify-between sticky top-0 bg-white z-10">
                  <div>
                    <h2 className="text-2xl font-bold font-sans flex items-center gap-2 text-zinc-900">
                      <Sparkles className="text-blue-500" size={24} />
                      Upgrade to Gemini Advanced
                    </h2>
                    <p className="text-sm text-zinc-500 mt-1">Unlock our most capable models and features.</p>
                  </div>
                  <button 
                    onClick={() => setShowUpgradeModal(false)}
                    className="p-2 bg-zinc-100 hover:bg-zinc-200 rounded-full transition-colors cursor-pointer text-zinc-600 hover:text-zinc-900"
                  >
                    <X size={20} />
                  </button>
                </div>
                
                <div className="p-6 overflow-y-auto">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Free Plan */}
                    <div className="rounded-2xl border-2 border-zinc-200 p-6 flex flex-col relative">
                      <div className="absolute top-0 right-0 bg-zinc-200 text-zinc-700 text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-xl">
                        CURRENT PLAN
                      </div>
                      <h3 className="text-xl font-bold text-zinc-900 mb-2">Basic</h3>
                      <div className="text-3xl font-bold mb-4">$0<span className="text-sm font-medium text-zinc-500"> / month</span></div>
                      <p className="text-sm text-zinc-600 mb-6">For basic reasoning and everyday tasks.</p>
                      
                      <ul className="space-y-4 mb-8 flex-1">
                        <li className="flex gap-3 text-sm text-zinc-700">
                          <Check className="text-zinc-400 shrink-0" size={18} />
                          <span>Standard response times</span>
                        </li>
                        <li className="flex gap-3 text-sm text-zinc-700">
                          <Check className="text-zinc-400 shrink-0" size={18} />
                          <span>Gemini 3.5 Flash model access</span>
                        </li>
                        <li className="flex gap-3 text-sm text-zinc-700">
                          <Check className="text-zinc-400 shrink-0" size={18} />
                          <span>Basic text generation</span>
                        </li>
                      </ul>
                      
                      <button className="w-full py-3 rounded-xl bg-zinc-100 text-zinc-500 font-semibold cursor-default">
                        Current Plan
                      </button>
                    </div>

                    {/* Pro Plan */}
                    <div className="rounded-2xl border-2 border-blue-500 p-6 flex flex-col relative shadow-lg shadow-blue-500/10">
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold px-4 py-1 rounded-full shadow-md">
                        MOST POPULAR
                      </div>
                      <h3 className="text-xl font-bold text-blue-600 mb-2">Advanced</h3>
                      <div className="text-3xl font-bold mb-4">$20<span className="text-sm font-medium text-zinc-500"> / month</span></div>
                      <p className="text-sm text-zinc-600 mb-6">Our most capable AI models for complex tasks.</p>
                      
                      <ul className="space-y-4 mb-8 flex-1">
                        <li className="flex gap-3 text-sm text-zinc-900 font-medium">
                          <Check className="text-blue-500 shrink-0" size={18} />
                          <span>Next-gen Gemini 3.5 Pro & Elite access</span>
                        </li>
                        <li className="flex gap-3 text-sm text-zinc-900 font-medium">
                          <Check className="text-blue-500 shrink-0" size={18} />
                          <span>High-fidelity Imagen 3 generation</span>
                        </li>
                        <li className="flex gap-3 text-sm text-zinc-900 font-medium">
                          <Check className="text-blue-500 shrink-0" size={18} />
                          <span>Google Veo Video generation</span>
                        </li>
                        <li className="flex gap-3 text-sm text-zinc-900 font-medium">
                          <Check className="text-blue-500 shrink-0" size={18} />
                          <span>Lyria AI Music generation</span>
                        </li>
                        <li className="flex gap-3 text-sm text-zinc-900 font-medium">
                          <Check className="text-blue-500 shrink-0" size={18} />
                          <span>Priority access during peak times</span>
                        </li>
                      </ul>
                      
                      <button 
                        onClick={() => {
                          alert("Upgrade flow would initiate here.");
                          setShowUpgradeModal(false);
                        }}
                        className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md transition-colors cursor-pointer"
                      >
                        Upgrade to Advanced
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Full-Screen Premium Tabs Popup Grid Overlay */}
        <AnimatePresence>
          {showTabsPopup && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-white/95 backdrop-blur-md z-40 flex flex-col items-center justify-center p-6 md:p-12 text-zinc-800"
              id="tabs-modal-overlay"
            >
              <div className="max-w-3xl w-full flex flex-col gap-6">
                <div className="flex justify-between items-center border-b border-zinc-200 pb-4">
                  <div>
                    <h2 className="text-xl font-bold font-sans flex items-center gap-2">
                      <Sparkles className="text-blue-500" size={20} />
                      Selecione um Espaço de Trabalho
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">Explore todos os recursos e modelos inteligentes integrados no Gemini Advanced.</p>
                  </div>
                  <button 
                    onClick={() => setShowTabsPopup(false)}
                    className="p-2 bg-zinc-100 hover:bg-zinc-200 rounded-full transition-colors cursor-pointer text-zinc-600 hover:text-zinc-900"
                  >
                    <X size={20} />
                  </button>
                </div>

                {/* Banner de Instrução de Ordenação */}
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-700 flex items-center justify-between shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">↕️</span>
                    <span><strong>Organize seu Menu:</strong> Clique nos botões <strong className="text-blue-800">Cima ⬆️</strong> e <strong className="text-blue-800">Baixo ⬇️</strong> em qualquer card de aba para reposicionar e personalizar o menu conforme desejar.</span>
                  </div>
                </div>

                {/* Tabs Bento Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {orderedTabs.map((tab, index) => {
                    const isActive = workspaceTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setWorkspaceTab(tab.id as any);
                          setShowTabsPopup(false);
                        }}
                        className={`p-5 rounded-2xl border text-left flex flex-col justify-between h-44 transition-all hover:scale-[1.01] hover:shadow-md cursor-pointer bg-gradient-to-br ${tab.color} ${isActive ? "ring-2 ring-blue-500" : "border-zinc-200"}`}
                      >
                        <div className="flex justify-between items-start w-full">
                          <span className="text-3xl">{tab.icon}</span>
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            {/* Mover Para Cima */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                moveTabUp(index);
                              }}
                              disabled={index === 0}
                              className={`p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 transition-colors shadow-sm ${index === 0 ? "opacity-30 cursor-not-allowed" : "hover:scale-110 cursor-pointer"}`}
                              title="Mover para Cima"
                            >
                              <ChevronUp size={14} className="text-zinc-700" />
                            </button>
                            
                            {/* Mover Para Baixo */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                moveTabDown(index);
                              }}
                              disabled={index === orderedTabs.length - 1}
                              className={`p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 transition-colors shadow-sm ${index === orderedTabs.length - 1 ? "opacity-30 cursor-not-allowed" : "hover:scale-110 cursor-pointer"}`}
                              title="Mover para Baixo"
                            >
                              <ChevronDown size={14} className="text-zinc-700" />
                            </button>

                            {isActive && (
                              <span className="text-[9px] bg-blue-500 text-white font-mono px-2 py-0.5 rounded-full font-bold">ATIVO</span>
                            )}
                          </div>
                        </div>
                        <div className="mt-4">
                          <h4 className="font-sans font-bold text-sm text-zinc-850">{tab.title}</h4>
                          <p className="text-[10.5px] text-zinc-500 leading-relaxed mt-1 line-clamp-2">{tab.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Content Render Panel */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-4 scrollbar-thin flex flex-col">
          <AnimatePresence mode="wait">
            {workspaceTab === "chat" ? (
              <motion.div
                key="chat-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col bg-transparent overflow-hidden h-full relative"
                id="workspace-chat-container"
              >
                
                {/* Messages Box or Empty State */}
                <div className="flex-1 overflow-y-auto p-4 md:p-6 scrollbar-thin bg-transparent" id="chat-messages-scroll">
                  <div className="max-w-3xl mx-auto space-y-6 h-full flex flex-col">
                  {(!activeSession?.messages || activeSession.messages.length === 0) ? (
                    <div className="flex-1 flex flex-col justify-center py-6 md:py-16 max-w-4xl mx-auto w-full">
                      {/* Signature Gradient Greeting */}
                      <div className="mb-10 text-left">
                        <h2 className="text-4xl md:text-5xl lg:text-6xl font-medium tracking-tight mb-2">
                          <span className="bg-gradient-to-r from-[#4285f4] via-[#9b72cb] to-[#d96570] bg-clip-text text-transparent font-bold">
                            Olá, {user?.name.split(' ')[0] || "Lilian"}
                          </span>
                        </h2>
                        <h3 className="text-3xl md:text-4xl lg:text-5xl font-semibold tracking-tight text-zinc-300 dark:text-zinc-400 mt-2">
                          Como posso ajudar você hoje?
                        </h3>
                      </div>
                      
                      {/* 4-Column Bento Suggestion Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                        {[
                          {
                            text: "Escreva uma mensagem de agradecimento formal pós-entrevista",
                            prompt: "Escreva uma mensagem de agradecimento elegante, profissional e formal para enviar por e-mail após uma entrevista de emprego de engenharia de software.",
                            icon: "✍️",
                            bgColor: "hover:bg-blue-50/50"
                          },
                          {
                            text: "Crie um roteiro de 3 dias de viagem e cultura por Salvador",
                            prompt: "Gere um roteiro cultural detalhado de 3 dias para visitar Salvador, Bahia, incluindo culinária local, pontos históricos e passeios imperdíveis.",
                            icon: "🧭",
                            bgColor: "hover:bg-amber-50/50"
                          },
                          {
                            text: "Ideias criativas para começar uma horta em apartamento",
                            prompt: "Me dê ideias criativas, práticas e baratas para planejar e começar uma pequena horta de temperos e ervas na varanda de um apartamento pequeno.",
                            icon: "💡",
                            bgColor: "hover:bg-emerald-50/50"
                          },
                          {
                            text: "Explique como funciona o modelo de linguagem Gemini",
                            prompt: "Explique de forma intuitiva, simples e didática o funcionamento básico de grandes modelos de linguagem (LLMs) como o Google Gemini.",
                            icon: "🧠",
                            bgColor: "hover:bg-purple-50/50"
                          }
                        ].map((card, i) => (
                          <button
                            key={i}
                            onClick={() => setInputText(card.prompt)}
                            className={`p-4 rounded-2xl bg-[#F0F4F9]/60 hover:bg-[#F0F4F9]/90 border border-zinc-100/50 hover:border-zinc-200 transition-all text-left flex flex-col justify-between h-36 relative shadow-sm group cursor-pointer ${card.bgColor}`}
                          >
                            <span className="text-xs md:text-[13px] text-zinc-600 font-normal leading-relaxed group-hover:text-zinc-800 transition-colors">
                              {card.text}
                            </span>
                            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-sm self-end shadow-sm group-hover:scale-110 transition-transform">
                              {card.icon}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    activeSession.messages.map((msg) => {
                    const isUser = msg.role === "user";
                    const isAudioPlaying = playingAudioId === msg.id;

                    const hasImageTag = !isUser && msg.text?.match(/\[GERAR_IMAGEM:\s*["']?([\s\S]*?)["']?\]/i);
                    const hasVideoTag = !isUser && msg.text?.match(/\[GERAR_VIDEO:\s*["']?([\s\S]*?)["']?\]/i);

                    let cleanText = msg.text || "";
                    let parsedPrompt = "";
                    if (hasImageTag && hasImageTag[1]) {
                      parsedPrompt = hasImageTag[1].trim().replace(/^"|"$/g, '').replace(/^'|'$/g, '');
                      cleanText = cleanText.replace(/\[GERAR_IMAGEM:\s*[\s\S]*?\]/i, "").trim();
                    } else if (hasVideoTag && hasVideoTag[1]) {
                      parsedPrompt = hasVideoTag[1].trim().replace(/^"|"$/g, '').replace(/^'|'$/g, '');
                      cleanText = cleanText.replace(/\[GERAR_VIDEO:\s*[\s\S]*?\]/i, "").trim();
                    }

                    return (
                      <div
                        key={msg.id}
                        className={`flex gap-4 ${isUser ? "justify-end" : "justify-start"}`}
                      >
                        {/* Avatar */}
                        {!isUser && (
                          <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0">
                            <img src="https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg" alt="Gemini" className="w-8 h-8" />
                          </div>
                        )}

                        <div className={`max-w-[80%] rounded-2xl relative group ${
                          isUser 
                            ? "p-3.5 bg-[#f0f4f9] text-[#1f1f1f] rounded-[22px] rounded-tr-[4px] border-none font-normal" 
                            : (!isUser && (hasImageTag || hasVideoTag) && !cleanText)
                              ? "p-0 border-none bg-transparent"
                              : "py-2 px-1 text-[#1f1f1f] border-none bg-transparent w-full"
                        }`}>
                          
                          {/* Attached Files display */}
                          {msg.files && msg.files.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-2 pb-2 border-b border-zinc-200">
                              {msg.files.map((file) => (
                                <div 
                                  key={file.id} 
                                  className="flex items-center gap-1.5 bg-[#F0F4F9] px-2 py-1 rounded-lg border border-zinc-200 text-[10px]"
                                >
                                  {getFileIcon(file.type)}
                                  <span className="truncate max-w-[120px] text-zinc-800 font-medium">{file.name}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Text content with custom markdown styling */}
                          {cleanText && (
                            <div className="text-xs leading-relaxed font-sans markdown-body">
                              {msg.isTyping ? (
                                <TypingEffect 
                                  text={cleanText}
                                  speedMs={40}
                                  onComplete={() => {
                                    setSessions(prev => prev.map(s => {
                                      if (s.id === activeSession.id) {
                                        return {
                                          ...s,
                                          messages: s.messages.map(m => m.id === msg.id ? { ...m, isTyping: false } : m)
                                        };
                                      }
                                      return s;
                                    }));
                                  }}
                                />
                              ) : (
                                <MarkdownRenderer content={cleanText} />
                              )}
                            </div>
                          )}

                          {/* Render the inline generator if it matches */}
                          {hasImageTag && (
                            <InlineGenerator
                              type="imagen"
                              prompt={parsedPrompt}
                              onGenerateImage={(p, a, s) => generateImageProxy(p, a, undefined, true, s)}
                              onGenerateVideo={generateVideoProxy}
                              onPollStatus={pollVideoStatusProxy}
                              onGetVideoUrl={getVideoDownloadProxy}
                            />
                          )}

                          {hasVideoTag && (
                            <InlineGenerator
                              type="veo"
                              prompt={parsedPrompt}
                              onGenerateImage={(p, a, s) => generateImageProxy(p, a, undefined, true, s)}
                              onGenerateVideo={generateVideoProxy}
                              onPollStatus={pollVideoStatusProxy}
                              onGetVideoUrl={getVideoDownloadProxy}
                            />
                          )}

                          {/* Message Footer Actions */}
                          <div className="flex items-center justify-between mt-3 text-[10px] text-zinc-400 font-sans opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                            <div className="flex items-center gap-2">
                              <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              <button
                                onClick={() => handleDeleteMessage(activeSession.id, msg.id)}
                                className="p-1 rounded-md hover:bg-zinc-100 hover:text-red-500 transition-all text-zinc-400"
                                title="Apagar Mensagem"
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                            
                            {!isUser && (
                              <button
                                onClick={() => handleTTS(msg.text || "", msg.id)}
                                className={`p-1 rounded-md hover:bg-zinc-200 hover:text-zinc-900 transition-all flex items-center gap-1 cursor-pointer`}
                                title="Ouvir Resposta"
                                id={`tts-play-btn-${msg.id}`}
                              >
                                {isAudioPlaying ? (
                                  <>
                                    <VolumeX size={11} className="text-red-400 animate-pulse" />
                                    <span>Parar</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 size={11} className="text-blue-400" />
                                    <span>Ouvir</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                        </div>

                        {isUser && (
                          <div className="w-8 h-8 rounded-full bg-white border border-zinc-200 flex items-center justify-center text-zinc-600 shrink-0">
                            <User size={13} />
                          </div>
                        )}
                      </div>
                    );
                  })
                  )}

                  {isSending && (
                    <div className="flex gap-4 justify-start">
                      <div className="relative w-10 h-10 rounded-full flex items-center justify-center shrink-0 animate-[spin_2s_linear_infinite]">
                        <div className="absolute inset-0 rounded-full border-[2px] border-transparent border-t-[#9B72CB] border-r-[#9B72CB]" />
                        <img src="https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg" alt="Gemini" className="w-6 h-6" />
                      </div>
                      <div className="py-2 px-1 flex items-center gap-3">
                        <span className="text-xs text-zinc-500 font-medium animate-pulse flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" />
                          {isSending === 'image' ? 'Gerando imagem de alta fidelidade...' : isSending === 'video' ? 'Criando vídeo cinematográfico...' : 'O Gemini Advanced está pensando...'}
                        </span>
                      </div>
                    </div>
                  )}
                  </div>
                </div>

                {/* Input & Upload Dock */}
                <div className="p-4 bg-transparent max-w-4xl w-full mx-auto pb-6">
                  
                  {/* File attachments shelf */}
                  {attachedFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3 p-2 bg-white/80 rounded-xl border border-zinc-200">
                      {attachedFiles.map((file) => (
                        <div 
                          key={file.id} 
                          className="flex items-center gap-2 bg-[#F0F4F9] py-1 px-2.5 rounded-lg border border-zinc-200 text-[10px] text-zinc-700"
                        >
                          {getFileIcon(file.type)}
                          <span className="truncate max-w-[150px]">{file.name}</span>
                          <button 
                            onClick={() => removeAttachedFile(file.id)}
                            className="text-zinc-500 hover:text-red-400 p-0.5 rounded transition-colors"
                          >
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Text and Actions dock */}
                  <div className="bg-[#F0F4F9] rounded-[28px] p-2 flex items-center gap-2 max-w-[800px] mx-auto w-full">
                    
                    {/* Hidden Native Input */}
                    <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      multiple
                      className="hidden"
                      id="advanced-multimodal-uploader"
                    />

                    {/* Plus button (attachment) */}
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-600 hover:bg-zinc-200/50 transition-colors shrink-0"
                      title="Adicionar arquivo"
                    >
                      <Plus size={24} />
                    </button>

                    {isRecording ? (
                      <div className="flex-1 flex items-center gap-3 text-sm text-red-500 font-medium px-2">
                        <span className="flex h-2 w-2 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                        </span>
                        <span>Gravando Voz ({formatTimer(recordingDuration)})</span>
                      </div>
                    ) : isTranscribing ? (
                      <div className="flex-1 flex items-center gap-2 text-sm text-zinc-600 px-2">
                        <Loader2 size={16} className="animate-spin" />
                        <span>Processando...</span>
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                        placeholder="Peça ao Gemini"
                        className="flex-1 bg-transparent border-none outline-none text-base text-zinc-900 placeholder-zinc-500 px-2"
                        id="main-chat-text-input"
                      />
                    )}

                    {!inputText.trim() && !isRecording && !isTranscribing ? (
                      <div className="flex items-center gap-1 shrink-0 pr-1">
                        <button className="text-sm font-medium text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-full hover:bg-zinc-200/50 transition-colors flex items-center gap-1.5">
                          <Sparkles size={14} className="text-zinc-400" /> Rápido
                        </button>
                        <button
                          onClick={startRecording}
                          className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-600 hover:bg-zinc-200/50 transition-colors"
                        >
                          <Mic size={20} />
                        </button>
                        <button
                          onClick={() => setWorkspaceTab("live")}
                          className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm border border-zinc-200 hover:bg-zinc-50 transition-colors ml-1"
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="url(#blue-purple-grad)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <defs>
                              <linearGradient id="blue-purple-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#4285F4" />
                                <stop offset="100%" stopColor="#9B72CB" />
                              </linearGradient>
                            </defs>
                            <path d="M12 2v20"/><path d="M17 5v14"/><path d="M22 10v4"/><path d="M7 5v14"/><path d="M2 10v4"/>
                          </svg>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0 pr-1">
                        {isRecording && (
                           <button
                             onClick={stopRecording}
                             className="w-10 h-10 rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 transition-colors"
                           >
                             <MicOff size={20} />
                           </button>
                        )}
                        <button
                          onClick={handleSendMessage}
                          disabled={(!inputText.trim() && attachedFiles.length === 0) || isTranscribing}
                          className="w-10 h-10 rounded-full flex items-center justify-center text-blue-500 hover:bg-blue-50 disabled:opacity-40 transition-colors"
                        >
                          <Send size={20} />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="text-center text-[9px] text-zinc-600 mt-2 uppercase tracking-wider font-mono">
                    O Gemini Advanced pode apresentar informações incorretas. Verifique fatos importantes.
                  </p>
                </div>

              </motion.div>
            ) : workspaceTab === "imagen" ? (
              <motion.div
                key="imagen-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <ImagenCreator onGenerateImage={generateImageProxy} initialPrompt={imagenPrompt} />
              </motion.div>
            ) : workspaceTab === "veo" ? (
              <motion.div
                key="veo-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <VeoCreator 
                  onGenerateVideo={generateVideoProxy} 
                  onPollStatus={pollVideoStatusProxy} 
                  onGetVideoUrl={getVideoDownloadProxy} 
                  onGenerateImage={generateImageProxy}
                  initialPrompt={veoPrompt}
                />
              </motion.div>
            ) : workspaceTab === "music" ? (
              <motion.div
                key="music-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <MusicCreator onBackToChat={() => setWorkspaceTab("chat")} />
              </motion.div>
            ) : workspaceTab === "canvas" ? (
              <motion.div
                key="canvas-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <CanvaCreator />
              </motion.div>
            ) : workspaceTab === "study" ? (
              <motion.div
                key="study-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <StudyMode />
              </motion.div>
            ) : workspaceTab === "lua" ? (
              <motion.div
                key="lua-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <LuaScriptMode />
              </motion.div>
            ) : (
              <motion.div
                key="live-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col h-full"
              >
                <LiveAudio onClose={() => setWorkspaceTab("chat")} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* Video Recording Modal */}
      <AnimatePresence>
        {showVideoModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeVideoRecorder}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-lg bg-[#F0F4F9] border border-zinc-200 rounded-3xl overflow-hidden shadow-2xl z-10 flex flex-col"
              id="video-recording-modal"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between bg-[#F0F4F9]">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  <h3 className="font-sans font-semibold text-sm text-zinc-900">
                    Gravar Vídeo com a Câmera
                  </h3>
                </div>
                <button
                  onClick={closeVideoRecorder}
                  className="p-1 hover:bg-zinc-200 rounded-full text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Viewfinder/Player area */}
              <div className="p-6 flex flex-col items-center justify-center bg-white">
                <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden relative border border-zinc-200 flex items-center justify-center">
                  {recordedVideoUrl ? (
                    /* Recorded Video Preview */
                    <video
                      src={recordedVideoUrl}
                      controls
                      autoPlay
                      loop
                      preload="auto"
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  ) : videoStream ? (
                    /* Live Viewfinder (Webcam) */
                    <video
                      ref={liveVideoCallbackRef}
                      muted
                      playsInline
                      className="w-full h-full object-cover transform -scale-x-100"
                    />
                  ) : (
                    /* Loading/Camera denied state */
                    <div className="flex flex-col items-center justify-center text-zinc-500 gap-3">
                      <Loader2 size={32} className="animate-spin text-purple-400" />
                      <span className="text-xs">Iniciando câmera e microfone...</span>
                    </div>
                  )}

                  {/* Recording indicator overlay */}
                  {isRecordingVideo && (
                    <div className="absolute top-4 left-4 bg-red-500/90 text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-lg border border-red-400/30 animate-pulse">
                      <div className="w-1.5 h-1.5 rounded-full bg-white" />
                      GRAVANDO ({formatTimer(videoRecordingDuration)})
                    </div>
                  )}

                  {/* Helper overlay when previewing */}
                  {recordedVideoUrl && (
                    <div className="absolute top-4 left-4 bg-[#F0F4F9]/95 border border-zinc-200 text-zinc-800 text-[10px] font-medium px-2.5 py-1 rounded-full flex items-center gap-1 shadow-lg">
                      <Camera size={10} className="text-purple-400" />
                      Prévia da Gravação
                    </div>
                  )}
                </div>

                <p className="text-[10px] text-zinc-500 text-center mt-3 max-w-sm">
                  {recordedVideoUrl 
                    ? "Assista ao vídeo acima. Se estiver satisfeito, clique em 'Anexar ao Chat' para enviar ao Gemini." 
                    : "Certifique-se de estar em um local bem iluminado. O vídeo capturado será anexado à sua conversa."}
                </p>
              </div>

              {/* Footer controls */}
              <div className="px-6 py-4 border-t border-zinc-200 bg-[#F0F4F9] flex justify-between items-center gap-3">
                <button
                  onClick={closeVideoRecorder}
                  className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200 border border-transparent hover:border-zinc-300 rounded-xl transition-all cursor-pointer"
                >
                  Cancelar
                </button>

                <div className="flex gap-2">
                  {recordedVideoUrl ? (
                    <>
                      <button
                        onClick={initCamera}
                        className="px-4 py-2 bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-semibold rounded-xl flex items-center gap-1.5 border border-zinc-200 transition-all cursor-pointer"
                      >
                        <RotateCcw size={12} />
                        Gravar Novamente
                      </button>
                      <button
                        onClick={attachRecordedVideo}
                        className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-lg transition-all cursor-pointer"
                      >
                        <Check size={12} />
                        Anexar ao Chat
                      </button>
                    </>
                  ) : (
                    videoStream && (
                      <button
                        onClick={isRecordingVideo ? stopVideoRecording : startVideoRecording}
                        className={`px-5 py-2.5 text-xs font-semibold rounded-xl flex items-center gap-2 transition-all cursor-pointer ${
                          isRecordingVideo
                            ? "bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20"
                            : "bg-[#e3e3e3] hover:bg-white text-black font-bold shadow-lg"
                        }`}
                      >
                        {isRecordingVideo ? (
                          <>
                            <div className="w-2.5 h-2.5 bg-white rounded-xs" />
                            Parar Gravação
                          </>
                        ) : (
                          <>
                            <div className="w-2.5 h-2.5 bg-red-600 rounded-full animate-ping" />
                            Iniciar Gravação
                          </>
                        )}
                      </button>
                    )
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {quotaExceededToast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-6 right-6 max-w-sm bg-[#FFFDF5] border border-amber-200 text-amber-800 p-4 rounded-2xl shadow-xl z-50 flex flex-col gap-1.5"
            id="quota-toast-container"
          >
            <div className="flex items-center justify-between font-semibold text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <span className="text-base">⚠️</span>
                <span>Voz Original do Gemini Offline</span>
              </div>
              <button 
                onClick={() => setQuotaExceededToast(false)}
                className="text-amber-500 hover:text-amber-800 text-base font-bold transition-colors cursor-pointer px-1"
                id="close-quota-toast-btn"
              >
                ×
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-700">
              A API gratuita do Gemini atingiu seu limite diário de leituras de áudio. Ativamos a <strong>voz do seu navegador (Google Assistente)</strong> temporariamente para você continuar ouvindo!
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
      )}
    </>
  );
}
