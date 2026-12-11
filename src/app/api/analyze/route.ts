import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";

// Protección anti-abuso: máximo 10 análisis por hora por usuario/IP
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const MAX_REQUESTS_PER_HOUR = 10;
const ONE_HOUR_MS = 60 * 60 * 1000;
const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_TEXT_LENGTH = 15000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + ONE_HOUR_MS });
    return true;
  }

  if (record.count >= MAX_REQUESTS_PER_HOUR) {
    return false;
  }

  record.count += 1;
  return true;
}

export async function GET() {
  return NextResponse.json({
    status: "ok",
    mensaje: "Motor VentureCheck (Auditor de Negocios y Pitch Decks) operativo",
    claveConfigurada: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "Falta configurar GEMINI_API_KEY en el archivo .env.local." },
        { status: 500 }
      );
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    const clientIp = forwardedFor ? forwardedFor.split(",")[0].trim() : "local";

    if (!checkRateLimit(clientIp)) {
      return NextResponse.json(
        { error: "Has alcanzado el límite temporal de análisis. Inténtalo de nuevo en una hora." },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const rawIdea = formData.get("ideaText");
    const ideaText = typeof rawIdea === "string" ? rawIdea.trim() : "";
    const fileEntry = formData.get("file");
    const file = fileEntry instanceof File && fileEntry.size > 0 ? fileEntry : null;

    if (!ideaText && !file) {
      return NextResponse.json(
        { error: "Describe tu idea de negocio o sube un Pitch Deck en PDF para analizarlo." },
        { status: 400 }
      );
    }

    if (ideaText.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        { error: `El texto supera el máximo permitido de ${MAX_TEXT_LENGTH} caracteres.` },
        { status: 400 }
      );
    }

    const parts: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (file) {
      if (file.type !== "application/pdf") {
        return NextResponse.json(
          { error: "Formato no válido. Solo se admiten Pitch Decks en formato PDF." },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: "El PDF supera los 4 MB permitidos. Comprímelo antes de subirlo." },
          { status: 413 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const base64Pdf = Buffer.from(arrayBuffer).toString("base64");
      parts.push({
        inlineData: {
          mimeType: "application/pdf",
          data: base64Pdf,
        },
      });
    }

    const prompt = `Eres un socio inversor de capital riesgo (Venture Capital) y analista de modelos de negocio con 15 años de experiencia evaluando startups tecnológicas y pymes.
Tu trabajo es auditar con rigor, honestidad brutal pero constructiva la idea de negocio y/o el Pitch Deck adjunto.

Evalúa sin halagos vacíos:
1. Mercado y dolor real: ¿Resuelve un problema urgente por el que alguien pague hoy, o es solo una función bonita?
2. Monetización y economía unitaria: ¿Está claro quién paga, cuánto cuesta captar clientes (CAC) frente a lo que dejan (LTV) y los márgenes?
3. Diferenciación y barreras de entrada (moat): ¿Qué impide que un gigante o un competidor lo copie en 2 semanas?
4. Riesgos de ejecución y distribución: ¿Cómo conseguirá los primeros 100 clientes reales?

Si la entrada no describe una idea de negocio ni un proyecto empresarial serio, indícalo claramente en el resumen ejecutivo con veredicto "PIVOTAR" y puntuacionGlobal 0.

Responde siempre en español claro, directo y accionable.${
      ideaText ? `\n\nDescripción aportada por el fundador:\n"""\n${ideaText}\n"""` : ""
    }`;

    parts.push({ text: prompt });

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: [
        {
          role: "user",
          parts,
        },
      ],
      config: {
        temperature: 0.3,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            nombreProyecto: {
              type: Type.STRING,
              description: "Nombre del proyecto o título corto que resuma la idea",
            },
            sector: {
              type: Type.STRING,
              description: "Sector y modelo, ej. SaaS B2B · Hostelería",
            },
            puntuacionGlobal: {
              type: Type.INTEGER,
              description: "Puntuación global de viabilidad de 0 a 100",
            },
            veredicto: {
              type: Type.STRING,
              enum: ["INVERTIR", "VALIDAR ANTES", "PIVOTAR"],
            },
            resumenEjecutivo: {
              type: Type.STRING,
              description: "Veredicto directo de inversor en 2 o 3 frases claras",
            },
            metricas: {
              type: Type.OBJECT,
              properties: {
                mercado: { type: Type.INTEGER, description: "Nota de 0 a 100" },
                monetizacion: { type: Type.INTEGER, description: "Nota de 0 a 100" },
                diferenciacion: { type: Type.INTEGER, description: "Nota de 0 a 100" },
                ejecucion: { type: Type.INTEGER, description: "Nota de 0 a 100" },
              },
              required: ["mercado", "monetizacion", "diferenciacion", "ejecucion"],
            },
            fortalezas: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 o 4 puntos sólidos reales del negocio",
            },
            riesgosCriticos: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  titulo: { type: Type.STRING },
                  gravedad: {
                    type: Type.STRING,
                    enum: ["ALTA", "MEDIA"],
                  },
                  explicacion: {
                    type: Type.STRING,
                    description: "Por qué este fallo puede frenar o hundir el negocio",
                  },
                  solucion: {
                    type: Type.STRING,
                    description: "Cómo corregirlo o mitigarlo de forma concreta",
                  },
                },
                required: ["titulo", "gravedad", "explicacion", "solucion"],
              },
            },
            preguntasInversor: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "4 preguntas duras que un inversor haría en una reunión real",
            },
            planValidacion7Dias: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "4 o 5 pasos concretos para validar la idea en 7 días con coste mínimo",
            },
          },
          required: [
            "nombreProyecto",
            "sector",
            "puntuacionGlobal",
            "veredicto",
            "resumenEjecutivo",
            "metricas",
            "fortalezas",
            "riesgosCriticos",
            "preguntasInversor",
            "planValidacion7Dias",
          ],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error("El modelo devolvió una respuesta vacía.");
    }

    const analisis = JSON.parse(rawText);
    return NextResponse.json(analisis);
  } catch (error: unknown) {
    console.error("Error auditando negocio:", error);
    const detalle =
      error instanceof Error ? error.message : "Error desconocido en la llamada a Gemini";

    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV !== "production"
            ? `Error del servidor: ${detalle}`
            : "No se pudo completar la auditoría de negocio. Inténtalo de nuevo en unos momentos.",
      },
      { status: 500 }
    );
  }
}