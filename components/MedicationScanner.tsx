
import React, { useState, useRef } from 'react';
import { Camera, X, CheckCircle2, AlertTriangle, AlertOctagon, Loader2, Scan, RefreshCw } from 'lucide-react';
import { Language, DischargeSummary, PatientProfile, MedicationScanResult } from '../types';
import { analyzeMedication, compressImage } from '../services/geminiService';

interface MedicationScannerProps {
  isOpen: boolean;
  onClose: () => void;
  summary: DischargeSummary | null;
  profile: PatientProfile;
  language: Language;
}

const MedicationScanner: React.FC<MedicationScannerProps> = ({ isOpen, onClose, summary, profile, language }) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<MedicationScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileInputKey, setFileInputKey] = useState(Date.now()); // Force reset input

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    setResult(null);
    setError(null);

    // Create a timeout promise that rejects after 25 seconds
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error("Request timed out")), 25000)
    );

    try {
      const base64Data = await compressImage(file);
      
      // Race between the actual analysis and the timeout
      const scanResult = await Promise.race([
        analyzeMedication(base64Data, summary, profile, language, 'image/jpeg'),
        timeoutPromise
      ]);
      
      setResult(scanResult);
    } catch (err: any) {
      console.error("Scan failed", err);
      let errorMessage = "Analysis failed. Please try a clearer image.";
      if (err.message === "Request timed out") {
        errorMessage = "The analysis took too long. Please check your connection and try again.";
      } else if (err.message && err.message.includes("JSON")) {
        errorMessage = "We couldn't read the medication clearly. Please try again.";
      }
      setError(errorMessage);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRetry = () => {
    setResult(null);
    setError(null);
    setFileInputKey(Date.now());
  };

  return (
    <div className="fixed inset-0 bg-black/90 z-[70] flex flex-col items-center justify-center p-4 animate-fade-in">
      <button 
        onClick={onClose} 
        className="absolute top-4 right-4 text-white hover:text-gray-300 p-2 rounded-full"
      >
        <X size={32} />
      </button>

      {/* Persistent Input - Moved outside conditional blocks so refs always work */}
      <input
        key={fileInputKey}
        type="file"
        accept="image/*"
        capture="environment"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Initial State: Prompt to Capture */}
      {!isAnalyzing && !result && !error && (
        <div className="text-center w-full max-w-md">
          <div className="bg-teal-900/50 p-8 rounded-3xl border border-teal-500/30 backdrop-blur-sm">
            <Scan size={64} className="text-teal-400 mx-auto mb-6 animate-pulse" />
            <h2 className="text-2xl font-bold text-white mb-2">Scan Medication</h2>
            <p className="text-teal-200 mb-8">
              Take a photo of a pill bottle, box, or blister pack to verify it against your discharge instructions.
            </p>
            
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full bg-teal-500 hover:bg-teal-600 text-white font-bold py-4 rounded-xl shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-3"
            >
              <Camera size={24} />
              Take Photo
            </button>
          </div>
        </div>
      )}

      {/* Analyzing State */}
      {isAnalyzing && (
        <div className="text-center">
           <Loader2 size={64} className="text-teal-400 mx-auto mb-6 animate-spin" />
           <p className="text-white text-xl font-medium">Analyzing Medication...</p>
           <p className="text-teal-300 text-sm mt-2">Compressing & Checking against your summary...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl p-8 text-center animate-scale-in">
           <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertOctagon size={40} className="text-red-500" />
           </div>
           <h3 className="text-2xl font-bold text-gray-800 mb-2">Scan Failed</h3>
           <p className="text-gray-600 mb-8">{error}</p>
           <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-4 rounded-xl transition-colors flex items-center justify-center gap-2"
           >
              <RefreshCw size={20} />
              Try Again
           </button>
        </div>
      )}

      {/* Result State */}
      {result && (
        <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl animate-scale-in">
          <div className={`p-6 ${
             result.safety_status === 'SAFE' ? 'bg-green-100' : 
             result.safety_status === 'WARNING' ? 'bg-red-100' : 'bg-yellow-100'
          }`}>
             <div className="flex items-center gap-3 mb-2">
                {result.safety_status === 'SAFE' && <CheckCircle2 size={32} className="text-green-600" />}
                {result.safety_status === 'WARNING' && <AlertOctagon size={32} className="text-red-600" />}
                {result.safety_status === 'CAUTION' && <AlertTriangle size={32} className="text-yellow-600" />}
                <h2 className={`text-2xl font-bold ${
                   result.safety_status === 'SAFE' ? 'text-green-800' : 
                   result.safety_status === 'WARNING' ? 'text-red-800' : 'text-yellow-800'
                }`}>
                  {result.title}
                </h2>
             </div>
             <p className="text-gray-700 font-medium leading-relaxed">{result.description}</p>
          </div>

          <div className="p-6 space-y-4">
             <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Detected</h3>
                <p className="text-xl font-bold text-gray-800">{result.detected_name}</p>
                <p className="text-gray-600">{result.detected_dose}</p>
             </div>

             {result.instructions && result.instructions !== "Not visible" && (
                <div className="bg-teal-50 p-4 rounded-xl border border-teal-100">
                   <h3 className="text-xs font-bold text-teal-600 uppercase tracking-wider mb-1">Instructions on Label</h3>
                   <p className="text-gray-800 italic">"{result.instructions}"</p>
                </div>
             )}

             <div className="grid grid-cols-2 gap-3 mt-4">
                <button 
                  onClick={handleRetry}
                  className="py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl"
                >
                  Scan Another
                </button>
                <button 
                  onClick={onClose}
                  className="py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl"
                >
                  Done
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicationScanner;
