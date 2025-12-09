
import React, { useState, useEffect, useRef } from 'react';
import { Language, DischargeSummary, PatientProfile } from './types';
import { USER_PROFILE, UI_TRANSLATIONS, EMERGENCY_TRANSLATIONS } from './constants';
import { analyzeDischargeSummary, translateSummary, chatWithAssistant, generateSpeech, pcmToAudioBuffer, generateNarrativeSummary } from './services/geminiService';
import FileUpload from './components/FileUpload';
import LanguageSelector from './components/LanguageSelector';
import ChatWidget from './components/ChatWidget';
import EmergencyTriage from './components/EmergencyTriage';
import MedicationScanner from './components/MedicationScanner';
import { AlertTriangle, Clock, Calendar, CheckCircle2, User, Pill, Utensils, AlertOctagon, Heart, Stethoscope, Camera, Volume2, StopCircle, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  // State
  const [profile] = useState<PatientProfile>(USER_PROFILE);
  const [summary, setSummary] = useState<DischargeSummary | null>(null);
  const [language, setLanguage] = useState<Language>(Language.English);
  const [isLoading, setIsLoading] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isReadingAloud, setIsReadingAloud] = useState(false); // New state for narrative Read Aloud
  const [error, setError] = useState<string | null>(null);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  // Audio Context
  const audioContextRef = useRef<AudioContext | null>(null);
  const activeAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  // Translations
  const t = UI_TRANSLATIONS[language];
  const tEmergency = EMERGENCY_TRANSLATIONS[language];

  // Handlers
  const handleFileSelect = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      // Convert file to base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64Data = (reader.result as string).split(',')[1];
        try {
          const data = await analyzeDischargeSummary(base64Data, profile);
          setSummary(data);
          // Reset language to English on new upload as the baseline
          setLanguage(Language.English);
        } catch (err) {
          setError("Could not analyze the document. Please try a clearer image.");
        } finally {
          setIsLoading(false);
        }
      };
    } catch (err) {
      setError("Error processing file.");
      setIsLoading(false);
    }
  };

  const handleLanguageChange = async (newLang: Language) => {
    if (newLang === language) return;
    setLanguage(newLang);
    
    // Stop any active audio when language changes
    stopAudio();

    if (summary) {
      setIsTranslating(true);
      try {
        const translated = await translateSummary(summary, newLang);
        setSummary(translated);
      } catch (err) {
        setError("Translation failed. Please try again.");
      } finally {
        setIsTranslating(false);
      }
    }
  };

  const stopAudio = () => {
    if (activeAudioSourceRef.current) {
      try {
        activeAudioSourceRef.current.stop();
      } catch (e) {
        // Ignore errors if already stopped
      }
      activeAudioSourceRef.current = null;
    }
    setIsPlayingAudio(false);
    setIsReadingAloud(false);
  };

  const playAudioResponse = async (text: string) => {
    stopAudio(); // Stop any existing audio first
    
    try {
      setIsPlayingAudio(true);
      const audioData = await generateSpeech(text, language);

      // Gracefully handle empty audio (API error or empty response)
      if (!audioData || audioData.length === 0) {
          setIsPlayingAudio(false);
          return;
      }

      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const ctx = audioContextRef.current;
      
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      
      // Use helper to decode raw PCM instead of native decodeAudioData which expects headers
      const buffer = pcmToAudioBuffer(audioData, ctx, 24000);
      
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      
      activeAudioSourceRef.current = source;

      source.onended = () => {
        setIsPlayingAudio(false);
        activeAudioSourceRef.current = null;
      };
    } catch (e) {
      console.error("Audio playback error", e);
      setIsPlayingAudio(false);
    }
  };

  const handleReadAloud = async () => {
    if (isReadingAloud) {
      stopAudio();
      return;
    }

    if (!summary) return;

    setIsReadingAloud(true); // Shows loading state
    
    try {
      // 1. Generate Narrative Script
      const script = await generateNarrativeSummary(summary, profile, language);
      
      // 2. Convert to Audio
      const audioData = await generateSpeech(script, language);

      if (!audioData || audioData.length === 0) {
         setIsReadingAloud(false);
         return;
      }

      if (!audioContextRef.current) {
         audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') await ctx.resume();

      const buffer = pcmToAudioBuffer(audioData, ctx, 24000);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      
      activeAudioSourceRef.current = source;

      source.onended = () => {
        setIsReadingAloud(false);
        activeAudioSourceRef.current = null;
      };
    } catch (e) {
      console.error("Read Aloud Failed", e);
      setIsReadingAloud(false);
      setError("Failed to read summary aloud. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-teal-50 text-gray-800 pb-20">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <div className="bg-teal-600 text-white p-2 rounded-lg">
              <Heart size={24} fill="white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-teal-800 tracking-tight hidden sm:block">ClearCare</h1>
              <p className="text-xs text-gray-500 hidden sm:block">For {profile.name}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-4">
             {/* Emergency Trigger Button */}
             <button 
                onClick={() => setIsEmergencyOpen(true)}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg font-bold shadow-md animate-pulse flex items-center gap-2 text-sm sm:text-base transition-colors"
             >
                <AlertTriangle size={18} />
                <span>{tEmergency.button}</span>
             </button>

             <LanguageSelector
                currentLanguage={language}
                onLanguageChange={handleLanguageChange}
                disabled={isLoading || isTranslating}
             />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md flex items-center shadow-sm">
            <AlertOctagon className="mr-3" />
            <p>{error}</p>
          </div>
        )}

        {/* Upload Section (Always visible until summary loaded, then actionable via small button if needed - simplified here for UX) */}
        {!summary && (
           <div className="max-w-xl mx-auto mt-12">
             <div className="text-center mb-8">
               <h2 className="text-3xl font-bold text-teal-900 mb-2">{t.labels.heroTitle}</h2>
               <p className="text-gray-600">{t.labels.heroSubtitle}</p>
             </div>
             <FileUpload onFileSelect={handleFileSelect} isLoading={isLoading} />
           </div>
        )}

        {/* Loading / Translating State Overlay */}
        {(isTranslating) && (
          <div className="fixed inset-0 bg-white/80 z-50 flex flex-col items-center justify-center">
             <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mb-4"></div>
             <p className="text-teal-800 font-medium">{t.labels.translating} {language}...</p>
          </div>
        )}

        {/* Summary Dashboard */}
        {summary && !isLoading && (
          <div className="space-y-6 animate-fade-in">
            
            {/* Read Aloud Banner */}
            <button 
               onClick={handleReadAloud}
               className={`w-full flex items-center justify-between p-4 rounded-xl shadow-sm transition-all border-2 ${
                 isReadingAloud 
                 ? 'bg-indigo-600 text-white border-indigo-600' 
                 : 'bg-white text-indigo-700 border-indigo-100 hover:border-indigo-300'
               }`}
            >
               <div className="flex items-center gap-3">
                  {isReadingAloud ? (
                    <div className="animate-pulse flex gap-1">
                      <div className="h-4 w-1 bg-white animate-[bounce_1s_infinite]"></div>
                      <div className="h-6 w-1 bg-white animate-[bounce_1.2s_infinite]"></div>
                      <div className="h-4 w-1 bg-white animate-[bounce_0.8s_infinite]"></div>
                    </div>
                  ) : (
                    <Volume2 size={28} />
                  )}
                  <div className="text-left">
                     <h3 className="font-bold text-lg">
                        {isReadingAloud 
                           ? (activeAudioSourceRef.current ? t.labels.stopReading : t.labels.generatingAudio) 
                           : t.labels.readAloud}
                     </h3>
                     <p className={`text-sm ${isReadingAloud ? 'text-indigo-200' : 'text-gray-500'}`}>
                        {isReadingAloud ? "Click to stop" : "Hear a complete summary of your discharge instructions."}
                     </p>
                  </div>
               </div>
               {isReadingAloud ? (
                  activeAudioSourceRef.current ? <StopCircle size={32} /> : <Loader2 size={24} className="animate-spin" />
               ) : (
                  <div className="bg-indigo-50 p-2 rounded-full">
                     <Volume2 size={20} className="text-indigo-600"/>
                  </div>
               )}
            </button>

            {/* Warning Signs - High Priority */}
            {(summary.warning_signs?.length || 0) > 0 && (
              <section className="bg-red-50 border border-red-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center space-x-2 mb-4 text-red-700">
                  <AlertTriangle size={24} />
                  <h2 className="text-xl font-bold">{t.headers.callDoctor}</h2>
                </div>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {summary.warning_signs?.map((sign, idx) => (
                    <li key={idx} className="flex items-start space-x-3 bg-white p-3 rounded-lg border border-red-100">
                      <div className="mt-1 min-w-[6px] h-[6px] rounded-full bg-red-500" />
                      <span className="text-gray-800 font-medium">{sign}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Scanner CTA */}
            <section className="bg-gradient-to-r from-teal-600 to-teal-800 rounded-2xl p-6 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4 text-white relative overflow-hidden">
               <div className="flex items-center gap-4 z-10">
                  <div className="bg-white/20 p-3 rounded-full backdrop-blur-sm">
                    <Camera size={32} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Medication Checker</h2>
                    <p className="text-teal-100 opacity-90 hidden sm:block">Take a photo of your pill bottle to check for safety.</p>
                  </div>
               </div>
               <button 
                 onClick={() => setIsScannerOpen(true)}
                 className="w-full sm:w-auto bg-white text-teal-800 px-6 py-3 rounded-xl font-bold shadow-lg hover:bg-teal-50 transition-all active:scale-95 z-10 flex items-center justify-center gap-2"
               >
                 <Camera size={20} className="text-teal-600"/>
                 {t.labels.scanBtn}
               </button>
               {/* Decorative Circle */}
               <div className="absolute -right-12 -bottom-12 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
            </section>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Medications */}
              <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2 text-teal-700">
                    <Pill size={24} />
                    <h2 className="text-xl font-bold">{t.headers.medications}</h2>
                  </div>
                </div>
                
                <div className="space-y-4">
                  {summary.medications?.map((med, idx) => (
                    <div key={idx} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                      <div className="flex justify-between items-start">
                        <h3 className="font-bold text-gray-900 text-lg">{med.name}</h3>
                        <span className="bg-teal-50 text-teal-700 text-xs font-bold px-2 py-1 rounded-full uppercase">
                          {med.frequency}
                        </span>
                      </div>
                      <p className="text-gray-600 mt-1"><span className="font-semibold">{t.labels.dose}:</span> {med.dose}</p>
                      
                      {/* Potential Interactions Warning */}
                      {med.interactions && med.interactions.length > 0 && (
                        <div className="mt-2 bg-amber-50 border border-amber-200 rounded-lg p-3">
                          <h4 className="flex items-center gap-1.5 text-xs font-bold text-amber-700 uppercase tracking-wide mb-1">
                            <AlertTriangle size={14} className="shrink-0" />
                            Potential Interaction
                          </h4>
                          <ul className="text-sm text-amber-800 space-y-1">
                            {med.interactions.map((interaction, i) => (
                              <li key={i}>• {interaction}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {med.special_notes && (
                         <p className="text-sm text-blue-600 mt-2 bg-blue-50 p-2 rounded-md border border-blue-100">
                           <span className="font-semibold">{t.labels.note}:</span> {med.special_notes}
                         </p>
                      )}
                    </div>
                  ))}
                  {(!summary.medications || summary.medications.length === 0) && (
                    <p className="text-gray-500 italic">{t.empty.medications}</p>
                  )}
                </div>
              </section>

              {/* Reminders / Daily Schedule */}
              <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                 <div className="flex items-center space-x-2 mb-4 text-indigo-700">
                  <Clock size={24} />
                  <h2 className="text-xl font-bold">{t.headers.reminders}</h2>
                </div>
                <div className="space-y-3">
                  {summary.reminders?.map((reminder, idx) => (
                    <div key={idx} className="flex items-start p-3 rounded-lg bg-indigo-50/50 hover:bg-indigo-50 transition-colors">
                      <div className="bg-indigo-100 text-indigo-600 font-bold px-2 py-2 rounded-md text-xs sm:text-sm mr-3 w-28 text-center shrink-0 flex items-center justify-center min-h-[40px] leading-tight break-words">
                        {reminder.time}
                      </div>
                      <div className="flex-1 py-0.5">
                        <p className="text-gray-900 font-medium">{reminder.action}</p>
                        {reminder.medication && 
                         reminder.medication.trim().toLowerCase() !== 'none' && 
                         reminder.medication.trim().toLowerCase() !== 'n/a' && (
                          <p className="text-xs text-gray-500 mt-1">{reminder.medication}</p>
                        )}
                      </div>
                    </div>
                  ))}
                   {(!summary.reminders || summary.reminders.length === 0) && (
                    <p className="text-gray-500 italic">{t.empty.reminders}</p>
                  )}
                </div>
              </section>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Follow Up */}
              {(summary.follow_up?.length || 0) > 0 && (
                <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                  <div className="flex items-center space-x-2 mb-4 text-blue-700">
                    <Calendar size={24} />
                    <h2 className="text-xl font-bold">{t.headers.appointments}</h2>
                  </div>
                  <div className="space-y-4">
                    {summary.follow_up?.map((appt, idx) => (
                      <div key={idx} className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                        <div className="flex justify-between items-center mb-2">
                           <span className="font-bold text-blue-900">{appt.date}</span>
                           <span className="text-xs bg-white px-2 py-1 rounded text-blue-600 border border-blue-200">{appt.specialty}</span>
                        </div>
                        <p className="text-gray-800 font-medium">{appt.doctor}</p>
                        <p className="text-sm text-gray-600 mt-1">{appt.purpose}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Diet & Restrictions */}
              <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                 <div className="flex items-center space-x-2 mb-4 text-green-700">
                    <Utensils size={24} />
                    <h2 className="text-xl font-bold">{t.headers.dietLifestyle}</h2>
                 </div>
                 <div className="space-y-4">
                    {(summary.diet?.length || 0) > 0 && (
                      <div>
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">{t.headers.dietPlan}</h3>
                        <ul className="space-y-2">
                          {summary.diet?.map((item, idx) => (
                            <li key={idx} className="flex items-start space-x-2">
                               <CheckCircle2 size={16} className="text-green-500 mt-0.5 shrink-0" />
                               <span className="text-gray-700">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {(summary.restrictions?.length || 0) > 0 && (
                      <div className="pt-4 border-t border-gray-100">
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-2">{t.headers.restrictions}</h3>
                        <ul className="space-y-2">
                          {summary.restrictions?.map((item, idx) => (
                            <li key={idx} className="flex items-start space-x-2">
                               <AlertOctagon size={16} className="text-orange-500 mt-0.5 shrink-0" />
                               <span className="text-gray-700">{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                     {(!summary.diet?.length && !summary.restrictions?.length) && (
                        <p className="text-gray-500 italic">{t.empty.diet}</p>
                     )}
                 </div>
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Chat Widget replaces old voice widget */}
      <ChatWidget 
        summary={summary} 
        language={language}
        onPlayAudio={playAudioResponse}
        isPlayingAudio={isPlayingAudio}
      />

      {/* Emergency Triage Overlay */}
      <EmergencyTriage 
        isOpen={isEmergencyOpen} 
        onClose={() => setIsEmergencyOpen(false)}
        profile={profile}
        summary={summary}
        language={language}
        onPlayAudio={playAudioResponse}
      />

      {/* Medication Scanner Overlay */}
      <MedicationScanner
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        summary={summary}
        profile={profile}
        language={language}
      />
    </div>
  );
};

export default App;
