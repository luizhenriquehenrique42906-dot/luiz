import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Palette, 
  Type, 
  Square, 
  Circle, 
  Download, 
  Trash2, 
  Plus, 
  Sparkles, 
  Layout, 
  Maximize2, 
  Move,
  Layers,
  CheckCircle2
} from "lucide-react";

interface CanvasElement {
  id: string;
  type: "text" | "shape" | "image";
  shapeType?: "rect" | "circle" | "triangle";
  content?: string;
  imageUrl?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  fontSize?: number;
  zIndex: number;
}

const PRESET_TEMPLATES = [
  {
    name: "Post Instagram Minimalista",
    width: 600,
    height: 600,
    bg: "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
    elements: [
      { id: "t1", type: "text", content: "INSPIRE O DIA", x: 150, y: 150, width: 300, height: 60, color: "#1e1e24", fontSize: 28, zIndex: 2 },
      { id: "t2", type: "text", content: "A melhor forma de prever o futuro é criá-lo.", x: 100, y: 250, width: 400, height: 100, color: "#4a4a5a", fontSize: 18, zIndex: 2 },
      { id: "s1", type: "shape", shapeType: "rect", x: 80, y: 120, width: 440, height: 280, color: "rgba(255, 255, 255, 0.4)", zIndex: 1 }
    ] as CanvasElement[]
  },
  {
    name: "Banner de Marketing Digital",
    width: 800,
    height: 450,
    bg: "linear-gradient(to right, #0f2027, #203a43, #2c5364)",
    elements: [
      { id: "t1", type: "text", content: "GEMINI ADVANCED 2026", x: 50, y: 80, width: 500, height: 50, color: "#a5f3fc", fontSize: 32, zIndex: 3 },
      { id: "t2", type: "text", content: "Lançamento da nova suíte integrada com Workspace", x: 50, y: 150, width: 600, height: 80, color: "#f4f4f5", fontSize: 18, zIndex: 3 },
      { id: "s1", type: "shape", shapeType: "circle", x: 550, y: 50, width: 200, height: 200, color: "rgba(6, 182, 212, 0.25)", zIndex: 1 },
      { id: "s2", type: "shape", shapeType: "triangle", x: 50, y: 320, width: 700, height: 10, color: "rgba(168, 85, 247, 0.6)", zIndex: 2 }
    ] as CanvasElement[]
  }
];

