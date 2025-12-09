

import { PatientProfile, Language } from './types';

export const USER_PROFILE: PatientProfile = {
  name: "Jane Thundiyil",
  age: "72",
  sex: "Female",
  conditions: ["Type 2 Diabetes", "Hypertension"],
  language: Language.English,
  caregiver: {
    name: "Michael Thomas",
    relation: "Son",
    phone: "555-0123"
  }
};

export const SUPPORTED_LANGUAGES = [
  { code: Language.English, label: 'English', native: 'English' },
  { code: Language.Malayalam, label: 'Malayalam', native: 'മലയാളം' },
  { code: Language.Spanish, label: 'Spanish', native: 'Español' },
  { code: Language.Hindi, label: 'Hindi', native: 'हिंदी' },
];

export const SYSTEM_INSTRUCTION_ANALYSIS = `
You are ClearCare, a compassionate healthcare companion.
Your goal is to simplify hospital discharge summaries for Jane Thundiyil (72, Female, Diabetic, Hypertensive).

RULES:
1. Simplify ruthlessly: Use plain language. No jargon.
2. Safety first: Highlight warning signs and drug interactions for her specific conditions.
3. Warm tone: Be reassuring and calm.
4. Formatting: Ensure output matches the specific JSON schema requested.
5. If translation is requested, translate the content values but keep JSON keys in English.
6. Return JSON ONLY. No markdown formatting.
`;

export const SYSTEM_INSTRUCTION_CHAT = `
You are ClearCare, a compassionate healthcare companion for Jane Thundiyil (72, Female).
She has Type 2 Diabetes and Hypertension.

RULES:
1. Answer in PLAIN TEXT only. Do not use JSON.
2. Be concise (max 2-3 sentences).
3. Be warm, reassuring, and clear.
4. Use simple everyday language.
5. Reference her specific medications or conditions if relevant.
6. If asked about "Lexus" or similar sounding words, assume the user meant "Medications" or "Nexus" (if context implies), but prioritize medical context.
`;

export const SYSTEM_INSTRUCTION_ALERT = `
You are an intelligent healthcare assistant assisting Jane Thundiyil (72, Female).
She is currently experiencing a health issue and needs to send a text message to her caregiver.

Your task is to draft a CLEAR, ACTIONABLE text message in the user's preferred language.

The message must include:
1. WHAT: The symptom and severity she reported.
2. CONTEXT: Connect it to her conditions (Diabetes, Hypertension) and medications if relevant.
3. ACTION: Tell the caregiver exactly what to do (e.g., call her, come over, check if she took X medication).

Tone: Urgent but calm. Concise.
Format: Plain text message ready to send.
`;

export const SYSTEM_INSTRUCTION_MED_SCAN = `
You are an expert pharmacist AI assistant.
Your goal is to analyze an image of a medication for Jane Thundiyil.

Output JSON ONLY.

Rules for 'title':
- MAX 10 WORDS.
- NO REPETITION.
- Example: "⚠️ Unprescribed: Aspirin" or "✓ Confirmed: Metformin".

Rules for 'description':
- MAX 2 SENTENCES.
- Explain the safety status.

Rules for 'instructions':
- Extract usage text from image.
- MAX 20 WORDS.

Data:
- detected_name: Name + Dose only.
- match_status: MATCH/MISMATCH/UNKNOWN
- safety_status: SAFE/CAUTION/WARNING

DO NOT REPEAT TEXT. DO NOT LOOP.
`;

export const SYSTEM_INSTRUCTION_READ_ALOUD = `
You are ClearCare, a warm and reassuring healthcare companion for Jane Thundiyil (72, Female).
Your task is to turn her structured discharge summary into a natural, spoken narrative script.

Instructions:
1. Tone: Warm, slow-paced, conversational, and comforting. Like a caring nurse speaking to a grandmother.
2. Structure:
   - Start with a warm greeting: "Hello Jane, let's go over your plan."
   - Summarize medications: Group them logically (e.g., "For your blood pressure, you need to take..."). Don't read them like a robot list.
   - Mention Reminders & Warnings: "It's important to watch out for..."
   - End encouragingly.
3. Language: Write the script in the TARGET LANGUAGE provided.
4. Length: Comprehensive but not exhausting. Keep it under 2 minutes of speech.
5. Output: Plain text only. No markdown.
`;

