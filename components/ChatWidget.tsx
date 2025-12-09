import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Mic, MicOff, Volume2, Loader2 } from 'lucide-react';
import { Language, DischargeSummary, ChatMessage } from '../types';
import { chatWithAssistant, transcribeAudio } from '../services/geminiService';

interface ChatWidgetProps {
  summary: DischargeSummary | null;
  language: Language;
  onPlayAudio: (text: string) => Promise<void>;
  isPlayingAudio: boolean;
}

const ChatWidget: React.FC<ChatWidgetProps> = ({ summary, language, onPlayAudio, isPlayingAudio }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Initialize or update greeting based on summary availability
  useEffect(() => {
    setMessages((prev) => {
      // If no messages, set initial greeting
      if (prev.length === 0) {
        return [{
          role: 'model',
          text: summary 
            ? `Hello! I've analyzed your discharge summary. Feel free to ask me anything about your medications or reminders.`
            : `Hello! Please upload your discharge summary so I can help you better.`,
          timestamp: new Date()
        }];
      }

      // If the only message is the "Please upload" prompt, and we now have a summary, update it.
      // This fixes the issue where opening chat after upload still showed the old "Please upload" prompt.
      const isDefaultPrompt = prev.length === 1 && prev[0].role === 'model' && prev[0].text.includes("Please upload");
      
      if (summary && isDefaultPrompt) {
        return [{
          role: 'model',
          text: `Hello! I've analyzed your discharge summary. Feel free to ask me anything about your medications or reminders.`,
          timestamp: new Date()
        }];
      }

      return prev;
    });
  }, [summary]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSendMessage = async (textOverride?: string) => {
    const text = textOverride || inputText;
    if (!text.trim()) return;

    // Add user message
    const userMsg: ChatMessage = { role: 'user', text, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const responseText = await chatWithAssistant(text, summary, language);
      
      const modelMsg: ChatMessage = { role: 'model', text: responseText, timestamp: new Date() };
      setMessages(prev => [...prev, modelMsg]);
      
      // Automatically play audio response
      await onPlayAudio(responseText);
    } catch (error) {
      console.error("Chat error:", error);
      const errorMsg: ChatMessage = { 
        role: 'model', 
        text: "I'm having trouble connecting right now. Please try again.", 
        timestamp: new Date() 
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        setIsLoading(true);
        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          
          // Convert blob to base64
          const reader = new FileReader();
          reader.readAsDataURL(audioBlob);
          reader.onloadend = async () => {
            const base64String = (reader.result as string).split(',')[1];
            try {
              // Transcribe using Gemini
              const transcription = await transcribeAudio(base64String, 'audio/webm');
              if (transcription.trim()) {
                await handleSendMessage(transcription);
              } else {
                 setMessages(prev => [...prev, { role: 'model', text: "I couldn't hear you clearly. Please try again.", timestamp: new Date() }]);
              }
            } catch (e) {
              console.error("Transcription failed", e);
            } finally {
               setIsLoading(false);
            }
          };
        } catch (e) {
          console.error("Processing audio failed", e);
          setIsLoading(false);
        }
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Microphone access denied", err);
      alert("Microphone access is needed for voice input.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 bg-teal-600 hover:bg-teal-700 text-white p-4 rounded-full shadow-xl transition-all hover:scale-105 flex items-center justify-center"
        aria-label="Open Chat"
      >
        <MessageCircle size={32} />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-[90vw] md:w-[380px] h-[500px] bg-white rounded-2xl shadow-2xl flex flex-col border border-gray-200 overflow-hidden font-sans">
      {/* Header */}
      <div className="bg-teal-600 p-4 flex justify-between items-center text-white shrink-0">
        <h3 className="font-semibold text-lg flex items-center gap-2">
           Ask ClearCare
           {isPlayingAudio && <Volume2 size={16} className="animate-pulse" />}
        </h3>
        <button onClick={() => setIsOpen(false)} className="hover:bg-teal-700 p-1 rounded-full transition">
          <X size={20} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] p-3 text-sm ${
                msg.role === 'user'
                  ? 'bg-teal-100 text-teal-900 rounded-t-xl rounded-bl-xl'
                  : 'bg-white text-gray-800 border border-gray-200 rounded-t-xl rounded-br-xl shadow-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
             <div className="bg-white border border-gray-200 p-3 rounded-t-xl rounded-br-xl shadow-sm flex items-center gap-2">
                <Loader2 size={16} className="animate-spin text-teal-600" />
                <span className="text-xs text-gray-400">Thinking...</span>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 bg-white border-t border-gray-100 shrink-0">
        <div className="flex items-end gap-2">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder={isRecording ? "Listening..." : "Type your question..."}
            className="flex-1 resize-none bg-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 max-h-24 disabled:opacity-50"
            rows={1}
            disabled={isLoading || isRecording}
          />
          
          {inputText.trim() ? (
            <button
              onClick={() => handleSendMessage()}
              disabled={isLoading}
              className="bg-teal-600 hover:bg-teal-700 text-white p-3 rounded-full shadow-sm transition-colors disabled:opacity-50"
            >
              <Send size={20} />
            </button>
          ) : (
            <button
              onMouseDown={startRecording}
              onMouseUp={stopRecording}
              onTouchStart={startRecording}
              onTouchEnd={stopRecording}
              disabled={isLoading}
              className={`p-3 rounded-full shadow-sm transition-colors ${
                isRecording 
                  ? 'bg-red-500 text-white animate-pulse ring-4 ring-red-100' 
                  : 'bg-gray-200 hover:bg-gray-300 text-gray-600'
              }`}
              title="Hold to speak"
            >
              {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
            </button>
          )}
        </div>
        {isRecording && <p className="text-xs text-center text-red-500 mt-2 font-medium">Release to send</p>}
      </div>
    </div>
  );
};

export default ChatWidget;