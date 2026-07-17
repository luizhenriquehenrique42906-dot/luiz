import re

with open("src/App.tsx", "r") as f:
    content = f.read()

# Import TypingEffect
if "import TypingEffect" not in content:
    content = content.replace(
        "import { motion, AnimatePresence } from \"motion/react\";",
        "import { motion, AnimatePresence } from \"motion/react\";\nimport TypingEffect from \"./components/TypingEffect\";"
    )

# Add isTyping: true to assistant message
assistant_msg_old = """        const assistantMessage: Message = {
          id: `msg-assistant-${Date.now()}`,
          role: "assistant",
          text: data.text,
          timestamp: Date.now()
        };"""
assistant_msg_new = """        const assistantMessage: Message = {
          id: `msg-assistant-${Date.now()}`,
          role: "assistant",
          text: data.text,
          timestamp: Date.now(),
          isTyping: true
        };"""
content = content.replace(assistant_msg_old, assistant_msg_new)

# Update cleanText rendering
cleanText_old = """                          {/* Text content with custom markdown styling */}
                          {cleanText && (
                            <div className="text-xs leading-relaxed space-y-2 whitespace-pre-wrap font-sans">
                              {cleanText}
                            </div>
                          )}"""
cleanText_new = """                          {/* Text content with custom markdown styling */}
                          {cleanText && (
                            <div className="text-xs leading-relaxed space-y-2 whitespace-pre-wrap font-sans">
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
                                cleanText
                              )}
                            </div>
                          )}"""
content = content.replace(cleanText_old, cleanText_new)

with open("src/App.tsx", "w") as f:
    f.write(content)

print("Updated App.tsx")
