import React, { useState, useEffect } from 'react';
import MarkdownRenderer from './MarkdownRenderer';

interface TypingEffectProps {
  text: string;
  speedMs?: number;
  onComplete?: () => void;
}

export default function TypingEffect({ text, speedMs = 50, onComplete }: TypingEffectProps) {
  const [displayedText, setDisplayedText] = useState('');
  
  useEffect(() => {
    let currentText = '';
    const words = text.split(' ');
    let currentIndex = 0;
    
    setDisplayedText('');
    
    if (words.length === 0) {
      if (onComplete) onComplete();
      return;
    }

    const intervalId = setInterval(() => {
      if (currentIndex < words.length) {
        currentText += (currentIndex === 0 ? '' : ' ') + words[currentIndex];
        setDisplayedText(currentText);
        currentIndex++;
      } else {
        clearInterval(intervalId);
        if (onComplete) {
          onComplete();
        }
      }
    }, speedMs);
    
    return () => clearInterval(intervalId);
  }, [text, speedMs]); // intentionally leaving onComplete out to avoid re-triggering

  return <MarkdownRenderer content={displayedText} />;
}
