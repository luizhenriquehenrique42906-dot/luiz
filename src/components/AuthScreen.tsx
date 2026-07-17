import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';

interface AuthScreenProps {
  onLogin: (user: { name: string; email: string }) => void;
}

export default function AuthScreen({ onLogin }: AuthScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && email.trim()) {
      onLogin({ name: name.trim(), email: email.trim() });
    }
  };

  return (
    <div className="fixed inset-0 bg-[#0f0f11] flex flex-col items-center justify-center z-50 text-white font-sans p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="w-full max-w-md"
      >
        <div className="flex flex-col items-center mb-10 text-center">
          <motion.img 
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1, type: "spring" }}
            src="https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg" 
            alt="Gemini Star" 
            className="w-16 h-16 mb-4 object-contain"
          />
          <motion.img 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            src="https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Google_Gemini_logo_%28wordmark%29.svg/1024px-Google_Gemini_logo_%28wordmark%29.svg.png" 
            alt="Gemini Wordmark" 
            className="h-8 mb-4 object-contain brightness-0 invert"
          />
          <p className="text-zinc-400 text-sm tracking-wide">
            Crie sua conta ou faça login para continuar
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#181a1b] border border-zinc-800 p-8 rounded-2xl shadow-2xl">
          <div className="space-y-5">
            <div>
              <label htmlFor="name" className="block text-xs font-semibold text-zinc-400 mb-1.5 ml-1">
                Nome completo
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome"
                className="w-full bg-[#1e1f20] border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all"
                required
              />
            </div>
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-zinc-400 mb-1.5 ml-1">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full bg-[#1e1f20] border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all"
                required
              />
            </div>
            
            <button
              type="submit"
              disabled={!name.trim() || !email.trim()}
              className="w-full mt-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20"
            >
              <span>Acessar Gemini</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
