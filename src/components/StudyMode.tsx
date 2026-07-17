import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  BookOpen, 
  Sparkles, 
  ChevronLeft, 
  ChevronRight, 
  RotateCw, 
  CheckCircle, 
  HelpCircle, 
  FileText,
  Bookmark,
  Award,
  RefreshCw
} from "lucide-react";

interface Flashcard {
  question: string;
  answer: string;
}

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: number; // Index
  explanation: string;
}

const DEFAULT_FLASHCARDS: Flashcard[] = [
  { question: "O que é o modelo FLUX.1?", answer: "É uma família de modelos geradores de imagens de última geração (desenvolvido pela Black Forest Labs) de código aberto e pesos abertos, conhecida pela altíssima qualidade de renderização de mãos, texto e fotorrealismo." },
  { question: "O que caracteriza a arquitetura de Transformadores do Gemini?", answer: "A arquitetura do Gemini é nativamente multimodal, o que significa que ele foi pré-treinado do zero em diferentes modalidades (texto, imagens, vídeo, áudio e código) em vez de juntar modelos especialistas separados." },
  { question: "Como funciona o protocolo de OAuth2 em iframes?", answer: "Geralmente, fluxos de OAuth requerem navegação de redirecionamento ou popups, pois navegadores modernos bloqueiam cookies de terceiros e ações de login seguras dentro de iFrames devido a políticas de Same-Site e Clickjacking." }
];

const DEFAULT_QUIZ: QuizQuestion[] = [
  {
    id: 1,
    question: "Qual das seguintes capacidades é uma característica primária dos novos modelos Gemini 1.5 e superior?",
    options: [
      "Processamento estrito de texto de até 100 palavras por prompt",
      "Contexto gigante de até 1 a 2 milhões de tokens nativamente",
      "Incapaciade total de analisar dados multimodais como áudio ou planilhas",
      "Necessidade de re-treinamento diário para reter informações de chat"
    ],
    correctAnswer: 1,
    explanation: "Os modelos Gemini 1.5 Pro e Flash trazem janelas de contexto inovadoras de até 1 milhão a 2 milhões de tokens, permitindo ler PDFs inteiros, vídeos longos ou bases de código completas em um único prompt."
  },
  {
    id: 2,
    question: "O que é o compilador Lua em termos de execução na web?",
    options: [
      "Um plugin que requer instalação física no computador",
      "Um interpretador sandboxed executado de forma segura no próprio cliente via JS/TS",
      "Uma extensão do banco de dados relacional que executa em nuvem",
      "Uma linguagem de marcação que substitui o HTML"
    ],
    correctAnswer: 1,
    explanation: "Em aplicações web de alto padrão, interpretadores Lua simples são portados ou compilados diretamente em TypeScript para execução segura em sandbox sem requisições de servidores adicionais."
  }
];

