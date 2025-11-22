import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';

// Only initialize if key exists to prevent errors in environments without keys
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const geminiService = {
  enhanceObjective: async (title: string): Promise<string> => {
    if (!ai) return "Configuração de API Key necessária para sugestões de IA.";
    
    try {
      const model = ai.models;
      const response = await model.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Create a concise, actionable description (max 3 sentences) for a family/personal goal titled: "${title}". The tone should be encouraging and in Portuguese.`,
      });
      return response.text || "Não foi possível gerar uma descrição.";
    } catch (error) {
      console.error("Gemini Error:", error);
      return "Erro ao conectar com a IA.";
    }
  }
};
