
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { DischargeSummary, Language, PatientProfile, MedicationScanResult } from "../types";
import { SYSTEM_INSTRUCTION_ANALYSIS, SYSTEM_INSTRUCTION_CHAT, SYSTEM_INSTRUCTION_ALERT, SYSTEM_INSTRUCTION_MED_SCAN, SYSTEM_INSTRUCTION_READ_ALOUD } from "../constants";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// JSON Schema for Discharge Summary
const summarySchema = {
  type: Type.OBJECT,
  properties: {
    patient: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        age: { type: Type.STRING },
        sex: { type: Type.STRING },
        conditions: { type: Type.ARRAY, items: { type: Type.STRING } },
        language: { type: Type.STRING },
      }
    },
    medications: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          dose: { type: Type.STRING },
          frequency: { type: Type.STRING },
          times: { type: Type.ARRAY, items: { type: Type.STRING } },
          special_notes: { type: Type.STRING },
          interactions: { type: Type.ARRAY, items: { type: Type.STRING } }, // Added interactions
        }
      }
    },
    reminders: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          time: { type: Type.STRING },
          action: { type: Type.STRING },
          medication: { type: Type.STRING },
        }
      }
    },
    warning_signs: { type: Type.ARRAY, items: { type: Type.STRING } },
    follow_up: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          date: { type: Type.STRING },
          doctor: { type: Type.STRING },
          specialty: { type: Type.STRING },
          purpose: { type: Type.STRING },
        }
      }
    },
    restrictions: { type: Type.ARRAY, items: { type: Type.STRING } },
    diet: { type: Type.ARRAY, items: { type: Type.STRING } },
    special_instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
  }
};

const medScanSchema = {
  type: Type.OBJECT,
  properties: {
    detected_name: { type: Type.STRING },
    detected_dose: { type: Type.STRING },
    match_status: { type: Type.STRING, enum: ['MATCH', 'MISMATCH', 'UNKNOWN'] },
    safety_status: { type: Type.STRING, enum: ['SAFE', 'CAUTION', 'WARNING'] },
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    instructions: { type: Type.STRING },
  }
};


/**
 * Ensures the parsed JSON strictly matches the DischargeSummary interface
 * by providing default empty arrays for missing fields.
 */
const sanitizeDischargeSummary = (data: any): DischargeSummary => {
  return {
    patient: {
      name: data?.patient?.name || "",
      age: data?.patient?.age || "",
      sex: data?.patient?.sex || "",
      conditions: Array.isArray(data?.patient?.conditions) ? data.patient.conditions : [],
      language: data?.patient?.language || ""
    },
    medications: Array.isArray(data?.medications) ? data.medications.map((m: any) => ({
        ...m,
        interactions: Array.isArray(m.interactions) ? m.interactions : []
    })) : [],
    reminders: Array.isArray(data?.reminders) ? data.reminders : [],
    warning_signs: Array.isArray(data?.warning_signs) ? data.warning_signs : [],
    follow_up: Array.isArray(data?.follow_up) ? data.follow_up : [],
    restrictions: Array.isArray(data?.restrictions) ? data.restrictions : [],
    diet: Array.isArray(data?.diet) ? data.diet : [],
    special_instructions: Array.isArray(data?.special_instructions) ? data.special_instructions : [],
  };
};

/**
 * Compresses and resizes an image file to reduce payload size and prevent timeouts.
 * Max dimension: 800px. Quality: 0.6 JPEG.
 */
export const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDim = 800; // Reduced from 1024 for speed

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Get base64 string (remove data:image/jpeg;base64, prefix)
        // Reduced quality to 0.6 for lighter payload
        const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
        const base64 = dataUrl.split(',')[1];
        resolve(base64);
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
};

/**
 * Analyzes an uploaded image and extracts structured discharge info.
 * Uses Gemini 3 Pro for advanced image parsing and reasoning.
 */
