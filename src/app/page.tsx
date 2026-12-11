"use client";

import React, { useState, useRef } from "react";
import {
  TrendingUp,
  Upload,
  FileText,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Printer,
  Sparkles,
  Rocket,
  HelpCircle,
  CalendarCheck2,
  X,
  Zap,
} from "lucide-react";

// Cambia aquí el nombre definitivo de tu empresa cuando quieras
const BRAND_NAME = "VentureCheck";
const MAX_FILE_SIZE_MB = 4;

const EJEMPLO_STARTUP = `Nombre: StockZero
Problema: Las cafeterías y panaderías de barrio pierden entre un 15 % y un 25 % de su margen tirando producto fresco al final del día o quedándose sin género los fines de semana.
Solución: App web que se conecta a su TPV (caja registradora) y cruza ventas históricas con previsión meteorológica y festivos locales para decir cada mañana exactamente cuántas unidades hornear y pedir a proveedores.
Modelo de negocio: Suscripción SaaS de 59 €/mes por local tras 14 días de prueba gratuita.
Adquisición: Visitas puerta fría en barrios comerciales de Madrid y acuerdos con distribuidores de harina y café.`;

interface RiesgoCritico {
  titulo: string;
  gravedad: "ALTA" | "MEDIA";
  explicacion: string;
  solucion: string;
}

interface ResultadoNegocio {
  nombreProyecto: string;
  sector: string;
  puntuacionGlobal: number;
  veredicto: "INVERTIR" | "VALIDAR ANTES" | "PIVOTAR";
  resumenEjecutivo: string;
  metricas: {
    mercado: number;
    monetizacion: number;
    diferenciacion: number;
    ejecucion: number;
  };
  fortalezas: string[];
  riesgosCriticos: RiesgoCritico[];
  preguntasInversor: string[];
  planValidacion7Dias: string[];
}

