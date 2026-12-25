import type { LanguageCode } from "@/lib/schemas/lesson";

export interface VoiceProfile {
  label: string;
  nativeName: string;
  ttsLanguageCode:
    | "en-IN"
    | "hi-IN"
    | "ml-IN"
    | "ta-IN"
    | "te-IN"
    | "kn-IN"
    | "bn-IN"
    | "mr-IN"
    | "gu-IN"
    | "pa-IN";
  /** Verified bulbul:v4-flash persona IDs (voice_language_style) */
  speaker: string;
  promptInstruction: string;
}

export const VOICE_PROFILES: Record<LanguageCode, VoiceProfile> = {
  enhi: {
    label: "Hinglish",
    nativeName: "हिं-Eng",
    ttsLanguageCode: "hi-IN",
    speaker: "shubh_enhi_ads",
    promptInstruction:
      "Conversational Hinglish: write Hindi words in Devanagari script and keep English technical/everyday terms in Latin script (e.g. 'ध्यान दो कि Year 10 के बाद curve तेजी से ऊपर जाता है'). Never write romanized Hindi.",
  },
  "en-IN": {
    label: "English",
    nativeName: "English (IN)",
    ttsLanguageCode: "en-IN",
    speaker: "simran_en_customer",
    promptInstruction:
      "Clear, warm, natural Indian English. Conversational teacher tone, concise spoken sentences.",
  },
  "hi-IN": {
    label: "Hindi",
    nativeName: "हिन्दी",
    ttsLanguageCode: "hi-IN",
    speaker: "aparna_hi_customer",
    promptInstruction:
      "Natural spoken Hindi in Devanagari script, keeping standard STEM/tech terms in English Latin where natural.",
  },
  "ml-IN": {
    label: "Malayalam",
    nativeName: "മലയാളം",
    ttsLanguageCode: "ml-IN",
    speaker: "simran_en_customer",
    promptInstruction:
      "Natural spoken Malayalam in Malayalam script, keeping standard STEM/tech terms in English Latin where natural.",
  },
  "ta-IN": {
    label: "Tamil",
    nativeName: "தமிழ்",
    ttsLanguageCode: "ta-IN",
    speaker: "gokul_ta_narration",
    promptInstruction:
      "Natural spoken Tamil in Tamil script, keeping standard STEM/tech terms in English Latin where natural.",
  },
  "te-IN": {
    label: "Telugu",
    nativeName: "తెలుగు",
    ttsLanguageCode: "te-IN",
    speaker: "kavitha_te_conversation",
    promptInstruction:
      "Natural spoken Telugu in Telugu script, keeping standard STEM/tech terms in English Latin where natural.",
  },
  "kn-IN": {
    label: "Kannada",
    nativeName: "ಕನ್ನಡ",
    ttsLanguageCode: "kn-IN",
    speaker: "chaitra_kn_conversation",
    promptInstruction:
      "Natural spoken Kannada in Kannada script, keeping standard STEM/tech terms in English Latin where natural.",
  },
  "bn-IN": {
    label: "Bengali",
    nativeName: "বাংলা",
    ttsLanguageCode: "bn-IN",
    speaker: "roopa_bn_conversational",
    promptInstruction:
      "Natural spoken Bengali in Bengali script, keeping standard STEM/tech terms in English Latin where natural.",
  },
  "mr-IN": {
    label: "Marathi",
    nativeName: "मराठी",
    ttsLanguageCode: "mr-IN",
    speaker: "ishita_mr_conversational",
    promptInstruction:
      "Natural spoken Marathi in Devanagari script, keeping standard STEM/tech terms in English Latin where natural.",
  },
  "gu-IN": {
    label: "Gujarati",
    nativeName: "ગુજરાતી",
    ttsLanguageCode: "gu-IN",
    speaker: "bhavik_gu_conversation",
    promptInstruction:
      "Natural spoken Gujarati in Gujarati script, keeping standard STEM/tech terms in English Latin where natural.",
  },
  "pa-IN": {
    label: "Punjabi",
    nativeName: "ਪੰਜਾਬੀ",
    ttsLanguageCode: "pa-IN",
    speaker: "anand_pa_conversation",
    promptInstruction:
      "Natural spoken Punjabi in Gurmukhi script, keeping standard STEM/tech terms in English Latin where natural.",
  },
};