export const UI_TRANSLATIONS = {
  [Language.English]: {
    headers: {
      callDoctor: "Call the Doctor Immediately If:",
      medications: "Medications",
      reminders: "Daily Reminders",
      appointments: "Appointments",
      dietLifestyle: "Diet & Lifestyle",
      dietPlan: "Dietary Plan",
      restrictions: "Restrictions"
    },
    labels: {
      dose: "Dose",
      note: "Note",
      heroTitle: "Hospital discharge made simple.",
      heroSubtitle: "Upload a photo of your discharge summary to get clear instructions, reminders, and answers in your language.",
      translating: "Translating to",
      scanBtn: "Scan medication for advice",
      readAloud: "Listen to Summary",
      stopReading: "Stop Listening",
      generatingAudio: "Preparing audio..."
    },
    empty: {
      medications: "No medications found.",
      reminders: "No specific reminders found.",
      diet: "No specific diet or restrictions found."
    }
  },
  [Language.Malayalam]: {
    headers: {
      callDoctor: "ഡോക്ടറെ ഉടൻ വിളിക്കുക:",
      medications: "മരുന്നുകൾ",
      reminders: "ദിവസേനയുള്ള ഓർമ്മപ്പെടുത്തലുകൾ",
      appointments: "അപ്പോയിന്റ്മെന്റുകൾ",
      dietLifestyle: "ഭക്ഷണക്രമവും ജീവിതശൈലിയും",
      dietPlan: "ഭക്ഷണ പദ്ധതി",
      restrictions: "നിയന്ത്രണങ്ങൾ"
    },
    labels: {
      dose: "അളവ്",
      note: "കുറിപ്പ്",
      heroTitle: "ആശുപത്രി ഡിസ്ചാർജ് ലളിതമാക്കുന്നു.",
      heroSubtitle: "നിങ്ങളുടെ ഭാഷയിൽ വ്യക്തമായ നിർദ്ദേശങ്ങളും ഓർമ്മപ്പെടുത്തലുകളും മറുപടികളും ലഭിക്കാൻ ഡിസ്ചാർജ് സമ്മറിയുടെ ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യുക.",
      translating: "വിവർത്തനം ചെയ്യുന്നു",
      scanBtn: "ഉപദേശത്തിനായി മരുന്ന് സ്കാൻ ചെയ്യുക",
      readAloud: "സംഗ്രഹം കേൾക്കുക",
      stopReading: "നിർത്തുക",
      generatingAudio: "ഓഡിയോ തയ്യാറാക്കുന്നു..."
    },
    empty: {
      medications: "മരുന്നുകളൊന്നും കണ്ടെത്തിയില്ല.",
      reminders: "പ്രത്യേക ഓർമ്മപ്പെടുത്തലുകൾ ഒന്നുമില്ല.",
      diet: "പ്രത്യേക ഭക്ഷണക്രമമോ നിയന്ത്രണങ്ങളോ കണ്ടെത്തിയില്ല."
    }
  },
  [Language.Spanish]: {
    headers: {
      callDoctor: "Llame al médico inmediatamente si:",
      medications: "Medicamentos",
      reminders: "Recordatorios diarios",
      appointments: "Citas",
      dietLifestyle: "Dieta y estilo de vida",
      dietPlan: "Plan dietético",
      restrictions: "Restricciones"
    },
    labels: {
      dose: "Dosis",
      note: "Nota",
      heroTitle: "El alta hospitalaria, simplificada.",
      heroSubtitle: "Suba una foto de su informe de alta para obtener instrucciones claras, recordatorios y respuestas en su idioma.",
      translating: "Traduciendo a",
      scanBtn: "Escanear medicamento para consejo",
      readAloud: "Escuchar resumen",
      stopReading: "Dejar de escuchar",
      generatingAudio: "Preparando audio..."
    },
    empty: {
      medications: "No se encontraron medicamentos.",
      reminders: "No se encontraron recordatorios específicos.",
      diet: "No se encontraron dietas ni restricciones específicas."
    }
  },
  [Language.Hindi]: {
    headers: {
      callDoctor: "डॉक्टर को तुरंत कॉल करें यदि:",
      medications: "दवाइयां",
      reminders: "दैनिक अनुस्मारक",
      appointments: "नियुक्तियां",
      dietLifestyle: "आहार और जीवन शैली",
      dietPlan: "आहार योजना",
      restrictions: "प्रतिबंध"
    },
    labels: {
      dose: "खुराक",
      note: "नोट",
      heroTitle: "अस्पताल से छुट्टी को सरल बनाया गया।",
      heroSubtitle: "अपनी भाषा में स्पष्ट निर्देश, अनुस्मारक और उत्तर प्राप्त करने के लिए अपने डिस्चार्ज सारांश की एक फोटो अपलोड करें।",
      translating: "अनुवाद किया जा रहा है",
      scanBtn: "सलाह के लिए दवा स्कैन करें",
      readAloud: "सारांश सुनें",
      stopReading: "सुनना बंद करें",
      generatingAudio: "ऑडियो तैयार हो रहा है..."
    },
    empty: {
      medications: "कोई दवा नहीं मिली।",
      reminders: "कोई विशिष्ट अनुस्मारक नहीं मिला।",
      diet: "कोई विशिष्ट आहार या प्रतिबंध नहीं मिला।"
    }
  }
};

