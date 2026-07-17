import re

with open("src/App.tsx", "r") as f:
    content = f.read()

# Add import for MarkdownRenderer
if "import MarkdownRenderer from \"./components/MarkdownRenderer\";" not in content:
    content = content.replace(
        "import TypingEffect from \"./components/TypingEffect\";",
        "import TypingEffect from \"./components/TypingEffect\";\nimport MarkdownRenderer from \"./components/MarkdownRenderer\";"
    )

cleanText_old = """                          {/* Text content with custom markdown styling */}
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

cleanText_new = """                          {/* Text content with custom markdown styling */}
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
                          )}"""

content = content.replace(cleanText_old, cleanText_new)

with open("src/App.tsx", "w") as f:
    f.write(content)

print("Updated App.tsx")
