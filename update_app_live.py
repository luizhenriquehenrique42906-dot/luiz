import re

with open("src/App.tsx", "r") as f:
    content = f.read()

# 1. Add workspaceTab type
content = content.replace(
    'const [workspaceTab, setWorkspaceTab] = React.useState<"chat" | "imagen" | "veo">("chat");',
    'const [workspaceTab, setWorkspaceTab] = React.useState<"chat" | "imagen" | "veo" | "live">("chat");'
)

# 2. Add LiveAudio import
if "import LiveAudio" not in content:
    content = content.replace(
        'import VeoCreator from "./components/VeoCreator";',
        'import VeoCreator from "./components/VeoCreator";\nimport LiveAudio from "./components/LiveAudio";'
    )

# 3. Add Live tab button in header
header_old = """          {/* Quick Stats / Integration Badges */}
          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex px-3 py-1.5 bg-[#1e1f20] border border-[#333537] rounded-full text-[11px] font-medium text-[#8e918f] items-center gap-1.5">
              <Zap size={11} className="text-amber-400 animate-pulse" />
              Pro API v3.5 & Veo 3.1
            </span>
          </div>"""

header_new = """          {/* Quick Stats / Integration Badges */}
          <div className="flex items-center gap-2">
            <button onClick={() => setWorkspaceTab("chat")} className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all border ${workspaceTab === 'chat' ? 'bg-[#333537] text-white border-zinc-600' : 'bg-transparent text-[#8e918f] border-transparent hover:bg-[#1e1f20]'}`}>Chat</button>
            <button onClick={() => setWorkspaceTab("imagen")} className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all border ${workspaceTab === 'imagen' ? 'bg-[#333537] text-white border-zinc-600' : 'bg-transparent text-[#8e918f] border-transparent hover:bg-[#1e1f20]'}`}>Imagen</button>
            <button onClick={() => setWorkspaceTab("veo")} className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all border ${workspaceTab === 'veo' ? 'bg-[#333537] text-white border-zinc-600' : 'bg-transparent text-[#8e918f] border-transparent hover:bg-[#1e1f20]'}`}>Veo</button>
            <button onClick={() => setWorkspaceTab("live")} className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all border flex items-center gap-1 ${workspaceTab === 'live' ? 'bg-[#333537] text-white border-zinc-600' : 'bg-transparent text-[#8e918f] border-transparent hover:bg-[#1e1f20]'}`}>
               <Mic size={12} className={workspaceTab === 'live' ? 'text-pink-400' : ''} /> Live
            </button>
          </div>"""

content = content.replace(header_old, header_new)

# 4. Add rendering condition
render_old = """            ) : (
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
                  initialPrompt={veoPrompt}
                />
              </motion.div>
            )}"""

render_new = """            ) : workspaceTab === "veo" ? (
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
                  initialPrompt={veoPrompt}
                />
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
                <LiveAudio />
              </motion.div>
            )}"""

content = content.replace(render_old, render_new)

if "Mic" not in content[:300]:
    content = content.replace(
        "Music,\n",
        "Music,\n  Mic,\n"
    )

with open("src/App.tsx", "w") as f:
    f.write(content)

print("Updated App.tsx")