export default function CanvaCreator() {
  const [elements, setElements] = useState<CanvasElement[]>(PRESET_TEMPLATES[0].elements);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [canvasBg, setCanvasBg] = useState<string>(PRESET_TEMPLATES[0].bg);
  const [canvasWidth, setCanvasWidth] = useState<number>(PRESET_TEMPLATES[0].width);
  const [canvasHeight, setCanvasHeight] = useState<number>(PRESET_TEMPLATES[0].height);
  
  // Controls for adding text/shapes
  const [newText, setNewText] = useState("");
  const [activeColor, setActiveColor] = useState("#3b82f6");
  const [fontSize, setFontSize] = useState(20);
  
  // Background AI Prompt
  const [aiPrompt, setAiPrompt] = useState("");
  const [generatingBg, setGeneratingBg] = useState(false);

  // Dragging mechanics
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [selectedElement, setSelectedElement] = useState<CanvasElement | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Select a preset template
  const applyTemplate = (tpl: typeof PRESET_TEMPLATES[0]) => {
    setElements(tpl.elements.map(el => ({ ...el, id: `${el.id}-${Date.now()}` })));
    setCanvasBg(tpl.bg);
    setCanvasWidth(tpl.width);
    setCanvasHeight(tpl.height);
    setSelectedId(null);
  };

  // Add text element
  const addText = () => {
    const textToAdd = newText.trim() || "Novo Texto";
    const newEl: CanvasElement = {
      id: `text-${Date.now()}`,
      type: "text",
      content: textToAdd,
      x: 50,
      y: 50 + (elements.length * 15) % 200,
      width: 250,
      height: 50,
      color: activeColor,
      fontSize: fontSize,
      zIndex: elements.length + 1
    };
    setElements([...elements, newEl]);
    setSelectedId(newEl.id);
    setNewText("");
  };

  // Add shape element
  const addShape = (shapeType: "rect" | "circle" | "triangle") => {
    const newEl: CanvasElement = {
      id: `shape-${Date.now()}`,
      type: "shape",
      shapeType,
      x: 100,
      y: 100 + (elements.length * 15) % 200,
      width: 120,
      height: 120,
      color: activeColor,
      zIndex: elements.length + 1
    };
    setElements([...elements, newEl]);
    setSelectedId(newEl.id);
  };

  // Delete element
  const deleteElement = (id: string) => {
    setElements(elements.filter(el => el.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  // Dragging calculations
  const handleMouseDown = (el: CanvasElement, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedId(el.id);
    setSelectedElement(el);
    setIsDragging(true);
    setDragOffset({
      x: e.clientX - el.x,
      y: e.clientY - el.y
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !selectedElement) return;
    const container = containerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const relativeX = e.clientX - containerRect.left - dragOffset.x;
    const relativeY = e.clientY - containerRect.top - dragOffset.y;

    // Boundary constraints
    const nextX = Math.max(0, Math.min(canvasWidth - selectedElement.width, relativeX));
    const nextY = Math.max(0, Math.min(canvasHeight - selectedElement.height, relativeY));

    setElements(elements.map(el => {
      if (el.id === selectedElement.id) {
        return { ...el, x: nextX, y: nextY };
      }
      return el;
    }));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setSelectedElement(null);
  };

  // Generate Canva Background using Pollinations.ai
  const handleGenerateBg = async () => {
    if (!aiPrompt.trim()) return;
    setGeneratingBg(true);
    try {
      const generatedUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(aiPrompt)}?width=${canvasWidth}&height=${canvasHeight}&model=flux&nologo=true&seed=${Math.floor(Math.random() * 9999999)}`;
      setCanvasBg(`url('${generatedUrl}')`);
    } catch (e) {
      console.error(e);
    } finally {
      setGeneratingBg(false);
    }
  };

  // Export Design to Canvas and Download PNG
  const handleExport = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Draw Background
    if (canvasBg.startsWith("linear-gradient")) {
      // Draw simple color representation for linear-gradient
      const grad = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
      if (canvasBg.includes("#0f2027")) {
        grad.addColorStop(0, "#0f2027");
        grad.addColorStop(0.5, "#203a43");
        grad.addColorStop(1, "#2c5364");
      } else {
        grad.addColorStop(0, "#f5f7fa");
        grad.addColorStop(1, "#c3cfe2");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      drawElementsOnCanvas(ctx);
    } else if (canvasBg.startsWith("url")) {
      // Render image background
      const imgUrl = canvasBg.slice(5, -2);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);
        drawElementsOnCanvas(ctx);
        triggerDownload(canvas);
      };
      img.src = imgUrl;
      return; // Async download trigger
    } else {
      ctx.fillStyle = canvasBg || "#ffffff";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      drawElementsOnCanvas(ctx);
    }

    triggerDownload(canvas);
  };

  const drawElementsOnCanvas = (ctx: CanvasRenderingContext2D) => {
    // Sort by zIndex
    const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex);
    sorted.forEach(el => {
      ctx.fillStyle = el.color;
      if (el.type === "shape") {
        if (el.shapeType === "rect") {
          ctx.fillRect(el.x, el.y, el.width, el.height);
        } else if (el.shapeType === "circle") {
          ctx.beginPath();
          ctx.arc(el.x + el.width / 2, el.y + el.height / 2, el.width / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (el.shapeType === "triangle") {
          ctx.beginPath();
          ctx.moveTo(el.x + el.width / 2, el.y);
          ctx.lineTo(el.x, el.y + el.height);
          ctx.lineTo(el.x + el.width, el.y + el.height);
          ctx.closePath();
          ctx.fill();
        }
      } else if (el.type === "text" && el.content) {
        ctx.font = `${el.fontSize || 20}px "Space Grotesk", sans-serif`;
        ctx.textBaseline = "top";
        ctx.fillText(el.content, el.x, el.y);
      }
    });
  };

  const triggerDownload = (canvas: HTMLCanvasElement) => {
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    // Proxy download to guarantee iframe download
    link.href = `/api/proxy-download?url=${encodeURIComponent(dataUrl)}&filename=Canva-Design-${Date.now()}.png`;
    link.download = `Canva-Design-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-[#FAF9F6] border border-zinc-200 rounded-3xl p-6 shadow-xl flex flex-col lg:flex-row gap-6 text-zinc-800" id="canva-creation-module">
      {/* Control panel (Left) */}
      <div className="w-full lg:w-80 flex flex-col gap-5 shrink-0 bg-white border border-zinc-200 p-5 rounded-2xl shadow-sm">
        <div className="border-b border-zinc-100 pb-3">
          <h3 className="font-sans font-semibold text-sm flex items-center gap-2">
            <Layout className="text-blue-500" size={16} />
            Modelos de Design
          </h3>
          <p className="text-[10px] text-zinc-500 mt-0.5">Selecione um layout predefinido</p>
          <div className="flex flex-col gap-1.5 mt-3">
            {PRESET_TEMPLATES.map((tpl, i) => (
              <button 
                key={i} 
                onClick={() => applyTemplate(tpl)}
                className="w-full py-1.5 px-3 rounded-lg border border-zinc-100 hover:border-zinc-200 hover:bg-zinc-50 text-left text-[11px] font-medium transition-all"
              >
                {tpl.name}
              </button>
            ))}
          </div>
        </div>

        {/* Add elements controls */}
        <div className="space-y-4">
          <div>
            <h4 className="font-sans font-medium text-xs flex items-center gap-1.5 mb-2">
              <Type size={13} className="text-zinc-500" /> Adicionar Texto
            </h4>
            <div className="flex gap-2">
              <input 
                type="text" 
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Insira o texto..."
                className="flex-1 bg-zinc-50 border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs text-zinc-800 focus:outline-none focus:border-blue-400"
              />
              <button 
                onClick={addText}
                className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                title="Adicionar"
              >
                <Plus size={14} />
              </button>
            </div>
            
            <div className="flex gap-3 items-center mt-2.5">
              <div className="flex-1">
                <span className="text-[9px] text-zinc-500 block mb-1">Tamanho da Fonte</span>
                <input 
                  type="range" 
                  min="12" 
                  max="60"
                  value={fontSize}
                  onChange={(e) => setFontSize(parseInt(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>
              <span className="font-mono text-xs font-semibold text-zinc-600 mt-2">{fontSize}px</span>
            </div>
          </div>

          <div>
            <h4 className="font-sans font-medium text-xs flex items-center gap-1.5 mb-2">
              <Layers size={13} className="text-zinc-500" /> Adicionar Formas
            </h4>
            <div className="grid grid-cols-3 gap-1.5">
              <button 
                onClick={() => addShape("rect")}
                className="py-1.5 px-2 bg-zinc-50 border border-zinc-200 rounded-lg hover:bg-zinc-100 flex flex-col items-center gap-1 text-[10px] transition-colors"
              >
                <Square size={13} className="text-zinc-600" />
                Retângulo
              </button>
              <button 
                onClick={() => addShape("circle")}
                className="py-1.5 px-2 bg-zinc-50 border border-zinc-200 rounded-lg hover:bg-zinc-100 flex flex-col items-center gap-1 text-[10px] transition-colors"
              >
                <Circle size={13} className="text-zinc-600" />
                Círculo
              </button>
              <button 
                onClick={() => addShape("triangle")}
                className="py-1.5 px-2 bg-zinc-50 border border-zinc-200 rounded-lg hover:bg-zinc-100 flex flex-col items-center gap-1 text-[10px] transition-colors"
              >
                <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[10px] border-b-zinc-600" />
                Triângulo
              </button>
            </div>
          </div>

          <div>
            <h4 className="font-sans font-medium text-xs flex items-center gap-1.5 mb-1.5">
              <Palette size={13} className="text-zinc-500" /> Cor do Elemento
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {["#1e1e24", "#e11d48", "#2563eb", "#16a34a", "#ca8a04", "#7c3aed", "#ec4899", "#06b6d4"].map((c) => (
                <button 
                  key={c}
                  onClick={() => {
                    setActiveColor(c);
                    if (selectedId) {
                      setElements(elements.map(el => el.id === selectedId ? { ...el, color: c } : el));
                    }
                  }}
                  className={`w-5 h-5 rounded-full border border-zinc-200 transition-transform ${activeColor === c ? "scale-110 ring-2 ring-blue-400" : ""}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="border-t border-zinc-100 pt-3">
            <h4 className="font-sans font-medium text-xs flex items-center gap-1.5 mb-1.5 text-purple-600">
              <Sparkles size={13} /> Gerar Fundo com IA
            </h4>
            <div className="space-y-2">
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Ex: 'neon cyberpunk city, synthwave aesthetic, high quality 4k'..."
                className="w-full h-16 bg-zinc-50 border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs text-zinc-800 placeholder-zinc-400 focus:outline-none focus:border-purple-400 resize-none"
              />
              <button 
                onClick={handleGenerateBg}
                disabled={generatingBg || !aiPrompt.trim()}
                className="w-full py-1.5 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-40 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition-all"
              >
                {generatingBg ? "Gerando..." : "Gerar Fundo"}
              </button>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mt-auto pt-4 border-t border-zinc-100">
          <button 
            onClick={handleExport}
            className="flex-1 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium rounded-xl flex items-center justify-center gap-1.5 shadow"
          >
            <Download size={13} />
            Exportar PNG
          </button>
        </div>
      </div>

      {/* Canva Board Area (Right) */}
      <div className="flex-1 flex flex-col items-center justify-center bg-zinc-100 border border-zinc-200 rounded-2xl p-6 min-h-[450px] relative overflow-hidden">
        {selectedId && (
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2 bg-white/90 backdrop-blur border border-zinc-200 py-1 px-2.5 rounded-full text-[10px] font-medium text-zinc-600 shadow">
            <span>Elemento Selecionado</span>
            <button 
              onClick={() => deleteElement(selectedId)}
              className="p-1 hover:text-red-500 rounded-md transition-colors"
              title="Apagar elemento"
            >
              <Trash2 size={11} />
            </button>
          </div>
        )}

        {/* Draggable Canvas Stage */}
        <div 
          ref={containerRef}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          style={{ 
            width: `${canvasWidth}px`, 
            height: `${canvasHeight}px`,
            background: canvasBg,
            backgroundSize: "cover",
            backgroundPosition: "center"
          }}
          className="relative shadow-2xl rounded-xl border border-zinc-200 overflow-hidden select-none"
          id="canva-design-canvas-stage"
        >
          {elements.map((el) => {
            const isSelected = el.id === selectedId;
            return (
              <div
                key={el.id}
                onMouseDown={(e) => handleMouseDown(el, e)}
                style={{
                  position: "absolute",
                  left: `${el.x}px`,
                  top: `${el.y}px`,
                  width: `${el.width}px`,
                  height: `${el.height}px`,
                  zIndex: el.zIndex,
                  cursor: isDragging && selectedId === el.id ? "grabbing" : "grab"
                }}
                className={`group flex items-center justify-center transition-shadow ${isSelected ? "ring-2 ring-blue-500/80 shadow-lg bg-blue-500/5" : "hover:ring-1 hover:ring-zinc-400/40"}`}
              >
                {el.type === "shape" && el.shapeType === "rect" && (
                  <div className="w-full h-full rounded transition-colors" style={{ backgroundColor: el.color }} />
                )}
                {el.type === "shape" && el.shapeType === "circle" && (
                  <div className="w-full h-full rounded-full transition-colors" style={{ backgroundColor: el.color }} />
                )}
                {el.type === "shape" && el.shapeType === "triangle" && (
                  <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <polygon points="50,0 0,100 100,100" fill={el.color} />
                  </svg>
                )}
                {el.type === "text" && (
                  <div 
                    className="w-full h-full flex items-center text-left px-2"
                    style={{ 
                      color: el.color, 
                      fontSize: `${el.fontSize || 20}px`,
                      fontFamily: '"Space Grotesk", sans-serif',
                      fontWeight: 600,
                      wordBreak: "break-word"
                    }}
                  >
                    {el.content}
                  </div>
                )}

                {/* Inline drag handle icon */}
                <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/85 text-white p-0.5 rounded shadow">
                  <Move size={8} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
