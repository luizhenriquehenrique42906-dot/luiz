export interface FileData {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  base64: string; // complete data URI
  type: "image" | "video" | "audio" | "document";
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  text?: string;
  files?: FileData[];
  timestamp: number;
  isTyping?: boolean;
  
  // Image Generation States
  isImageGeneration?: boolean;
  imagePrompt?: string;
  generatedImageUrl?: string;
  imageAspectRatio?: string;
  isSimulatedImage?: boolean;

  // Video Generation States
  isVideoGeneration?: boolean;
  videoPrompt?: string;
  generatedVideoUrl?: string;
  videoOperationName?: string;
  videoStatus?: string;
  videoProgress?: number;
  isSimulatedVideo?: boolean;
  videoResolution?: string;
  videoAspectRatio?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
}

export interface AppSettings {
  model: "gemini-3.5-flash" | "gemini-3.1-pro-preview" | "gemini-3.1-flash-lite" | "gemini-3.5-pro" | "chatgpt-3.5-pro" | "groq-3.5-pro" | "claude-3.5-pro" | "gemini-3.0-pro";
  voiceName: "Aoede" | "Zephyr" | "Kore" | "Puck" | "Charon" | "Fenrir";
  autoRead: boolean;
  useSearch?: boolean;
  thinkingMode?: boolean;
}