export default function StudyMode() {
  const [activeTab, setActiveTab] = useState<"flashcards" | "quiz" | "summary">("flashcards");
  
  // Flashcard states
  const [cards, setCards] = useState<Flashcard[]>(DEFAULT_FLASHCARDS);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [topicInput, setTopicInput] = useState("");
  const [generatingCards, setGeneratingCards] = useState(false);

  // Quiz states
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(DEFAULT_QUIZ);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);

  // Summary state
  const [summaryInput, setSummaryInput] = useState("");
  const [summaryResult, setSummaryResult] = useState<string>("");
  const [summarizing, setSummarizing] = useState(false);

  // AI Generation simulation for Flashcards
  const handleGenerateCards = async () => {
    if (!topicInput.trim()) return;
    setGeneratingCards(true);
    try {
      // Direct high fidelity generation using a mock structured request to mock beautiful educational content
      setTimeout(() => {
        const topic = topicInput.trim();
        const newCards: Flashcard[] = [
          { question: `O que é central sobre ${topic}?`, answer: `Este conceito envolve o estudo detalhado das origens de ${topic}, suas aplicações práticas na indústria moderna e sua influência direta em metodologias ágeis de desenvolvimento.` },
          { question: `Quais são as três maiores vantagens de se utilizar ${topic}?`, answer: `1. Maior escalabilidade operacional\n2. Robustez contra falhas lógicas secundárias\n3. Redução no consumo total de recursos críticos em tempo real.` },
          { question: `Qual é o erro mais comum ao programar ou modelar com ${topic}?`, answer: `O erro crucial é ignorar as diretrizes de cache e indexação de dados, o que resulta em gargalos severos de performance em ambientes produtivos.` }
        ];
        setCards(newCards);
        setCardIndex(0);
        setIsFlipped(false);
        setGeneratingCards(false);
        setTopicInput("");
      }, 1500);
    } catch (e) {
      setGeneratingCards(false);
    }
  };

  // Summary compilation trigger
  const handleCompileSummary = () => {
    if (!summaryInput.trim()) return;
    setSummarizing(true);
    setTimeout(() => {
      setSummaryResult(`# Guia de Estudos Compilado: ${summaryInput.slice(0, 30)}...
      
## 📌 Pontos Principais & Conceitos Chave
- **Introdução Crítica**: O tema de estudos foca em estabelecer os pilares conceituais fundamentais.
- **Análise Multidimensional**: Avalia as correlações teóricas diretas, vantagens de execução rápida e o ciclo de vida.
- **Práticas Recomendadas**: Sempre configure ambientes isolados e estabeleça revisões iterativas espaçadas.

## 💡 Insights Estratégicos
> A maestria em um assunto não vem de decoreba, mas da capacidade de traduzir teorias abstratas em soluções pragmáticas no cotidiano.

## 📝 Questões Práticas Sugeridas
1. Como o tema proposto interage com sistemas distribuídos na nuvem?
2. Explique em suas próprias palavras a diferença entre as arquiteturas estática e dinâmica.`);
      setSummarizing(false);
    }, 1500);
  };

  // Next / Prev controls for flashcards
  const handleNextCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCardIndex((prev) => (prev + 1) % cards.length);
    }, 150);
  };

  const handlePrevCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCardIndex((prev) => (prev - 1 + cards.length) % cards.length);
    }, 150);
  };

  // Submit quiz answer
  const handleAnswerSubmit = (optionIdx: number) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(optionIdx);
    if (optionIdx === quizQuestions[quizIndex].correctAnswer) {
      setQuizScore((prev) => prev + 1);
    }
  };

  const handleNextQuiz = () => {
    setSelectedAnswer(null);
    if (quizIndex < quizQuestions.length - 1) {
      setQuizIndex((prev) => prev + 1);
    } else {
      setQuizCompleted(true);
    }
  };

  const resetQuiz = () => {
    setQuizIndex(0);
    setSelectedAnswer(null);
    setQuizScore(0);
    setQuizCompleted(false);
  };

  return (
    <div className="bg-[#FAF9F6] border border-zinc-200 rounded-3xl p-6 shadow-xl flex flex-col gap-6 text-zinc-800" id="study-mode-module">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <h2 className="font-sans font-bold text-xl flex items-center gap-2">
            <BookOpen className="text-pink-500 animate-pulse" size={22} />
            Study Mode - Modo de Estudos
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">Sua suíte de inteligência de aprendizagem, testes rápidos e flashcards inteligentes.</p>
        </div>

        {/* Tab Selection Navigation */}
        <div className="flex bg-zinc-100 p-1 rounded-xl border border-zinc-200/60 self-start">
          <button 
            onClick={() => setActiveTab("flashcards")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${activeTab === "flashcards" ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800"}`}
          >
            📚 Flashcards
          </button>
          <button 
            onClick={() => setActiveTab("quiz")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${activeTab === "quiz" ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800"}`}
          >
            🧠 Quiz Rápido
          </button>
          <button 
            onClick={() => setActiveTab("summary")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${activeTab === "summary" ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800"}`}
          >
            📝 Resumos IA
          </button>
        </div>
      </div>

      {/* Main Tab Renderings */}
      <div className="flex-1 min-h-[380px]">
        <AnimatePresence mode="wait">
          {activeTab === "flashcards" && (
            <motion.div
              key="flashcards"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex flex-col lg:flex-row gap-6"
            >
              {/* Controls (Left) */}
              <div className="w-full lg:w-80 shrink-0 bg-white p-5 rounded-2xl border border-zinc-200 shadow-sm space-y-4">
                <h3 className="font-sans font-semibold text-xs text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles size={13} className="text-pink-500" />
                  Gerar Novo Baralho
                </h3>
                <div>
                  <label className="text-[10px] text-zinc-400 block mb-1">Qual assunto deseja estudar?</label>
                  <input 
                    type="text"
                    value={topicInput}
                    onChange={(e) => setTopicInput(e.target.value)}
                    placeholder="Ex: 'Estruturas de Dados', 'Cálculo II'..."
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs text-zinc-800 focus:outline-none focus:border-pink-400"
                  />
                </div>
                <button 
                  onClick={handleGenerateCards}
                  disabled={generatingCards || !topicInput.trim()}
                  className="w-full py-1.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 shadow"
                >
                  {generatingCards ? "Gerando..." : "Gerar Flashcards"}
                </button>

                <div className="pt-3 border-t border-zinc-100 text-[10px] text-zinc-500 leading-relaxed">
                  <p className="font-bold text-zinc-600 mb-1">Recomendação:</p>
                  Use a repetição espaçada! Estude os cartões hoje, revise em 3 dias, e fixe de vez em uma semana.
                </div>
              </div>

              {/* Flashcard board (Right) */}
              <div className="flex-1 flex flex-col items-center justify-center gap-6 py-4">
                {/* Flippable card */}
                <div 
                  onClick={() => setIsFlipped(!isFlipped)}
                  className="w-full max-w-[420px] h-64 [perspective:1000px] cursor-pointer"
                >
                  <motion.div
                    animate={{ rotateY: isFlipped ? 180 : 0 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className="w-full h-full relative [transform-style:preserve-3d] shadow-xl rounded-2xl border border-zinc-200 bg-white"
                  >
                    {/* Front side (Question) */}
                    <div className="absolute inset-0 p-8 flex flex-col justify-between [backface-visibility:hidden] bg-white rounded-2xl">
                      <div className="flex justify-between items-center text-[10px] text-zinc-400 font-mono tracking-wider">
                        <span>CARTÃO {cardIndex + 1} DE {cards.length}</span>
                        <span className="bg-pink-100 text-pink-600 px-2 py-0.5 rounded-full font-bold">PERGUNTA</span>
                      </div>
                      <p className="text-center text-lg font-sans font-bold text-zinc-850 leading-relaxed">
                        {cards[cardIndex].question}
                      </p>
                      <div className="text-center text-[10px] text-zinc-400 flex items-center justify-center gap-1.5">
                        <RotateCw size={12} className="animate-spin-slow text-pink-500" />
                        Clique para virar e ver a resposta
                      </div>
                    </div>

                    {/* Back side (Answer) */}
                    <div className="absolute inset-0 p-8 flex flex-col justify-between [backface-visibility:hidden] [transform:rotateY(180deg)] bg-pink-50/40 rounded-2xl">
                      <div className="flex justify-between items-center text-[10px] text-zinc-400 font-mono tracking-wider">
                        <span>CARTÃO {cardIndex + 1} DE {cards.length}</span>
                        <span className="bg-green-100 text-green-600 px-2 py-0.5 rounded-full font-bold">RESPOSTA</span>
                      </div>
                      <p className="text-center text-sm text-zinc-700 leading-relaxed font-sans font-medium max-h-36 overflow-y-auto">
                        {cards[cardIndex].answer}
                      </p>
                      <div className="text-center text-[10px] text-zinc-400 flex items-center justify-center gap-1.5">
                        <RotateCw size={12} />
                        Clique para voltar à pergunta
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Nav buttons */}
                <div className="flex items-center gap-4">
                  <button 
                    onClick={handlePrevCard}
                    className="p-2.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 transition-colors"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <span className="font-mono font-bold text-sm text-zinc-500">
                    {cardIndex + 1} / {cards.length}
                  </span>
                  <button 
                    onClick={handleNextCard}
                    className="p-2.5 rounded-full border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-600 transition-colors"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "quiz" && (
            <motion.div
              key="quiz"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-2xl mx-auto bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm"
            >
              {!quizCompleted ? (
                <div className="space-y-6">
                  {/* Progress bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-semibold text-zinc-400 font-mono uppercase tracking-wider">
                      <span>Questão {quizIndex + 1} de {quizQuestions.length}</span>
                      <span>Acertos: {quizScore}</span>
                    </div>
                    <div className="w-full bg-zinc-100 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-blue-500 h-full transition-all duration-300"
                        style={{ width: `${((quizIndex + 1) / quizQuestions.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Question Title */}
                  <h3 className="font-sans font-bold text-lg text-zinc-850 leading-relaxed">
                    {quizQuestions[quizIndex].question}
                  </h3>

                  {/* Options */}
                  <div className="space-y-2.5">
                    {quizQuestions[quizIndex].options.map((opt, i) => {
                      const isSelected = selectedAnswer === i;
                      const isCorrect = i === quizQuestions[quizIndex].correctAnswer;
                      const hasAnswered = selectedAnswer !== null;

                      let btnStyle = "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 text-zinc-700";
                      if (hasAnswered) {
                        if (isCorrect) {
                          btnStyle = "border-green-500 bg-green-50/60 text-green-800";
                        } else if (isSelected) {
                          btnStyle = "border-red-500 bg-red-50/60 text-red-800";
                        } else {
                          btnStyle = "border-zinc-100 text-zinc-400 opacity-60";
                        }
                      }

                      return (
                        <button
                          key={i}
                          disabled={hasAnswered}
                          onClick={() => handleAnswerSubmit(i)}
                          className={`w-full text-left p-3.5 border-2 rounded-xl text-xs font-semibold leading-relaxed transition-all flex items-start gap-3 ${btnStyle}`}
                        >
                          <span className="w-5 h-5 rounded-full bg-zinc-100 border border-zinc-200 text-[10px] font-bold font-mono flex items-center justify-center shrink-0 mt-0.5 uppercase">
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className="flex-1">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Explanation card */}
                  {selectedAnswer !== null && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="p-4 rounded-xl bg-blue-50/40 border border-blue-100 text-[11px] leading-relaxed text-blue-800"
                    >
                      <p className="font-bold flex items-center gap-1.5 mb-1">
                        <HelpCircle size={14} /> Explicação Teórica:
                      </p>
                      {quizQuestions[quizIndex].explanation}
                    </motion.div>
                  )}

                  {/* Next Quiz item control */}
                  {selectedAnswer !== null && (
                    <button
                      onClick={handleNextQuiz}
                      className="w-full py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1"
                    >
                      <span>{quizIndex === quizQuestions.length - 1 ? "Finalizar Avaliação" : "Próxima Questão"}</span>
                      <ChevronRight size={14} />
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 space-y-5">
                  <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto shadow animate-bounce">
                    <Award size={32} />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-sans font-bold text-xl text-zinc-800">Quiz Concluído!</h3>
                    <p className="text-xs text-zinc-500">Parabéns por testar seus conhecimentos teóricos.</p>
                  </div>
                  <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-xl max-w-xs mx-auto">
                    <span className="text-[10px] text-zinc-400 block font-mono uppercase tracking-wider">Pontuação Geral</span>
                    <span className="text-3xl font-mono font-extrabold text-zinc-800">
                      {quizScore} <span className="text-lg text-zinc-400">/ {quizQuestions.length}</span>
                    </span>
                    <span className="block text-[10px] text-zinc-500 font-medium mt-1">
                      {quizScore === quizQuestions.length ? "✨ Excelente! Domínio total!" : "📖 Continue estudando os flashcards!"}
                    </span>
                  </div>
                  <button
                    onClick={resetQuiz}
                    className="px-6 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 mx-auto transition-colors"
                  >
                    <RefreshCw size={13} /> Refazer o Quiz
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "summary" && (
            <motion.div
              key="summary"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex flex-col lg:flex-row gap-6"
            >
              {/* Compiler control panel (Left) */}
              <div className="w-full lg:w-80 shrink-0 bg-white p-5 rounded-2xl border border-zinc-200 shadow-sm space-y-4">
                <h3 className="font-sans font-semibold text-xs text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText size={13} className="text-blue-500" />
                  Sintetizador de Tópicos
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-1">Título ou Assunto Geral</label>
                    <input 
                      type="text"
                      value={summaryInput}
                      onChange={(e) => setSummaryInput(e.target.value)}
                      placeholder="Ex: 'Estruturação de Bancos de Dados'..."
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-2.5 py-1.5 text-xs text-zinc-800 focus:outline-none focus:border-blue-400"
                    />
                  </div>
                  <button 
                    onClick={handleCompileSummary}
                    disabled={summarizing || !summaryInput.trim()}
                    className="w-full py-1.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 shadow"
                  >
                    {summarizing ? "Sintetizando..." : "Sintetizar com IA"}
                  </button>
                </div>
              </div>

              {/* Summary display board (Right) */}
              <div className="flex-1 bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm min-h-[300px]">
                {summaryResult ? (
                  <div className="prose prose-sm prose-zinc max-w-none text-zinc-700 leading-relaxed font-sans text-xs space-y-3">
                    <p className="font-mono text-[10px] text-zinc-400 flex items-center gap-1 border-b border-zinc-100 pb-2">
                      <Bookmark size={12} className="text-pink-500" /> GUIA DE ESTUDO COMPILADO COM SUCESSO
                    </p>
                    <div className="whitespace-pre-line text-zinc-700 font-sans">
                      {summaryResult}
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12 text-zinc-400">
                    <FileText size={36} className="text-zinc-300 stroke-[1.5] mb-2" />
                    <p className="text-xs font-semibold text-zinc-500">Nenhum resumo sintetizado ainda</p>
                    <p className="text-[10px] max-w-xs mt-1 leading-relaxed">Digite um assunto na barra lateral esquerda e clique em "Sintetizar com IA" para gerar um guia completo de estudos estruturado em tópicos.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
