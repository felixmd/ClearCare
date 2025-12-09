import React, { useState, useEffect } from 'react';
import { X, HeartPulse, Wind, Activity, Brain, Droplets, HelpCircle, Phone, Ambulance, Home, Bell, AlertTriangle, Send, Loader2, Edit3, CheckCircle2 } from 'lucide-react';
import { Language, PatientProfile, DischargeSummary } from '../types';
import { EMERGENCY_TRANSLATIONS } from '../constants';
import { generateCaregiverAlert } from '../services/geminiService';

interface EmergencyTriageProps {
  isOpen: boolean;
  onClose: () => void;
  profile: PatientProfile;
  summary: DischargeSummary | null;
  language: Language;
  onPlayAudio: (text: string) => Promise<void>;
}

type Symptom = 'chestPain' | 'breathing' | 'dizziness' | 'headache' | 'sugar' | 'other';
type Severity = 'mild' | 'moderate' | 'severe';
type VerdictType = '911' | 'doctor' | 'monitor';

const EmergencyTriage: React.FC<EmergencyTriageProps> = ({ isOpen, onClose, profile, summary, language, onPlayAudio }) => {
  const [step, setStep] = useState<number>(0); // 0: Symptom, 1: Severity, 2: Verdict, 3: Alert Preview, 4: Success
  const [selectedSymptom, setSelectedSymptom] = useState<Symptom | null>(null);
  const [selectedSeverity, setSelectedSeverity] = useState<Severity | null>(null);
  const [verdict, setVerdict] = useState<VerdictType | null>(null);
  
  // Alert State
  const [alertMessage, setAlertMessage] = useState<string>("");
  const [isGeneratingAlert, setIsGeneratingAlert] = useState<boolean>(false);

  const t = EMERGENCY_TRANSLATIONS[language];

  // Reset state when opened/closed
  useEffect(() => {
    if (isOpen) {
      setStep(0);
      setSelectedSymptom(null);
      setSelectedSeverity(null);
      setVerdict(null);
      setAlertMessage("");
    }
  }, [isOpen]);

  // Auto-close on Success Step
  useEffect(() => {
    // Fix: Use ReturnType<typeof setTimeout> instead of NodeJS.Timeout to support environments without Node types
    let timer: ReturnType<typeof setTimeout>;
    if (step === 4) {
      timer = setTimeout(() => {
        onClose();
      }, 4000); // Close after 4 seconds
    }
    return () => clearTimeout(timer);
  }, [step, onClose]);

  // Handle verdict calculation and TTS
  useEffect(() => {
    if (step === 2 && verdict) {
      let speechText = "";
      if (verdict === '911') {
        speechText = t.verdict.call911;
      } else if (verdict === 'doctor') {
        speechText = `${t.verdict.callDoctor}. ${getDoctorInfo()}`;
      } else {
        speechText = `${t.verdict.monitor}. ${t.verdict.monitorDesc}`;
      }
      onPlayAudio(speechText);
    }
  }, [step, verdict, language]);

  if (!isOpen) return null;

  const getDoctorInfo = () => {
    // Try to find a relevant doctor from follow-up or provide generic text
    if (summary?.follow_up && summary.follow_up.length > 0) {
        const doc = summary.follow_up[0];
        return `${doc.doctor} - ${doc.specialty}`;
    }
    return "Dr. Smith - (555) 123-4567";
  };

  const calculateVerdict = (symptom: Symptom, severity: Severity) => {
    let result: VerdictType = 'monitor';

    // Rule 1: Immediate 911 for Chest Pain, Breathing, or ANY Severe symptom
    if (symptom === 'chestPain' || symptom === 'breathing' || severity === 'severe') {
      result = '911';
    }
    // Rule 2: Call Doctor if Moderate, or if condition-specific risks exist
    else if (severity === 'moderate') {
      result = 'doctor';
    } 
    // Rule 3: Condition Checks (Smart Triage)
    else if (severity === 'mild') {
        // If diabetic has sugar issues -> Call Doctor even if mild (safer)
        if (symptom === 'sugar' && profile.conditions.some(c => c.toLowerCase().includes('diabetes'))) {
            result = 'doctor';
        }
        // If hypertensive has dizziness -> Call Doctor even if mild
        else if ((symptom === 'dizziness' || symptom === 'headache') && profile.conditions.some(c => c.toLowerCase().includes('hypertension'))) {
            result = 'doctor';
        }
        else {
            result = 'monitor';
        }
    }

    setVerdict(result);
    setStep(2);
  };

  const handleSymptomSelect = (symptom: Symptom) => {
    setSelectedSymptom(symptom);
    setStep(1);
  };

  const handleSeveritySelect = (severity: Severity) => {
    setSelectedSeverity(severity);
    if (selectedSymptom) {
        calculateVerdict(selectedSymptom, severity);
    }
  };

  const handleAlertCaregiver = async () => {
    if (!selectedSymptom || !selectedSeverity || !verdict) return;
    
    setIsGeneratingAlert(true);
    setStep(3); // Move to loading/preview
    
    try {
      const msg = await generateCaregiverAlert(
        { 
            symptom: t.symptoms[selectedSymptom], 
            severity: t.severity[selectedSeverity], 
            verdict: verdict === '911' ? 'Emergency (911)' : verdict === 'doctor' ? 'Call Doctor' : 'Monitor at home'
        },
        profile,
        summary,
        language
      );
      setAlertMessage(msg);
    } catch (e) {
      console.error("Failed to generate alert", e);
      setAlertMessage("I am feeling unwell. Please call me.");
    } finally {
      setIsGeneratingAlert(false);
    }
  };

  const handleSendMock = () => {
    // Transition to success screen instead of closing immediately
    setStep(4);
  };

  const getRelevantConditions = (symptom: Symptom, conditions: string[]) => {
    const s = symptom.toLowerCase();
    const relevant = conditions.filter(c => {
      const cond = c.toLowerCase();
      // Match Sugar -> Diabetes
      if (s.includes('sugar') && cond.includes('diabetes')) return true;
      // Match Cardiovascular/Neuro symptoms -> Hypertension/Heart
      if ((s.includes('chest') || s.includes('breath') || s.includes('head') || s.includes('dizz')) && 
          (cond.includes('hypertension') || cond.includes('blood pressure') || cond.includes('heart'))) return true;
      return false;
    });
    return relevant;
  };

  const symptomsList: { key: Symptom; icon: React.ReactNode; color: string }[] = [
    { key: 'chestPain', icon: <HeartPulse size={40} />, color: 'bg-red-100 text-red-600' },
    { key: 'breathing', icon: <Wind size={40} />, color: 'bg-blue-100 text-blue-600' },
    { key: 'dizziness', icon: <Activity size={40} />, color: 'bg-orange-100 text-orange-600' },
    { key: 'headache', icon: <Brain size={40} />, color: 'bg-purple-100 text-purple-600' },
    { key: 'sugar', icon: <Droplets size={40} />, color: 'bg-teal-100 text-teal-600' },
    { key: 'other', icon: <HelpCircle size={40} />, color: 'bg-gray-100 text-gray-600' },
  ];

  const relevantConditions = selectedSymptom ? getRelevantConditions(selectedSymptom, profile.conditions) : [];

  return (
    <div className="fixed inset-0 bg-white z-[60] flex flex-col overflow-hidden animate-fade-in">
      {/* Header (Hidden on Success Screen for cleaner look) */}
      {step !== 4 && (
        <div className="bg-red-600 p-4 flex justify-between items-center text-white shrink-0 shadow-md">
            <h2 className="text-xl font-bold uppercase tracking-wider flex items-center gap-2">
                <Activity /> {t.title}
            </h2>
            <button 
                onClick={onClose}
                className="bg-red-700 hover:bg-red-800 p-2 rounded-full transition-colors"
            >
            <X size={28} />
            </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center justify-center max-w-2xl mx-auto w-full">
        
        {/* Step 0: Symptoms */}
        {step === 0 && (
          <div className="w-full space-y-6">
            <h3 className="text-2xl md:text-3xl font-bold text-center text-gray-800">
                {t.questionSymptom}
            </h3>
            <div className="grid grid-cols-2 gap-4">
              {symptomsList.map((item) => (
                <button
                  key={item.key}
                  onClick={() => handleSymptomSelect(item.key)}
                  className={`flex flex-col items-center justify-center p-6 rounded-xl border-2 border-transparent shadow-sm transition-all hover:shadow-md hover:scale-105 ${item.color}`}
                >
                  <div className="mb-3">{item.icon}</div>
                  <span className="font-bold text-center text-lg leading-tight">
                    {t.symptoms[item.key]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 1: Severity */}
        {step === 1 && selectedSymptom && (
          <div className="w-full space-y-6">
            <h3 className="text-2xl md:text-3xl font-bold text-center text-gray-800">
              {t.questionSeverity}
            </h3>

            {/* Condition Warning Banner */}
            {relevantConditions.length > 0 && (
              <div className="bg-orange-50 border border-orange-200 p-4 rounded-xl text-orange-800 flex items-start gap-3 shadow-sm">
                <AlertTriangle size={24} className="shrink-0 mt-0.5 text-orange-600" />
                <p className="font-medium text-sm sm:text-base">
                  {t.conditionWarning
                    .replace('{conditions}', relevantConditions.join(', '))
                    .replace('{symptom}', t.symptoms[selectedSymptom])}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-4">
               {/* Mild */}
               <button 
                    onClick={() => handleSeveritySelect('mild')}
                    className="w-full p-4 bg-white hover:bg-green-50 rounded-xl border-2 border-gray-200 hover:border-green-400 transition-all group flex items-center gap-4 text-left shadow-sm"
                >
                    <span className="text-3xl shrink-0 group-hover:scale-110 transition-transform">🟢</span>
                    <div>
                        <div className="text-lg font-bold text-gray-800 group-hover:text-green-800">
                          {t.severity.mild}
                        </div>
                        <div className="text-gray-600 group-hover:text-green-700">
                          {t.severityDescriptions?.[selectedSymptom]?.mild || t.severity.mild}
                        </div>
                    </div>
                </button>

                {/* Moderate */}
                <button 
                    onClick={() => handleSeveritySelect('moderate')}
                    className="w-full p-4 bg-white hover:bg-yellow-50 rounded-xl border-2 border-gray-200 hover:border-yellow-400 transition-all group flex items-center gap-4 text-left shadow-sm"
                >
                    <span className="text-3xl shrink-0 group-hover:scale-110 transition-transform">🟡</span>
                    <div>
                        <div className="text-lg font-bold text-gray-800 group-hover:text-yellow-800">
                          {t.severity.moderate}
                        </div>
                        <div className="text-gray-600 group-hover:text-yellow-700">
                           {t.severityDescriptions?.[selectedSymptom]?.moderate || t.severity.moderate}
                        </div>
                    </div>
                </button>

                {/* Severe */}
                <button 
                    onClick={() => handleSeveritySelect('severe')}
                    className="w-full p-4 bg-white hover:bg-red-50 rounded-xl border-2 border-gray-200 hover:border-red-400 transition-all group flex items-center gap-4 text-left shadow-sm"
                >
                    <span className="text-3xl shrink-0 group-hover:scale-110 transition-transform">🔴</span>
                    <div>
                        <div className="text-lg font-bold text-gray-800 group-hover:text-red-800">
                          {t.severity.severe}
                        </div>
                        <div className="text-gray-600 group-hover:text-red-700">
                           {t.severityDescriptions?.[selectedSymptom]?.severe || t.severity.severe}
                        </div>
                    </div>
                </button>
            </div>
            
            <button 
                onClick={() => setStep(0)} 
                className="w-full text-center text-gray-500 hover:text-gray-700 font-medium py-2"
            >
                Back to Symptoms
            </button>
          </div>
        )}

        {/* Step 2: Verdict */}
        {step === 2 && verdict && (
          <div className="w-full space-y-8 text-center animate-scale-in">
            {verdict === '911' && (
                <div className="bg-red-50 border-4 border-red-500 rounded-3xl p-8 shadow-xl">
                    <Ambulance size={80} className="mx-auto text-red-600 mb-4 animate-pulse" />
                    <h2 className="text-3xl md:text-4xl font-black text-red-700 uppercase mb-4 leading-tight">
                        {t.verdict.call911}
                    </h2>
                    <a href="tel:911" className="block w-full bg-red-600 text-white text-2xl font-bold py-6 rounded-xl shadow-lg hover:bg-red-700 active:scale-95 transition-transform mt-6">
                        CALL 911
                    </a>
                </div>
            )}

            {verdict === 'doctor' && (
                <div className="bg-yellow-50 border-4 border-yellow-500 rounded-3xl p-8 shadow-xl">
                    <Phone size={80} className="mx-auto text-yellow-600 mb-4" />
                    <h2 className="text-3xl md:text-4xl font-black text-yellow-700 uppercase mb-4 leading-tight">
                        {t.verdict.callDoctor}
                    </h2>
                    <div className="bg-white p-6 rounded-xl border border-yellow-200 mb-6">
                        <p className="text-xl font-bold text-gray-800">{getDoctorInfo()}</p>
                    </div>
                    <a href="tel:5551234567" className="block w-full bg-yellow-500 text-white text-2xl font-bold py-6 rounded-xl shadow-lg hover:bg-yellow-600 active:scale-95 transition-transform">
                        CALL NOW
                    </a>
                </div>
            )}

            {verdict === 'monitor' && (
                <div className="bg-green-50 border-4 border-green-500 rounded-3xl p-8 shadow-xl">
                    <Home size={80} className="mx-auto text-green-600 mb-4" />
                    <h2 className="text-3xl font-black text-green-700 uppercase mb-2">
                        {t.verdict.monitor}
                    </h2>
                    <p className="text-xl text-green-800 font-medium">
                        {t.verdict.monitorDesc}
                    </p>
                </div>
            )}

            <button 
                onClick={handleAlertCaregiver}
                className="flex items-center justify-center gap-2 w-full bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold py-4 rounded-xl transition-colors"
            >
                <Bell size={20} />
                <span>
                   {t.verdict.alertCaregiver} {profile.caregiver?.name ? `(${profile.caregiver.name})` : ''}
                </span>
            </button>
            
            <button 
                onClick={() => setStep(0)} 
                className="block mx-auto text-gray-500 hover:text-gray-700 mt-4 underline"
            >
                Start Over
            </button>
          </div>
        )}

        {/* Step 3: Alert Preview */}
        {step === 3 && (
           <div className="w-full h-full flex flex-col animate-fade-in">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                 <Bell className="text-teal-600"/> 
                 Alert to: {profile.caregiver?.name}
              </h3>

              <div className="flex-1 relative">
                 {isGeneratingAlert ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-50 rounded-xl border border-gray-200">
                       <Loader2 size={32} className="animate-spin text-teal-600 mb-2"/>
                       <p className="text-gray-500 font-medium">Drafting smart alert...</p>
                    </div>
                 ) : (
                    <div className="h-full flex flex-col">
                      <div className="relative flex-1">
                        <textarea 
                           value={alertMessage}
                           onChange={(e) => setAlertMessage(e.target.value)}
                           className="w-full h-full p-4 bg-gray-50 border border-gray-300 rounded-xl resize-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-lg leading-relaxed"
                        />
                        <div className="absolute bottom-4 right-4 text-gray-400 bg-white p-2 rounded-lg border shadow-sm pointer-events-none">
                           <Edit3 size={16} />
                        </div>
                      </div>
                      
                      <div className="mt-4 grid grid-cols-2 gap-4">
                         <button 
                            onClick={() => setStep(2)}
                            className="py-3 px-4 rounded-xl font-bold text-gray-600 bg-gray-200 hover:bg-gray-300 transition-colors"
                         >
                            Cancel
                         </button>
                         <button 
                            onClick={handleSendMock}
                            className="py-3 px-4 rounded-xl font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md flex items-center justify-center gap-2 transition-transform active:scale-95"
                         >
                            <Send size={20} />
                            Send Alert
                         </button>
                      </div>
                    </div>
                 )}
              </div>
           </div>
        )}

        {/* Step 4: Success Screen */}
        {step === 4 && (
          <div className="flex flex-col items-center justify-center h-full text-center p-8 animate-scale-in w-full">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6 shadow-sm">
                <CheckCircle2 size={48} className="text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">
                {t.success?.title || "Alert Sent!"}
            </h3>
            <p className="text-lg text-gray-600 mb-8 max-w-sm">
                {t.success?.message || "Message sent to"} <span className="font-semibold text-gray-800">{profile.caregiver?.name}</span>
            </p>
            <button 
                onClick={onClose} 
                className="px-8 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-xl transition-colors"
            >
                {t.success?.close || "Close"}
            </button>
            <p className="mt-8 text-xs text-gray-400">Closing automatically...</p>
          </div>
        )}

      </div>
    </div>
  );
};

export default EmergencyTriage;