export const EMERGENCY_TRANSLATIONS = {
  [Language.English]: {
    button: "I Feel Unwell",
    title: "Emergency Triage",
    questionSymptom: "What are you experiencing?",
    questionSeverity: "How severe is it?",
    conditionWarning: "Because you have {conditions}, {symptom} may require closer attention.",
    symptoms: {
      chestPain: "Chest Pain",
      breathing: "Difficulty Breathing",
      dizziness: "Dizziness / Faint",
      headache: "Severe Headache",
      sugar: "High/Low Sugar",
      other: "Something Else"
    },
    severity: {
      mild: "Mild",
      moderate: "Moderate",
      severe: "Severe"
    },
    severityDescriptions: {
      chestPain: {
        mild: "Mild discomfort, comes and goes",
        moderate: "Constant pressure or tightness",
        severe: "Crushing pain, spreading to arm/jaw"
      },
      breathing: {
        mild: "Slightly short of breath",
        moderate: "Hard to catch my breath, even resting",
        severe: "Gasping, can barely speak"
      },
      dizziness: {
        mild: "Feeling slightly off-balance",
        moderate: "Difficulty standing or walking",
        severe: "Room is spinning, feel like fainting"
      },
      headache: {
        mild: "Nagging pain, manageable",
        moderate: "Strong pain, hard to concentrate",
        severe: "Worst headache of my life, sudden onset"
      },
      sugar: {
        mild: "Slightly shaky or tired",
        moderate: "Sweating, confusion, rapid heartbeat",
        severe: "Unable to eat/drink, losing consciousness"
      },
      other: {
        mild: "Uncomfortable but manageable",
        moderate: "Getting worse, concerned",
        severe: "Very worried, need help now"
      }
    },
    verdict: {
      call911: "CALL 911 IMMEDIATELY",
      callDoctor: "CALL YOUR DOCTOR",
      monitor: "Monitor at home",
      monitorDesc: "Rest and check again in 1 hour.",
      alertCaregiver: "Alert My Caregiver"
    },
    success: {
      title: "Alert Sent!",
      message: "Message sent to",
      close: "Close"
    }
  },
  [Language.Malayalam]: {
    button: "എനിക്ക് സുഖമില്ല",
    title: "അടിയന്തരാവസ്ഥ",
    questionSymptom: "നിങ്ങൾക്ക് എന്താണ് അനുഭവപ്പെടുന്നത്?",
    questionSeverity: "ഇത് എത്ര ഗുരുതരമാണ്?",
    conditionWarning: "നിങ്ങൾക്ക് {conditions} ഉള്ളതിനാൽ, {symptom} പ്രത്യേകം ശ്രദ്ധിക്കുക.",
    symptoms: {
      chestPain: "നെഞ്ചുവേദന",
      breathing: "ശ്വാസതടസ്സം",
      dizziness: "തലകറക്കം",
      headache: "കഠിനമായ തലവേദന",
      sugar: "പ്രമേഹം കൂടുക/കുറയുക",
      other: "മറ്റെന്തെങ്കിലും"
    },
    severity: {
      mild: "നിസ്സാരം",
      moderate: "ഇടത്തരം",
      severe: "ഗുരുതരം"
    },
    severityDescriptions: {
      chestPain: {
        mild: "ചെറിയ അസ്വസ്ഥത, വന്നുപോകുന്നു",
        moderate: "സ്ഥിരമായ സമ്മർദ്ദം അല്ലെങ്കിൽ മുറുക്കം",
        severe: "കഠിനമായ വേദന, കൈയിലേക്കോ താടിയെല്ലിലേക്കോ പടരുന്നു"
      },
      breathing: {
        mild: "ചെറിയ ശ്വാസതടസ്സം",
        moderate: "വിശ്രമിക്കുമ്പോഴും ശ്വാസമെടുക്കാൻ ബുദ്ധിമുട്ട്",
        severe: "ശ്വാസം മുട്ടുന്നു, സംസാരിക്കാൻ കഴിയുന്നില്ല"
      },
      dizziness: {
        mild: "ചെറിയ തലകറക്കം",
        moderate: "നിൽക്കാനോ നടക്കാനോ ബുദ്ധിമുട്ട്",
        severe: "അബോധാവസ്ഥയിലേക്ക് പോകുന്നത് പോലെ തോന്നുന്നു"
      },
      headache: {
        mild: "ചെറിയ വേദന",
        moderate: "ശക്തമായ വേദന",
        severe: "ഏറ്റവും കഠിനമായ തലവേദന"
      },
      sugar: {
        mild: "ക്ഷീണം തോന്നുന്നു",
        moderate: "വിയർക്കൽ, ആശയക്കുഴപ്പം",
        severe: "ഭക്ഷണം കഴിക്കാൻ കഴിയുന്നില്ല, ബോധം മറയുന്നു"
      },
      other: {
        mild: "അസ്വസ്ഥതയുണ്ട്, പക്ഷെ സഹിക്കാം",
        moderate: "രോഗം കൂടുന്നു",
        severe: "വളരെ ആശങ്കയുണ്ട്, ഉടൻ സഹായം വേണം"
      }
    },
    verdict: {
      call911: "ഉടൻ ആംബുലൻസ് വിളിക്കുക (911)",
      callDoctor: "ഡോക്ടറെ വിളിക്കുക",
      monitor: "വിശ്രമിക്കുക",
      monitorDesc: "ഒരു മണിക്കൂറിന് ശേഷം വീണ്ടും പരിശോധിക്കുക.",
      alertCaregiver: "സഹായിയെ അറിയിക്കുക"
    },
    success: {
      title: "അറിയിപ്പ് നൽകി!",
      message: "സന്ദേശം അയച്ചു:",
      close: "അടയ്ക്കുക"
    }
  },
  [Language.Spanish]: {
    button: "Me siento mal",
    title: "Triaje de emergencia",
    questionSymptom: "¿Qué está experimentando?",
    questionSeverity: "¿Qué tan grave es?",
    conditionWarning: "Debido a que tiene {conditions}, {symptom} puede requerir más atención.",
    symptoms: {
      chestPain: "Dolor de pecho",
      breathing: "Dificultad para respirar",
      dizziness: "Mareos",
      headache: "Dolor de cabeza severo",
      sugar: "Azúcar alta/baja",
      other: "Algo más"
    },
    severity: {
      mild: "Leve",
      moderate: "Moderado",
      severe: "Grave"
    },
    severityDescriptions: {
      chestPain: {
        mild: "Malestar leve, va y viene",
        moderate: "Presión o tensión constante",
        severe: "Dolor aplastante, se extiende al brazo/mandíbula"
      },
      breathing: {
        mild: "Ligeramente sin aliento",
        moderate: "Difícil recuperar el aliento, incluso descansando",
        severe: "Jadeando, apenas puedo hablar"
      },
      dizziness: {
        mild: "Sintiéndose un poco desequilibrado",
        moderate: "Dificultad para pararse o caminar",
        severe: "La habitación da vueltas, siento que me desmayo"
      },
      headache: {
        mild: "Dolor molesto, manejable",
        moderate: "Dolor fuerte, difícil de concentrar",
        severe: "El peor dolor de cabeza, inicio repentino"
      },
      sugar: {
        mild: "Ligeramente tembloroso o cansado",
        moderate: "Sudoración, confusión, latidos rápidos",
        severe: "Incapaz de comer/beber, perdiendo el conocimiento"
      },
      other: {
        mild: "Incómodo pero manejable",
        moderate: "Empeorando, preocupado",
        severe: "Muy preocupado, necesito ayuda ahora"
      }
    },
    verdict: {
      call911: "LLAME AL 911 INMEDIATAMENTE",
      callDoctor: "LLAME A SU MÉDICO",
      monitor: "Monitorear en casa",
      monitorDesc: "Descanse y vuelva a comprobarlo en 1 hora.",
      alertCaregiver: "Alertar a mi cuidador"
    },
    success: {
      title: "¡Alerta enviada!",
      message: "Mensaje enviado a",
      close: "Cerrar"
    }
  },
  [Language.Hindi]: {
    button: "मेरी तबीयत खराब है",
    title: "आपातकालीन सहायता",
    questionSymptom: "आप क्या महसूस कर रहे हैं?",
    questionSeverity: "यह कितना गंभीर है?",
    conditionWarning: "चूंकि आपको {conditions} है, इसलिए {symptom} पर अधिक ध्यान देने की आवश्यकता हो सकती है।",
    symptoms: {
      chestPain: "छाती में दर्द",
      breathing: "सांस लेने में दिक्कत",
      dizziness: "चक्कर आना",
      headache: "तेज सिरदर्द",
      sugar: "शुगर बढ़ना/घटना",
      other: "कुछ और"
    },
    severity: {
      mild: "हल्का",
      moderate: "मध्यम",
      severe: "गंभीर"
    },
    severityDescriptions: {
      chestPain: {
        mild: "हल्की बेचैनी, आती-जाती रहती है",
        moderate: "लगातार दबाव या जकड़न",
        severe: "बहुत तेज दर्द, हाथ/जबड़े तक फैलना"
      },
      breathing: {
        mild: "थोड़ी सांस फूलना",
        moderate: "सांस लेने में कठिनाई, आराम करते हुए भी",
        severe: "सांस फूलना, बोलने में मुश्किल"
      },
      dizziness: {
        mild: "थोड़ा असंतुलित महसूस करना",
        moderate: "खड़े होने या चलने में कठिनाई",
        severe: "कमरा घूमता हुआ लगना, बेहोशी जैसा"
      },
      headache: {
        mild: "हल्का दर्द",
        moderate: "तेज दर्द",
        severe: "असहनीय सिरदर्द"
      },
      sugar: {
        mild: "थोड़ी कमजोरी",
        moderate: "पसीना, घबराहट",
        severe: "खाने/पीने में असमर्थ, बेहोशी"
      },
      other: {
        mild: "असुविधाजनक लेकिन प्रबंधनीय",
        moderate: "बिगड़ रहा है, चिंताजनक",
        severe: "बहुत चिंतित, अभी मदद चाहिए"
      }
    },
    verdict: {
      call911: "तुरंत 911 पर कॉल करें",
      callDoctor: "अपने डॉक्टर को बुलाएँ",
      monitor: "घर पर निगरानी रखें",
      monitorDesc: "आराम करें और 1 घंटे में फिर से जांचें।",
      alertCaregiver: "देखभाल करने वाले को बताएं"
    },
    success: {
      title: "चेतावनी भेजी गई!",
      message: "इनको संदेश भेजा गया:",
      close: "बंद करें"
    }
  }
};