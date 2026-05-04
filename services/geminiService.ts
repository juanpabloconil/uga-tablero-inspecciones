import { GoogleGenAI } from "@google/genai";

const getClient = () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        throw new Error("API Key not found in environment variables");
    }
    return new GoogleGenAI({ apiKey });
}

export const analyzeInspections = async (
    context: string,
    query: string,
    dataContext: string
): Promise<string> => {
    try {
        const client = getClient();
        
        // Using the required gemini-3-pro-preview model with thinking budget
        const model = "gemini-3-pro-preview";
        
        const prompt = `
        Rol: Asistente Técnico Senior de la Unidad de Gestión Ambiental (UGA).
        Contexto: Gestión de inspecciones mineras para el proyecto ${context}.
        Datos actuales (JSON): ${dataContext}
        
        Consulta del usuario: ${query}
        
        Instrucciones:
        1. Responde con lenguaje técnico, institucional y formal.
        2. Céntrate en la planificación, conflictos de fechas, o análisis de estado.
        3. Sé conciso y directo.
        `;

        const response = await client.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                thinkingConfig: {
                    thinkingBudget: 32768, 
                }
            }
        });

        return response.text || "No se pudo generar una respuesta.";
    } catch (error) {
        console.error("Gemini Error:", error);
        return "Error al consultar el asistente técnico. Verifique su conexión o clave API.";
    }
};

export const getLocationLink = async (query: string): Promise<string | null> => {
  try {
    const client = getClient();
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Proporciona la ubicación exacta en Google Maps para: ${query}.`,
      config: {
        tools: [{ googleMaps: {} }],
      },
    });

    // Extract Google Maps URI from grounding chunks
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks) {
       for (const chunk of chunks) {
           // @ts-ignore 
           if (chunk.maps?.uri) {
               // @ts-ignore
               return chunk.maps.uri;
           }
       }
    }
    return null;
  } catch (error) {
    console.error("Error finding location:", error);
    return null;
  }
};