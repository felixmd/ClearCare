
export enum Language {
  English = 'English',
  Malayalam = 'Malayalam',
  Spanish = 'Spanish',
  Hindi = 'Hindi'
}

export interface PatientProfile {
  name: string;
  age: string;
  sex: string;
  conditions: string[];
  language: string;
  caregiver?: {
    name: string;
    relation: string;
    phone: string;
  };
}

export interface Medication {
  name: string;
  dose: string;
  frequency: string;
  times: string[];
  special_notes: string;
  interactions?: string[]; // Added optional interactions field
}

export interface Reminder {
  time: string;
  action: string;
  medication?: string;
}

export interface FollowUp {
  date: string;
  doctor: string;
  specialty: string;
  purpose: string;
}

export interface DischargeSummary {
  patient: PatientProfile;
  medications: Medication[];
  reminders: Reminder[];
  warning_signs: string[];
  follow_up: FollowUp[];
  restrictions: string[];
  diet: string[];
  special_instructions: string[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface MedicationScanResult {
  detected_name: string;
  detected_dose: string;
  match_status: 'MATCH' | 'MISMATCH' | 'UNKNOWN';
  safety_status: 'SAFE' | 'CAUTION' | 'WARNING';
  title: string;
  description: string;
  instructions: string;
}