export default function HomePage() {
  const [ideaText, setIdeaText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoNegocio | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validarYGuardarArchivo = (selectedFile: File | undefined) => {
    setError(null);
    if (!selectedFile) return;

    if (selectedFile.type !== "application/pdf") {
      setError("Solo se admiten Pitch Decks o planes de negocio en formato PDF.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`El PDF supera el límite de ${MAX_FILE_SIZE_MB} MB. Comprímelo antes de subirlo.`);
      return;
    }

    setFile(selectedFile);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    validarYGuardarArchivo(e.dataTransfer.files?.[0]);
  };

  const cargarEjemplo = () => {
    setError(null);
    setIdeaText(EJEMPLO_STARTUP);
  };

  const handleAnalyze = async () => {
    if (!ideaText.trim() && !file) {
      setError("Escribe tu idea de negocio o adjunta un Pitch Deck en PDF.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      if (ideaText.trim()) {
        formData.append("ideaText", ideaText.trim());
      }
      if (file) {
        formData.append("file", file);
      }

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo analizar el proyecto.");
      }

      setResultado(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error inesperado al conectar con el servidor.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setIdeaText("");
    setFile(null);
    setResultado(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const riesgosOrdenados = resultado
    ? [...resultado.riesgosCriticos].sort((a, b) =>
        a.gravedad === b.gravedad ? 0 : a.gravedad === "ALTA" ? -1 : 1
      )
    : [];

  const getVeredictoEstilo = (veredicto: "INVERTIR" | "VALIDAR ANTES" | "PIVOTAR") => {
    if (veredicto === "INVERTIR") return "bg-emerald-100 text-emerald-800 border-emerald-200";
    if (veredicto === "VALIDAR ANTES") return "bg-amber-100 text-amber-800 border-amber-200";
    return "bg-red-100 text-red-800 border-red-200";
  };

  const getScoreColor = (score: number) => {
    if (score >= 75) return "text-emerald-600";
    if (score >= 50) return "text-amber-600";
    return "text-red-600";
  };

  const getBarColor = (score: number) => {
    if (score >= 75) return "bg-emerald-500";
    if (score >= 50) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Cabecera */}
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200 print:hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-slate-900 text-white p-2 rounded-xl shadow-sm">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900">
              {BRAND_NAME}
            </span>
            <span className="hidden sm:inline-block text-xs font-medium bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-200">
              Simulador VC · Beta
            </span>
          </div>

          {resultado && (
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Auditar otro negocio
            </button>
          )}
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10">
        {!resultado ? (
          <div className="max-w-3xl mx-auto">
            {/* Hero */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-emerald-300 text-xs font-semibold mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                Due Diligence instantánea con Inteligencia Artificial
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 mb-4">
                Pon a prueba tu negocio antes de que lo haga el{" "}
                <span className="text-emerald-600">mercado</span>
              </h1>
              <p className="text-slate-600 text-base sm:text-lg max-w-2xl mx-auto">
                Describe tu idea de startup o sube tu Pitch Deck en PDF. Obtén una auditoría
                sin filtros de mercado, monetización, banderas rojas y un plan de validación en 7 días.
              </p>
            </div>

            {/* Formulario de entrada */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6">
              {/* Campo de texto */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="ideaText"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    1. Describe tu idea o modelo de negocio
                  </label>
                  <button
                    type="button"
                    onClick={cargarEjemplo}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 transition-colors cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Probar con idea de ejemplo
                  </button>
                </div>
                <textarea
                  id="ideaText"
                  rows={5}
                  value={ideaText}
                  onChange={(e) => setIdeaText(e.target.value)}
                  placeholder="Ej. Qué problema resuelves, quién es tu cliente, cuánto vas a cobrar y cómo piensas conseguir los primeros 100 usuarios..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 resize-y"
                />
              </div>

              {/* Zona PDF opcional */}
              <div>
                <p className="text-sm font-semibold text-slate-800 mb-2">
                  2. O adjunta tu Pitch Deck / Plan de negocio en PDF{" "}
                  <span className="font-normal text-slate-500">(opcional)</span>
                </p>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                    isDragging
                      ? "border-emerald-500 bg-emerald-50/60"
                      : file
                      ? "border-emerald-400 bg-emerald-50/40"
                      : "border-slate-300 hover:border-slate-400 hover:bg-slate-50"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => validarYGuardarArchivo(e.target.files?.[0])}
                  />

                  {file ? (
                    <div className="flex items-center justify-between gap-3 px-2">
                      <div className="flex items-center gap-3 text-left min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 truncate">
                            {file.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {(file.size / 1024 / 1024).toFixed(2)} MB · Listo para auditar
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Quitar PDF"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 py-1">
                      <Upload className="w-5 h-5 text-slate-400" />
                      <p className="text-sm text-slate-600">
                        <span className="font-semibold text-slate-800">
                          Arrastra aquí tu Pitch Deck en PDF
                        </span>{" "}
                        o haz clic para subirlo (máx. {MAX_FILE_SIZE_MB} MB)
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
                  <AlertOctagon className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                onClick={handleAnalyze}
                disabled={(!ideaText.trim() && !file) || isLoading}
                className="w-full py-3.5 px-6 rounded-xl font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
                    Evaluando modelo de negocio y riesgos de mercado...
                  </>
                ) : (
                  <>
                    <Rocket className="w-5 h-5 text-emerald-400" />
                    Auditar negocio gratis
                  </>
                )}
              </button>
            </div>

            {/* 3 pilares */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 text-sm">
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <p className="font-semibold text-slate-900 mb-1">Criterio de inversor</p>
                <p className="text-slate-600">
                  Puntúa mercado, monetización, barreras de entrada y capacidad de ejecución.
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <p className="font-semibold text-slate-900 mb-1">Banderas rojas reales</p>
                <p className="text-slate-600">
                  Detecta puntos ciegos y preguntas trampa antes de hablar con clientes o socios.
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200">
                <p className="font-semibold text-slate-900 mb-1">Hoja de ruta en 7 días</p>
                <p className="text-slate-600">
                  Recibe experimentos concretos para validar demanda real sin quemar presupuesto.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Panel de Resultados VC */
          <div className="space-y-6">
            {/* Cabecera del informe */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Informe de viabilidad · {BRAND_NAME}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                    {resultado.nombreProyecto}
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">{resultado.sector}</p>
                </div>

                <div className="flex items-center gap-3 print:hidden">
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    Exportar PDF
                  </button>
                </div>
              </div>

              {/* Puntuación global + Veredicto */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-6 items-center">
                <div className="md:col-span-1 flex flex-col items-center justify-center p-5 rounded-2xl bg-slate-50 border border-slate-200">
                  <span className="text-xs font-medium text-slate-500 uppercase">
                    Índice de viabilidad
                  </span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span
                      className={`text-5xl font-extrabold ${getScoreColor(
                        resultado.puntuacionGlobal
                      )}`}
                    >
                      {resultado.puntuacionGlobal}
                    </span>
                    <span className="text-slate-400 font-semibold">/100</span>
                  </div>
                  <span
                    className={`mt-3 text-xs font-bold px-3 py-1 rounded-full border ${getVeredictoEstilo(
                      resultado.veredicto
                    )}`}
                  >
                    {resultado.veredicto}
                  </span>
                </div>

                <div className="md:col-span-3 space-y-5">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Veredicto del comité de inversión
                    </h3>
                    <p className="text-slate-800 text-base leading-relaxed">
                      {resultado.resumenEjecutivo}
                    </p>
                  </div>

                  {/* 4 métricas desglosadas */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: "Mercado", value: resultado.metricas.mercado },
                      { label: "Monetización", value: resultado.metricas.monetizacion },
                      { label: "Diferenciación", value: resultado.metricas.diferenciacion },
                      { label: "Ejecución", value: resultado.metricas.ejecucion },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="bg-slate-50 rounded-xl p-3 border border-slate-200/80"
                      >
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-slate-600">{item.label}</span>
                          <span className="font-bold text-slate-900">{item.value}</span>
                        </div>
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${getBarColor(item.value)}`}
                            style={{ width: `${Math.min(100, Math.max(0, item.value))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Fortalezas */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Puntos fuertes del modelo
              </h3>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-slate-700">
                {resultado.fortalezas.map((f, idx) => (
                  <li
                    key={idx}
                    className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-3.5"
                  >
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            {/* Riesgos Críticos */}
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-4">
                Banderas rojas y riesgos críticos ({riesgosOrdenados.length})
              </h3>
              <div className="space-y-4">
                {riesgosOrdenados.map((riesgo, idx) => {
                  const esAlta = riesgo.gravedad === "ALTA";
                  return (
                    <div
                      key={idx}
                      className={`bg-white rounded-xl border border-slate-200 border-l-4 ${
                        esAlta ? "border-l-red-500" : "border-l-amber-500"
                      } p-5 shadow-sm`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          {esAlta ? (
                            <AlertOctagon className="w-5 h-5 text-red-600 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                          )}
                          <h4 className="font-bold text-slate-900">{riesgo.titulo}</h4>
                        </div>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            esAlta
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          RIESGO {riesgo.gravedad}
                        </span>
                      </div>

                      <p className="text-sm text-slate-700 leading-relaxed mb-3">
                        {riesgo.explicacion}
                      </p>

                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm text-slate-800">
                        <strong className="text-slate-900">Cómo mitigarlo: </strong>
                        {riesgo.solucion}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Preguntas incómodas + Plan 7 días */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-slate-700" />
                  Preguntas duras de un inversor
                </h3>
                <ul className="space-y-3 text-sm text-slate-700">
                  {resultado.preguntasInversor.map((preg, idx) => (
                    <li
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/80"
                    >
                      «{preg}»
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <CalendarCheck2 className="w-5 h-5 text-emerald-600" />
                  Plan de validación en 7 días
                </h3>
                <ol className="space-y-3 text-sm text-slate-700 list-decimal pl-5">
                  {resultado.planValidacion7Dias.map((paso, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {paso}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Pie de página */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center text-xs text-slate-500 space-y-1">
          <p className="font-semibold text-slate-700">{BRAND_NAME}</p>
          <p>
            Análisis estratégico generado mediante inteligencia artificial con fines informativos
            y educativos. No constituye asesoramiento financiero ni recomendación de inversión.
          </p>
        </div>
      </footer>
    </div>
  );
}