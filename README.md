# ClearCare - AI Discharge Companion

**ClearCare** is a compassionate, AI-powered healthcare companion designed to bridge the gap between complex hospital discharge documents and patient understanding. Built specifically for elderly patients and their caregivers, it transforms dense medical jargon into simple, actionable guidance in multiple languages.

## 🎯 Purpose & Persona
**Target Persona:** Jane Thundiyil (72, Female, Diabetic, Hypertensive)  
**Goal:** Empower patients with low health literacy or language barriers to manage their post-hospital care safely.

ClearCare uses **Google Gemini Multimodal AI** to "read" medical documents, "see" medications, and "speak" with the patient in a warm, reassuring tone.

## ✨ Key Features

### 1. 📄 Discharge Summary Analysis (Multimodal OCR)
- **Visual Parsing:** Users upload a photo of their discharge papers.
- **Smart Extraction:** Extracts medications, reminders, appointments, and warning signs.
- **Simplification:** Converts medical jargon (e.g., "BID", "Ambulate") into plain language (e.g., "Twice a day", "Walk").
- **Relative Dates:** intelligently converts "Nov 12" to "In 5 days" for better cognitive grasp.

### 2. 🌍 Real-time Translation
- Instantly translates the entire dashboard into **Malayalam**, **Spanish**, or **Hindi**.
- Maintains English keys for medical accuracy while localizing instructions and tone.

### 3. 💬 Voice-First Chat Assistant
- **Multimodal Interaction:** Users can speak or type questions.
- **Context-Aware:** The chatbot "knows" the patient's specific conditions and medications extracted from the document.
- **Audio Response:** Answers are read aloud automatically using natural-sounding Text-to-Speech (TTS).

### 4. 🚨 Emergency Triage System
- A high-contrast, full-screen "I Feel Unwell" mode.
- **Guided Assessment:** Simple symptom selection -> Severity check -> Smart Verdict.
- **Logic Engine:** Cross-references symptoms with patient conditions (e.g., flagging dizziness for a hypertensive patient).
- **Outcomes:** Advice to Monitor, Call Doctor (with contact info), or Call 911 immediately.
- **Caregiver Alert:** Generates a structured text message to a designated caregiver detailing the situation.

### 5. 💊 Medication Photo Scanner
- **Safety Check:** Users photograph a pill bottle.
- **Verification:** AI compares the photo against the prescribed list in the discharge summary.
- **Interaction Warning:** Flags if the scanned medication interacts with existing conditions or other drugs.

### 6. 🔊 Accessibility (Read Aloud)
- Generates a coherent, conversational narrative script of the entire summary.
- Reads it aloud like a caring nurse, rather than a robotic list.

---

## 🏗 Architecture

ClearCare is built on a modern React stack, leveraging the **Google GenAI SDK** directly in the browser for low-latency interactions.

```mermaid
graph TD
    Client["React Frontend (Vite)"]
    
    subgraph "Google Cloud / Gemini API"
        G_Vision["Gemini 3 Pro Vision"]
        G_Reasoning["Gemini 3 Pro"]
        G_Fast["Gemini 2.5 Flash"]
        G_Audio["Gemini TTS / ASR"]
    end

    %% Flows
    Client -->|"Upload Image"| G_Vision
    Client -->|"Chat Context + User Query"| G_Reasoning
    Client -->|"Medication Photo"| G_Fast
    Client -->|"Text-to-Speech"| G_Audio
    Client -->|"Voice Input (Blob)"| G_Audio

    %% Data Flow
    G_Vision -->|"JSON Structure"| Client
    G_Reasoning -->|"Plain Text Answer"| Client
    G_Fast -->|"Safety Verdict JSON"| Client
    G_Audio -->|"PCM Byte Stream"| Client
```

### Model Selection Strategy
- **Gemini 3 Pro Preview:** Used for complex reasoning, OCR of dense medical documents, creative writing (narrative summary), and nuanced chat responses.
- **Gemini 2.5 Flash:** Used for the **Medication Scanner** to ensure low latency and high speed when processing visual identification tasks where structured output is critical.
- **Gemini 2.5 Flash TTS:** Used for generating high-quality, lifelike speech.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- A Google Cloud Project with the **Gemini API** enabled.
- An API Key from [Google AI Studio](https://aistudio.google.com/).

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/clearcare.git
   cd clearcare
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure API Key**
   Create a `.env` file in the root directory:
   ```env
   API_KEY=your_google_gemini_api_key_here
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open in browser**
   Navigate to `http://localhost:5173` (or the port shown in your terminal).

---

## 🛡️ Privacy & Safety Note
This application is a **prototype demonstration**.
- **Data Privacy:** All processing happens via the API; no patient data is stored persistently in a backend database in this version.
- **Medical Advice:** The AI provides informational support based on uploaded documents but **does not replace professional medical advice**. The "Call 911" logic is rule-based and should be used with caution.

---

## 🛠 Tech Stack
- **Frontend:** React 18, TypeScript, Vite
- **Styling:** Tailwind CSS, Lucide React (Icons)
- **AI/ML:** @google/genai SDK
- **Audio:** Web Audio API (PCM decoding)