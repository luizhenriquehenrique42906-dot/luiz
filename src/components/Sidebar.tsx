import React from "react";
import { ChatSession, AppSettings } from "../types";
import { 
  MessageSquare, 
  Plus, 
  Settings, 
  HelpCircle, 
  Clock, 
  ChevronLeft, 
  Menu, 
  Sparkles, 
  Trash2,
  Cpu,
  User,
  LogOut
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface SidebarProps { isOpen: boolean; setIsOpen: (open: boolean) => void;
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  settings: AppSettings;
  onUpdateSettings: (settings: Partial<AppSettings>) => void;
  hasApiKey: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => void;
}

export default function Sidebar({ isOpen, setIsOpen,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  settings,
  onUpdateSettings,
  hasApiKey,
  user,
  onLogout
}: SidebarProps) {
  
  const [showSettingsModal, setShowSettingsModal] = React.useState(false);

  return (
    <>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="h-screen bg-[#F0F4F9] border-r border-zinc-200 flex flex-col relative z-40 shrink-0 text-zinc-900"
            id="sidebar-container"
          >
            {/* Sidebar Header */}
            <div className="p-4 flex items-center justify-between border-b border-zinc-200">
              <div className="flex items-center gap-2">
                <img src="https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg" alt="Gemini Spark" className="h-5 w-5 object-contain" />
                <span className="font-sans font-semibold text-sm tracking-wide text-zinc-900">Gemini</span>
                <span className="text-[10px] text-zinc-500 font-mono mt-0.5">Advanced</span>
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-white rounded-lg text-zinc-600 hover:text-zinc-900 transition-colors"
                
                id="sidebar-close-btn"
              >
                <ChevronLeft size={16} />
              </button>
            </div>

            {/* New Chat Button */}
            <div className="p-3">
              <button
                onClick={onNewSession}
                className="w-full py-2.5 px-4 bg-white hover:bg-zinc-50 border border-zinc-200 hover:border-zinc-200 rounded-xl text-zinc-800 hover:text-zinc-900 text-xs font-medium flex items-center justify-center gap-2 transition-all shadow-sm group"
                id="sidebar-new-chat-btn"
              >
                <Plus size={15} className="text-blue-400 group-hover:scale-110 transition-transform" />
                Novo Chat
              </button>
            </div>

            {/* Chat History List */}
            <div className="flex-1 overflow-y-auto px-2 py-1 space-y-1 scrollbar-thin">
              <div className="px-3 py-1.5 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1">
                <Clock size={10} />
                Histórico de Conversas
              </div>

              {sessions.length === 0 ? (
                <div className="p-4 text-center text-xs text-zinc-600 italic">
                  Nenhuma conversa iniciada
                </div>
              ) : (
                sessions.map((session) => {
                  const isActive = session.id === activeSessionId;
                  return (
                    <div
                      key={session.id}
                      className={`group flex items-center justify-between w-full p-2.5 rounded-xl text-xs transition-all cursor-pointer border ${
                        isActive
                          ? "bg-white/80 border-zinc-200 text-zinc-900 font-medium"
                          : "border-transparent text-zinc-600 hover:bg-white hover:text-zinc-800"
                      }`}
                      onClick={() => onSelectSession(session.id)}
                      id={`sidebar-session-${session.id}`}
                    >
                      <div className="flex items-center gap-2 overflow-hidden flex-1">
                        <MessageSquare
                          size={14}
                          className={isActive ? "text-blue-400 shrink-0" : "text-zinc-600 shrink-0 group-hover:text-zinc-600"}
                        />
                        <div className="flex flex-col overflow-hidden text-left">
                          <span className="truncate text-[11px] font-medium text-zinc-800">
                            {session.title || "Novo Chat"}
                          </span>
                          {session.messages && session.messages.length > 0 ? (
                            <span className="truncate text-[9.5px] text-zinc-500 font-normal leading-tight mt-0.5 max-w-[170px]">
                              {session.messages[session.messages.length - 1].role === "user" ? "Você: " : "Gemini: "}
                              {session.messages[session.messages.length - 1].text?.replace(/\[GERAR_IMAGEM:[\s\S]*?\]/i, "🖼️ [Geração de Imagem]").replace(/\[GERAR_VIDEO:[\s\S]*?\]/i, "🎥 [Geração de Vídeo]") || "Arquivo enviado"}
                            </span>
                          ) : (
                            <span className="text-[9.5px] text-zinc-400 italic">Sem mensagens</span>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={(e) => onDeleteSession(session.id, e)}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-zinc-50 text-zinc-500 hover:text-red-400 rounded transition-all"
                        
                        id={`delete-session-btn-${session.id}`}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Sidebar Footer */}
            <div className="p-3 border-t border-zinc-200 bg-[#F0F4F9] space-y-2">
              {/* API Status Flag */}
              <div className="flex items-center justify-between px-3 py-2 bg-white/60 rounded-xl border border-zinc-200 text-[10px] font-mono">
                <span className="text-zinc-500">API Status:</span>
                <span className="flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${hasApiKey ? "bg-emerald-500 animate-pulse" : "bg-amber-500 animate-pulse"}`} />
                  <span className={hasApiKey ? "text-emerald-400 font-medium" : "text-amber-400 font-medium"}>
                    {hasApiKey ? "CONECTADO" : "SIMULADO"}
                  </span>
                </span>
              </div>

              {/* User Info & Action utilities */}
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2 overflow-hidden">
                  <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 border border-zinc-200">
                    <User size={12} className="text-zinc-600" />
                  </div>
                  <div className="flex flex-col truncate">
                    <span className="text-[11px] font-medium text-zinc-800 truncate">{user?.name || "Usuário"}</span>
                    <span className="text-[9px] text-zinc-500 truncate">{user?.email || ""}</span>
                  </div>
                </div>
                {onLogout && (
                  <button 
                    onClick={onLogout}
                    className="p-1.5 hover:bg-zinc-50 rounded-lg text-zinc-500 hover:text-red-400 transition-colors"
                    
                  >
                    <LogOut size={12} />
                  </button>
                )}
              </div>

              {/* Visible API settings button */}
              <button
                onClick={() => setShowSettingsModal(true)}
                className="w-full py-2 px-3 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl text-xs flex items-center gap-2.5 transition-colors border border-transparent hover:border-zinc-200"
                id="sidebar-settings-btn"
              >
                <Settings size={14} />
                Configuração do Assistente
              </button>

              <div className="px-3 py-1 text-[10px] text-zinc-600 flex justify-between items-center font-mono">
                <span>Versão 2026.07</span>
                <div className="flex gap-2">
                  <HelpCircle size={12} className="cursor-pointer hover:text-zinc-600"  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-zinc-200 rounded-2xl max-w-md w-full p-6 text-zinc-900 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-4 mb-4">
              <h3 className="font-sans font-semibold text-base flex items-center gap-2">
                <Cpu size={18} className="text-blue-400" />
                Configuração do Modelo
              </h3>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="text-zinc-600 hover:text-zinc-900 text-xs px-2 py-1 bg-white rounded hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-600 font-medium mb-1.5">Modelo de Linguagem Principal</label>
                <select
                  value={settings.model}
                  onChange={(e) => onUpdateSettings({ model: e.target.value as any })}
                  className="w-full bg-[#F0F4F9] border border-zinc-200 rounded-xl p-2.5 text-zinc-900 focus:outline-none focus:border-blue-500 transition-all cursor-pointer"
                >
                  <option value="gemini-3.0-pro">Gemini 3 Pro (O Poderoso Raciocínio Avançado e Multimodal)</option>
                  <option value="gemini-3.5-flash">gemini-3.5-flash (Inteligência Geral e Grounding)</option>
                  <option value="gemini-3.1-pro-preview">gemini-3.1-pro-preview (Raciocínio Profundo / Complexo)</option>
                  <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Ultra Rápido / Baixa Latência)</option>
                  <option value="gemini-3.5-pro">Gemini 3.5 Pro (Análise Avançada e Multimodal)</option>
                  <option value="chatgpt-3.5-pro">ChatGPT 3.5 Pro (Alta Clareza e Instruções Estritas)</option>
                  <option value="groq-3.5-pro">Groq 3.5 Pro (Velocidade Extrema / Tempo Real)</option>
                  <option value="claude-3.5-pro">Claude 3.5 Pro (Escrita Criativa e Refinamento de Código)</option>
                </select>
                <p className="text-[10px] text-zinc-500 mt-1.5 leading-relaxed">
                  {settings.model === "gemini-3.1-flash-lite" 
                    ? "⚡ Recomendado para interações instantâneas e menor tempo de resposta (Baixa Latência)."
                    : settings.model === "gemini-3.0-pro"
                    ? "💎 O modelo mais avançado, poderoso e foda do Google hoje. Substitui o antigo Ultra/Pro 1.5 com enorme vantagem, possuindo janela de contexto gigante."
                    : settings.model === "gemini-3.1-pro-preview"
                    ? "🧠 Excelente para problemas matemáticos complexos, código e lógica profunda (Suporta modo de raciocínio)."
                    : settings.model === "gemini-3.5-pro"
                    ? "💎 Nosso modelo de elite do Google para raciocínio multimodal de última geração."
                    : settings.model === "chatgpt-3.5-pro"
                    ? "💬 Modelo focado em máxima clareza, estruturação e atendimento a regras estritas de formatação."
                    : settings.model === "groq-3.5-pro"
                    ? "🚀 Processamento em milissegundos com latência ultrabaixa para respostas dinâmicas em tempo real."
                    : settings.model === "claude-3.5-pro"
                    ? "✍️ O mestre da escrita estilizada, refinamento de prosa e depuração avançada de algoritmos."
                    : "🌐 Nosso modelo padrão balanceado para a maioria das tarefas cotidianas com suporte a pesquisa web."}
                </p>
              </div>

              {/* Conditional Settings based on model selection */}
              {settings.model === "gemini-3.5-flash" && (
                <div className="flex items-center justify-between pt-2 border-t border-zinc-200/55">
                  <div>
                    <span className="block text-zinc-800 font-medium">Google Search Grounding</span>
                    <span className="text-[10px] text-zinc-500">Acessar a internet em tempo real para obter dados recentes</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!settings.useSearch}
                    onChange={(e) => onUpdateSettings({ useSearch: e.target.checked })}
                    className="w-4 h-4 rounded bg-[#F0F4F9] border-zinc-200 text-blue-500 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                  />
                </div>
              )}

              {settings.model === "gemini-3.1-pro-preview" && (
                <div className="flex items-center justify-between pt-2 border-t border-zinc-200/55">
                  <div>
                    <span className="block text-zinc-800 font-medium">Modo de Raciocínio (Thinking Mode)</span>
                    <span className="text-[10px] text-zinc-500">Ativa o raciocínio detalhado de alta complexidade (Sem limite de tokens)</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!settings.thinkingMode}
                    onChange={(e) => onUpdateSettings({ thinkingMode: e.target.checked })}
                    className="w-4 h-4 rounded bg-[#F0F4F9] border-zinc-200 text-purple-500 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                  />
                </div>
              )}

              <div className="border-t border-zinc-200/55 pt-3">
                <label className="block text-zinc-600 font-medium mb-1.5">Voz de Leitura (TTS)</label>
                <select
                  value={settings.voiceName}
                  onChange={(e) => onUpdateSettings({ voiceName: e.target.value as any })}
                  className="w-full bg-[#F0F4F9] border border-zinc-200 rounded-xl p-2.5 text-zinc-900 focus:outline-none focus:border-blue-500 transition-all cursor-pointer"
                >
                  <option value="Aoede">Aoede (Feminina - Muito Natural - Nova)</option>
                  <option value="Zephyr">Zephyr (Masculina - Ativa)</option>
                  <option value="Kore">Kore (Feminina - Alegre)</option>
                  <option value="Puck">Puck (Divertida)</option>
                  <option value="Charon">Charon (Profunda)</option>
                  <option value="Fenrir">Fenrir (Séria)</option>
                </select>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <span className="block text-zinc-800 font-medium">Auto-Leitura de Respostas</span>
                  <span className="text-[10px] text-zinc-500">Ouvir áudio automaticamente após a resposta</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoRead}
                  onChange={(e) => onUpdateSettings({ autoRead: e.target.checked })}
                  className="w-4 h-4 rounded bg-[#F0F4F9] border-zinc-200 text-blue-500 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
              </div>

              <div className="mt-6 p-3 bg-[#F0F4F9] rounded-xl border border-zinc-200/80">
                <h4 className="text-[11px] font-semibold text-zinc-600 mb-1 flex items-center gap-1">
                  <Sparkles size={11} className="text-amber-400" />
                  Mapeador Inteligente
                </h4>
                <p className="text-[10px] text-zinc-500 leading-relaxed">
                  Para gerar Imagens e Vídeos, o sistema utiliza o pipeline integrado Imagen 3 e Google Veo, chaveando automaticamente para representações simuladas de altíssima qualidade se sua API Key possuir restrições de cobrança.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
}