export const analyzeDischargeSummary = async (
  imageBase64: string,
  userProfile: PatientProfile
): Promise<DischargeSummary> => {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  
  const prompt = `
    Analyze this hospital discharge summary image.
    The patient is ${userProfile.name}, Age ${userProfile.age}, Conditions: ${userProfile.conditions.join(", ")}.
    
    CONTEXT:
    Today's Date: ${today}.

    Extract all relevant information into the structured JSON format.
    Simplify medical terms to plain English suitable for a 72-year-old.
    If the document language is not English, translate the extracted content to English first.
    
    IMPORTANT: 
    1. For each medication, identify any potential interactions with the patient's existing conditions (${userProfile.conditions.join(", ")}) or common drug interactions. Add these warnings to the 'interactions' field for that medication.
    2. For Follow-Up Appointments ('date' field): Convert specific dates to relative time from Today (e.g., "In 2 weeks", "In 5 days", "Next Tuesday"). Do not output exact calendar dates like "Nov 12, 2024".
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } },
        { text: prompt }
      ]
    },
    config: {
      systemInstruction: SYSTEM_INSTRUCTION_ANALYSIS,
      responseMimeType: 'application/json',
      responseSchema: summarySchema
    }
  });

  if (!response.text) throw new Error("Failed to analyze image");
  
  // Clean potential markdown code blocks if the model outputs them despite schema
  const jsonText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
  const parsed = JSON.parse(jsonText);
  
  return sanitizeDischargeSummary(parsed);
};

/**
 * Translates the existing summary JSON into a target language.
 */
export const translateSummary = async (
  currentSummary: DischargeSummary,
  targetLanguage: Language
): Promise<DischargeSummary> => {
  const prompt = `
    Translate the values within this JSON object to ${targetLanguage}.
    Keep the JSON keys exactly the same (in English).
    Maintain the simplified, compassionate tone.
    Ensure medical instructions remain accurate but easy to understand in ${targetLanguage}.
    Original Data: ${JSON.stringify(currentSummary)}
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION_ANALYSIS,
      responseMimeType: 'application/json',
      responseSchema: summarySchema
    }
  });

  if (!response.text) throw new Error("Failed to translate summary");
  
  const jsonText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
  const parsed = JSON.parse(jsonText);
  
  return sanitizeDischargeSummary(parsed);
};

/**
 * Handles conversational Q&A about the discharge summary.
 * Uses Gemini 3 Pro for advanced reasoning.
 */
export const chatWithAssistant = async (
  question: string,
  contextData: DischargeSummary | null,
  language: Language
): Promise<string> => {
  const contextStr = contextData 
    ? `Context: A discharge summary for the patient is provided below in JSON.\n${JSON.stringify(contextData)}` 
    : "Context: No discharge summary has been uploaded yet. Answer generally but politely ask the user to upload their document for specific advice.";

  const prompt = `
    ${contextStr}

    User Question: "${question}"

    Instructions:
    1. Answer the question specifically based on the context provided.
    2. Respond in ${language}.
    3. Keep the answer short (under 3 sentences if possible), warm, and reassuring.
    4. If the info is not in the summary, say so politely.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION_CHAT,
    }
  });

  return response.text || "I'm sorry, I couldn't understand that.";
};

/**
 * Generates a context-aware alert message for a caregiver.
 */
export const generateCaregiverAlert = async (
  triageDetails: { symptom: string; severity: string; verdict: string },
  profile: PatientProfile,
  summary: DischargeSummary | null,
  language: Language
): Promise<string> => {
  
  const now = new Date();
  const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const contextStr = summary 
    ? `Discharge Summary: ${JSON.stringify(summary)}` 
    : "No discharge summary available.";

  const prompt = `
    Generate a text message from ${profile.name} to her caregiver ${profile.caregiver?.name || "Caregiver"}.
    
    Current Situation:
    - Symptom: ${triageDetails.symptom}
    - Severity: ${triageDetails.severity}
    - Recommended Action (Verdict): ${triageDetails.verdict}
    - Current Time: ${timeString}
    - Patient Conditions: ${profile.conditions.join(", ")}

    ${contextStr}

    Instructions:
    - Write the message in ${language}.
    - Include what is happening, why it might be relevant to her conditions, and what the caregiver should do.
    - Reference specific medications if relevant to the symptom (e.g. if dizzy, mention BP meds).
    - Keep it concise and actionable.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION_ALERT,
    }
  });

  return response.text || "I need help. Please call me.";
};

/**
 * Analyzes a medication image to identify it and check for safety/matches.
 */
