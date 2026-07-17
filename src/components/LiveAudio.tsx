import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Mic, MicOff, Volume2 } from 'lucide-react';

function pcmToBase64(pcmData: Float32Array): string {
  const buffer = new ArrayBuffer(pcmData.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < pcmData.length; i++) {
    const s = Math.max(-1, Math.min(1, pcmData[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

interface LiveAudioProps {
  onClose: () => void;
}

export default function LiveAudio({ onClose }: LiveAudioProps) {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusText, setStatusText] = useState<string>("Desconectado");
  const [volume, setVolume] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);

  const connect = async () => {
    try {
      setError(null);
      setIsConnecting(true);
      setStatusText("Conectando...");
      
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/live`);
      wsRef.current = ws;

      const inputAudioCtx = new AudioContext({ sampleRate: 16000 });
      inputAudioCtxRef.current = inputAudioCtx;
      const outputAudioCtx = new AudioContext({ sampleRate: 24000 });
      outputAudioCtxRef.current = outputAudioCtx;

      ws.onopen = async () => {
        setStatusText("Iniciando áudio...");
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamRef.current = stream;
          const source = inputAudioCtx.createMediaStreamSource(stream);
          const processor = inputAudioCtx.createScriptProcessor(4096, 1, 1);
          source.connect(processor);
          processor.connect(inputAudioCtx.destination);

          processor.onaudioprocess = (e) => {
            if (ws.readyState === WebSocket.OPEN) {
              const base64 = pcmToBase64(e.inputBuffer.getChannelData(0));
              
              // Calculate rough volume for UI
              const data = e.inputBuffer.getChannelData(0);
              let sum = 0;
              for (let i = 0; i < data.length; i++) {
                sum += Math.abs(data[i]);
              }
              setVolume(sum / data.length);
              
              ws.send(JSON.stringify({ audio: base64 }));
            }
          };

          setIsActive(true);
          setStatusText("Conectado (Fale Agora)");
          setIsConnecting(false);
          nextStartTimeRef.current = outputAudioCtx.currentTime;
        } catch (err) {
          console.error("Mic access denied:", err);
          setError("Microfone não autorizado. O preview da página pode bloquear o áudio. Tente clicar em 'Abrir em nova aba' no canto superior direito do seu navegador.");
          disconnect();
        }
      };

      ws.onmessage = async (event) => {
        const msg = JSON.parse(event.data);
        if (msg.error) {
          setError(msg.error);
          disconnect();
          return;
        }

        if (msg.interrupted) {
          // Stop playback, clear queue
          if (outputAudioCtxRef.current) {
            outputAudioCtxRef.current.close();
            outputAudioCtxRef.current = new AudioContext({ sampleRate: 24000 });
            nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
          }
        }
        
        if (msg.audio) {
          // Play audio
          try {
            const binary = atob(msg.audio);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
              bytes[i] = binary.charCodeAt(i);
            }
            
            if (!outputAudioCtxRef.current) return;
            const ctx = outputAudioCtxRef.current;
            
            // Decode 16-bit PCM little-endian to Float32
            const view = new DataView(bytes.buffer);
            const floatArray = new Float32Array(bytes.length / 2);
            for (let i = 0; i < floatArray.length; i++) {
              const int16 = view.getInt16(i * 2, true);
              floatArray[i] = int16 < 0 ? int16 / 0x8000 : int16 / 0x7FFF;
            }
            
            const buffer = ctx.createBuffer(1, floatArray.length, 24000);
            buffer.copyToChannel(floatArray, 0);
            
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(ctx.destination);
            
            const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
            source.start(startTime);
            nextStartTimeRef.current = startTime + buffer.duration;
          } catch(e) {
            console.error("Audio decode error", e);
          }
        }
      };

      ws.onerror = (e) => {
        console.error("WebSocket error:", e);
        setError("Falha na conexão.");
        disconnect();
      };

      ws.onclose = () => {
        disconnect();
      };
      
    } catch (err: any) {
      setError(err.message || "Unknown error");
      disconnect();
    }
  };

  const disconnect = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close();
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close();
      outputAudioCtxRef.current = null;
    }
    setIsActive(false);
    setIsConnecting(false);
    setStatusText("Desconectado");
    setVolume(0);
  };

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  return (
    <div className="flex flex-col h-full w-full bg-[#111111] relative overflow-hidden text-white font-sans rounded-3xl">
      {/* Visualizer background (Glow flowing RGB gradients & spectrum analyzer) */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0">
        {/* Ambient Pulsing RGB Blobs */}
        <motion.div
          animate={{ 
            scale: isActive ? [1 + volume * 5, 1.4 + volume * 8, 1 + volume * 5] : [1, 1.15, 1],
            rotate: isActive ? 360 : 0 
          }}
          transition={{ 
            rotate: { repeat: Infinity, duration: 20, ease: "linear" }, 
            scale: { repeat: Infinity, duration: 4, ease: "easeInOut" } 
          }}
          className="absolute w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-pink-500 via-purple-600 via-indigo-600 to-cyan-400 opacity-40 blur-3xl"
        />
        
        <motion.div
          animate={{ 
            scale: isActive ? [1.3 + volume * 6, 1.1 + volume * 4, 1.3 + volume * 6] : [1.1, 1.0, 1.1],
            rotate: isActive ? -360 : 0 
          }}
          transition={{ 
            rotate: { repeat: Infinity, duration: 15, ease: "linear" }, 
            scale: { repeat: Infinity, duration: 5, ease: "easeInOut" } 
          }}
          className="absolute w-[400px] h-[400px] rounded-full bg-gradient-to-bl from-amber-400 via-red-500 to-purple-800 opacity-30 blur-3xl"
        />

        {/* Central Audio Waves (Animated Spectrum Bars) */}
        <div className="absolute bottom-24 inset-x-0 h-40 flex items-end justify-center gap-1.5 px-12">
          {[...Array(24)].map((_, i) => {
            const colors = [
              "from-cyan-400 to-blue-500",
              "from-blue-500 to-indigo-500",
              "from-indigo-500 to-purple-500",
              "from-purple-500 to-pink-500",
              "from-pink-500 to-red-500",
              "from-red-500 to-orange-500",
              "from-orange-500 to-yellow-400"
            ];
            const colorClass = colors[i % colors.length];
            const delay = i * 0.04;
            
            return (
              <motion.div
                key={i}
                animate={{ 
                  height: isActive 
                    ? [
                        "12px", 
                        `${12 + Math.max(12, volume * (40 + Math.sin(i / 3) * 260))}px`, 
                        "12px"
                      ] 
                    : i % 2 === 0 ? ["8px", "16px", "8px"] : ["16px", "8px", "16px"]
                }}
                transition={{ 
                  repeat: Infinity, 
                  duration: isActive ? 0.75 + Math.random() * 0.4 : 1.5 + (i % 3) * 0.2, 
                  delay: isActive ? delay : delay * 1.5,
                  ease: "easeInOut" 
                }}
                className={`w-2.5 rounded-full bg-gradient-to-t ${colorClass} opacity-80 shadow-[0_0_15px_rgba(139,92,246,0.25)]`}
              />
            );
          })}
        </div>
      </div>

      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-20">
        <div /> {/* Placeholder for center alignment */}
        <div className="flex items-center gap-2 text-sm font-medium opacity-90 absolute left-1/2 -translate-x-1/2">
           <Volume2 size={16} /> Live
        </div>
        <button onClick={onClose} className="w-10 h-10 rounded-full bg-zinc-800/50 flex items-center justify-center hover:bg-zinc-700/50 transition-colors">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m16 16 6-6v12l-6-6"/><path d="M4 4h10v16H4z"/><line x1="2" x2="22" y1="22" y2="2"/></svg>
        </button>
      </div>

      {/* Center Content */}
      <div className="flex-1 flex flex-col items-center justify-center z-10 px-8">
         {error ? (
           <div className="text-xs text-red-400 bg-red-400/10 p-3 rounded-xl border border-red-400/20 text-center mb-4">
            {error}
           </div>
         ) : null}
         
         <div className="text-center font-medium text-lg min-h-[60px] opacity-90">
            {isActive ? "Você: Oi, Gemini, tudo bem?" : statusText}
         </div>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-8 left-0 right-0 flex items-center justify-center gap-4 z-20">
         <button className="w-14 h-14 rounded-full bg-zinc-800/80 backdrop-blur-md flex items-center justify-center hover:bg-zinc-700 transition-colors">
           <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
         </button>
         <button className="w-14 h-14 rounded-full bg-zinc-800/80 backdrop-blur-md flex items-center justify-center hover:bg-zinc-700 transition-colors">
           <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
         </button>
         <button onClick={isActive ? disconnect : connect} className={`w-14 h-14 rounded-full backdrop-blur-md flex items-center justify-center transition-all duration-300 ${
            isActive 
              ? 'bg-gradient-to-r from-red-500 via-purple-600 to-blue-500 text-white shadow-[0_0_20px_rgba(239,68,68,0.6)] animate-pulse' 
              : 'bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-600 text-white shadow-[0_0_15px_rgba(6,182,212,0.5)] hover:brightness-110'
          }`}>
           {isActive ? <Mic size={24} /> : <MicOff size={24} />}
         </button>
         <button onClick={() => { disconnect(); onClose(); }} className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center hover:bg-red-700 transition-colors">
           <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="22" x2="2" y1="2" y2="22"/></svg>
         </button>
      </div>
    </div>
  );
}
