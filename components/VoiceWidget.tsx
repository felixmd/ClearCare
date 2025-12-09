import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, X } from 'lucide-react';
import { Language } from '../types';

interface VoiceWidgetProps {
  language: Language;
  onVoiceInput: (text: string) => void;
  isProcessing: boolean;
  isPlayingAudio: boolean;
}

const VoiceWidget: React.FC<VoiceWidgetProps> = ({ language, onVoiceInput, isProcessing, isPlayingAudio }) => {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null); // Type 'any' used because webkitSpeechRecognition is not standard in all TS libs

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setIsListening(false);
        onVoiceInput(transcript);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [onVoiceInput]);

  // Update language dynamically
  useEffect(() => {
    if (recognitionRef.current) {
      // Map enum to BCP 47 language tag
      const langMap: Record<string, string> = {
        [Language.English]: 'en-US',
        [Language.Malayalam]: 'ml-IN',
        [Language.Spanish]: 'es-ES',
        [Language.Hindi]: 'hi-IN'
      };
      recognitionRef.current.lang = langMap[language] || 'en-US';
    }
  }, [language]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {
        console.error("Mic start failed", e);
      }
    }
  };

  if (!recognitionRef.current) return null; // Hide if not supported

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end space-y-2">
      {/* Visual Indicator for processing */}
      {(isProcessing || isPlayingAudio) && (
        <div className="bg-white px-4 py-2 rounded-lg shadow-lg border border-teal-100 mb-2 animate-bounce">
            <span className="text-teal-700 font-medium text-sm flex items-center gap-2">
               {isPlayingAudio ? <Volume2 size={16} className="animate-pulse"/> : null}
               {isPlayingAudio ? "Speaking..." : "Thinking..."}
            </span>
        </div>
      )}

      {/* Main Mic Button */}
      <button
        onClick={toggleListening}
        className={`p-4 rounded-full shadow-xl transition-all duration-300 transform hover:scale-105 ${
          isListening
            ? 'bg-red-500 hover:bg-red-600 animate-pulse ring-4 ring-red-200'
            : 'bg-teal-600 hover:bg-teal-700 text-white'
        }`}
      >
        {isListening ? (
          <MicOff size={32} className="text-white" />
        ) : (
          <Mic size={32} />
        )}
      </button>
    </div>
  );
};

export default VoiceWidget;