export const analyzeMedication = async (
  imageBase64: string,
  summary: DischargeSummary | null,
  profile: PatientProfile,
  language: Language,
  mimeType: string = 'image/jpeg'
): Promise<MedicationScanResult> => {
  
  const medicationsList = summary?.medications?.map(m => `${m.name} (${m.dose})`).join(", ") || "None recorded";
  
  const prompt = `
    Analyze the attached image of a medication.
    
    Patient Context:
    - Conditions: ${profile.conditions.join(", ")}
    - Prescribed Medications (from discharge): ${medicationsList}

    Target Language for Output: ${language}
    
    IMPORTANT: 
    1. Return JSON only.
    2. Keep 'description' and 'instructions' SHORT and CONCISE (under 30 words) to ensure the response is not cut off.
    3. Ensure 'title' is very short (e.g. "Confirmed: Metformin"). DO NOT output raw OCR dumps in title.
    4. Do NOT repeat text in the output.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash', // Use Flash for speed and reliability on structured data
    contents: {
      parts: [
         { inlineData: { mimeType: mimeType, data: imageBase64 } },
         { text: prompt }
      ]
    },
    config: {
      systemInstruction: SYSTEM_INSTRUCTION_MED_SCAN,
      responseMimeType: 'application/json',
      maxOutputTokens: 1024,
      temperature: 0.0,
      topK: 40,
      safetySettings: [
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' }
      ]
    }
  });

  if (!response.text) {
    console.error("Gemini API Error: No text returned. Response:", response);
    throw new Error("Failed to analyze medication");
  }
  
  try {
    const jsonText = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonText) as MedicationScanResult;
  } catch (e) {
    console.error("Failed to parse medication scan JSON:", response.text);
    throw new Error("Analysis incomplete (JSON error). Please try again.");
  }
};

/**
 * Transcribes audio blob to text using Gemini.
 */
export const transcribeAudio = async (
  audioBase64: string,
  mimeType: string
): Promise<string> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview', 
    contents: {
      parts: [
        { inlineData: { mimeType: mimeType, data: audioBase64 } },
        { text: "Transcribe the spoken language in this audio exactly. Return only the text transcription." }
      ]
    }
  });
  return response.text || "";
};

/**
 * Generates a warm, narrative script of the discharge summary for reading aloud.
 */
export const generateNarrativeSummary = async (
  summary: DischargeSummary,
  profile: PatientProfile,
  language: Language
): Promise<string> => {
  const prompt = `
    Create a spoken narrative script for the following discharge summary.
    Patient: ${profile.name}
    Language: ${language}
    Data: ${JSON.stringify(summary)}
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION_READ_ALOUD,
    }
  });

  return response.text || "I'm sorry, I am unable to read the summary at this time.";
};

/**
 * Helper function to convert raw PCM data to an AudioBuffer.
 * This is necessary because Gemini TTS returns raw PCM (Linear-16) without headers.
 */
export const pcmToAudioBuffer = (
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): AudioBuffer => {
  // CRITICAL FIX: Ensure byte length is even before creating Int16Array
  const byteLength = data.length;
  const alignedLength = byteLength % 2 === 0 ? byteLength : byteLength - 1;
  
  // Create a view on the aligned data
  const alignedData = new Uint8Array(data.buffer, data.byteOffset, alignedLength);
  const dataInt16 = new Int16Array(alignedData.buffer, alignedData.byteOffset, alignedData.length / 2);
  
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      // Convert 16-bit integer to float [-1.0, 1.0]
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
};

/**
 * Generates speech from text using Gemini TTS.
 * Returns raw PCM Uint8Array.
 */
export const generateSpeech = async (text: string, language: Language): Promise<Uint8Array> => {
  if (!text || !text.trim()) {
    return new Uint8Array(0);
  }

  // Select voice based on language heuristic
  const voiceName = 'Kore';

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (!base64Audio) {
        console.warn("TTS API returned no audio data.");
        return new Uint8Array(0);
    }

    // Decode base64 to Uint8Array
    const binaryString = window.atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;

  } catch (error) {
    console.error("TTS generation failed:", error);
    // Return empty buffer so UI doesn't crash
    return new Uint8Array(0);
  }
};
