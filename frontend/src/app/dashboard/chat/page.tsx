"use client";

import React, { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// UI Components
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Icons
import {
  MessageCircle,
  Trash2,
  Loader2,
  SendHorizontal,
  Bot,
  User,
  Sparkles,
  HelpCircle,
  Lightbulb,
  Mic,
  StopCircle,
} from "lucide-react";

// API
import { sendChatMessage } from "@/lib/api";
import { DEMO_MODE, demoAsset } from "@/lib/demo-config";
import { useBackendHealth } from "@/hooks/use-backend-health";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

// --- COMPONENTE: BURBUJA DE MENSAJE ---
const MessageBubble = ({ message }: { message: ChatMessage }) => {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex w-full gap-3 ${
        isUser ? "justify-end" : "justify-start"
      } animate-in fade-in slide-in-from-bottom-2 duration-300`}
    >
      {/* Avatar Bot */}
      {!isUser && (
        <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 shadow-sm mt-1">
          <Bot className="h-4 w-4 text-white" />
        </div>
      )}

      {/* Contenido del Mensaje */}
      <div
        className={`relative px-5 py-3.5 max-w-[90%] md:max-w-[80%] rounded-2xl shadow-sm text-sm leading-relaxed ${
          isUser
            ? "bg-primary text-primary-foreground rounded-tr-sm"
            : "bg-background border border-border/60 text-foreground rounded-tl-sm"
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          /* Renderizado Markdown Seguro */
          <div className="prose prose-xs dark:prose-invert max-w-none prose-p:my-1 prose-ul:my-1 prose-table:my-2 break-words">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                ul: ({ node, ...props }) => (
                  <ul className="list-disc pl-4 mb-2 space-y-1" {...props} />
                ),
                ol: ({ node, ...props }) => (
                  <ol className="list-decimal pl-4 mb-2 space-y-1" {...props} />
                ),
                h1: ({ node, ...props }) => (
                  <h1 className="text-lg font-bold mb-2 mt-1" {...props} />
                ),
                h2: ({ node, ...props }) => (
                  <h2 className="text-base font-bold mb-2 mt-1" {...props} />
                ),
                h3: ({ node, ...props }) => (
                  <h3 className="text-sm font-bold mb-1" {...props} />
                ),
                p: ({ node, ...props }) => (
                  <p className="mb-2 last:mb-0" {...props} />
                ),
                a: ({ node, ...props }) => (
                  <a
                    className="text-primary hover:underline font-medium"
                    target="_blank"
                    {...props}
                  />
                ),
                code: ({ node, inline, ...props }: any) =>
                  inline ? (
                    <code
                      className="bg-muted px-1 py-0.5 rounded font-mono text-[10px] text-primary"
                      {...props}
                    />
                  ) : (
                    <code
                      className="block bg-muted p-2 rounded-md font-mono text-[10px] overflow-x-auto my-2"
                      {...props}
                    />
                  ),
                table: ({ node, ...props }) => (
                  <div className="overflow-x-auto my-2 rounded border">
                    <table className="min-w-full text-xs" {...props} />
                  </div>
                ),
                th: ({ node, ...props }) => (
                  <th
                    className="px-3 py-2 bg-muted text-left font-medium border-b"
                    {...props}
                  />
                ),
                td: ({ node, ...props }) => (
                  <td className="px-3 py-2 border-b last:border-0" {...props} />
                ),
                blockquote: ({ node, ...props }) => (
                  <blockquote
                    className="border-l-4 border-primary/30 pl-4 italic text-muted-foreground my-2"
                    {...props}
                  />
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}
      </div>

      {/* Avatar Usuario */}
      {isUser && (
        <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 shadow-sm mt-1">
          <User className="h-4 w-4 text-primary-foreground" />
        </div>
      )}
    </div>
  );
};

// --- COMPONENTE: INDICADOR DE ESCRITURA ---
const TypingIndicator = () => (
  <div className="flex w-full gap-3 justify-start animate-in fade-in duration-300">
    <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-1 opacity-70">
      <Bot className="h-4 w-4 text-white" />
    </div>
    <div className="bg-background border border-border/60 px-4 py-3 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-1">
      <span className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
      <span className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
      <span className="h-2 w-2 bg-muted-foreground/40 rounded-full animate-bounce"></span>
    </div>
  </div>
);

// --- PÁGINA PRINCIPAL ---
export default function ChatPage() {
  const { chatReady, chatStatus } = useBackendHealth();
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatSending, setIsChatSending] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll al fondo
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages, isChatSending]);

  // Enfocar input al cargar
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // --- LÓGICA DE GRABACIÓN DE VOZ ---
  const toggleListening = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }

    if (
      !("webkitSpeechRecognition" in window) &&
      !("SpeechRecognition" in window)
    ) {
      toast.error("Tu navegador no soporta reconocimiento de voz.");
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition =
      (window as any).webkitSpeechRecognition ||
      (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.lang = "es-ES";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setChatInput((prev) => (prev ? prev + " " + transcript : transcript));
      setIsListening(false);
      inputRef.current?.focus();
    };

    recognition.onerror = () => {
      setIsListening(false);
      toast.error("No se pudo escuchar el audio. Intenta de nuevo.");
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const handleSend = async (text?: string) => {
    const question = text || chatInput.trim();
    if (!question || !chatReady || isChatSending) return;

    setChatInput("");
    setChatMessages((prev) => [...prev, { role: "user", content: question }]);
    setIsChatSending(true);

    try {
      const res = await sendChatMessage(question);
      const answer = res.success
        ? res.answer || "No tengo una respuesta para eso."
        : `Error: ${res.error || "Fallo en el servidor."}`;

      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: answer },
      ]);
    } catch (e) {
      toast.error("Error de conexión");
      setChatMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "**Error crítico:** No pude conectar con el servidor.",
        },
      ]);
    } finally {
      setIsChatSending(false);
      if (window.innerWidth > 768) inputRef.current?.focus();
    }
  };

  const handleClear = () => {
    setChatMessages([]);
    toast.info("Historial borrado");
  };

  const handleEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const examplePrompts = [
    "¿Qué hace la ocupación 3113?",
    "Lista las ocupaciones del grupo 5",
    "Diferencia entre 2310 y 2320",
    "Definición de Ingeniero de Sistemas",
  ];

  return (
    <div className="flex min-w-0 flex-col h-dvh bg-muted/5">
      {/* HEADER */}
      <header className="flex h-16 shrink-0 items-center gap-2 px-4 border-b bg-background/80 backdrop-blur-md sticky top-0 z-10 w-full">
        <SidebarTrigger aria-label="Abrir menú" className="-ml-1 md:hidden" />
        <Separator orientation="vertical" className="mr-2 h-4 md:hidden" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href={demoAsset("/dashboard/")}>
                Clasificador CNO
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" /> {DEMO_MODE ? "Consulta CNO · demo" : "Asistente IA"}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <span className="ml-auto max-w-[45%] text-right text-xs text-muted-foreground" role="status">{chatStatus}</span>
      </header>

      {/* CONTENIDO PRINCIPAL - W-FULL PARA ANCHO COMPLETO */}
      <div className="flex-1 flex overflow-hidden w-full">
        {/* ZONA DE CHAT (Centro) */}
        <div className="min-w-0 flex-1 flex flex-col h-full relative">
          {/* Scroll Area de Mensajes */}
          <div
            className="flex-1 overflow-y-auto p-4 sm:p-6 scroll-smooth"
            ref={scrollRef}
          >
            <div className="max-w-4xl mx-auto space-y-6 pb-4">
              {/* Estado Vacío */}
              {chatMessages.length === 0 && (
                <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6 animate-in zoom-in-95 duration-500">
                  <div className="bg-accent p-6 rounded-full shadow-inner">
                    <MessageCircle className="h-12 w-12 text-primary" />
                  </div>
                  <div className="space-y-2 max-w-md">
                    <h2 className="text-2xl font-bold tracking-tight">
                      ¿En qué puedo ayudarte?
                    </h2>
                    <p className="text-muted-foreground">
                      Soy tu asistente experto en el Catálogo Nacional de
                      Ocupaciones (CNO-2015).
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Escribe tu pregunta abajo o elige un ejemplo. Pulsa Enter
                      o Enviar para consultar.
                    </p>
                  </div>

                  {/* Sugerencias Rápidas */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                    {examplePrompts.map((prompt, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(prompt)}
                        disabled={!chatReady || isChatSending}
                        className="flex items-center gap-3 p-3 text-sm text-left border rounded-xl hover:bg-muted/50 hover:border-primary/30 transition-all group bg-background"
                      >
                        <div className="bg-primary/10 p-2 rounded-lg group-hover:bg-primary/20 transition-colors">
                          <Lightbulb className="h-4 w-4 text-primary" />
                        </div>
                        <span className="truncate">{prompt}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Lista de Mensajes */}
              {chatMessages.map((m, idx) => (
                <MessageBubble key={idx} message={m} />
              ))}

              {/* Cargando */}
              {isChatSending && <TypingIndicator />}

              {/* Espaciador final */}
              <div className="h-4" />
            </div>
          </div>

          {/* Área de Input (Sticky Bottom) */}
          <div className="p-4 bg-background border-t">
            <div className="max-w-4xl mx-auto relative flex flex-col gap-2">
              {/* Indicador visual de grabación */}
              {isListening && (
                <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 bg-red-500 text-white text-xs px-4 py-1.5 rounded-full flex items-center gap-2 animate-pulse shadow-lg z-10">
                  <span className="w-2 h-2 bg-white rounded-full animate-ping"></span>
                  Escuchando...
                </div>
              )}

              <div className="relative flex items-center gap-2 w-full">
                {/* Botón de Limpiar Historial */}
                {chatMessages.length > 0 && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleClear}
                          className="text-muted-foreground hover:text-destructive shrink-0 hidden sm:flex"
                        >
                          <Trash2 className="h-5 w-5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Borrar historial</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}

                {/* Input Wrapper */}
                <div className="relative flex-1">
                  <Input
                    ref={inputRef}
                    placeholder={
                      isListening
                        ? "Habla ahora..."
                        : "Escribe tu pregunta sobre ocupaciones..."
                    }
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={handleEnter}
                    className="pr-24 py-6 rounded-full shadow-sm border-muted-foreground/20 focus-visible:ring-primary/20 bg-muted/20 pl-5"
                    disabled={!chatReady || isChatSending || isListening}
                  />

                  {/* Botones dentro del input */}
                  <div className="absolute right-1.5 top-1.5 flex items-center gap-1">
                    {/* Botón de Micrófono */}
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            className={`rounded-full h-9 w-9 transition-all ${
                              isListening
                                ? "bg-red-100 text-red-600 hover:bg-red-200"
                                : "text-muted-foreground hover:bg-background hover:text-foreground"
                            }`}
                            onClick={toggleListening}
                            disabled={!chatReady || isChatSending}
                          >
                            {isListening ? (
                              <StopCircle className="w-5 h-5 animate-pulse" />
                            ) : (
                              <Mic className="w-5 h-5" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          {isListening
                            ? "Detener grabación"
                            : "Grabar pregunta"}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    {/* Botón de Enviar */}
                    <Button
                      size="icon"
                      className={`rounded-full h-9 w-9 transition-all ${
                        chatInput.trim()
                          ? "bg-primary text-primary-foreground hover:bg-primary/90"
                          : "bg-muted text-muted-foreground cursor-not-allowed"
                      }`}
                      disabled={
                        !chatReady || isChatSending || (!chatInput.trim() && !isListening)
                      }
                      onClick={() => handleSend()}
                    >
                      {isChatSending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <SendHorizontal className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>

              <p className="text-center text-[10px] text-muted-foreground">
                {DEMO_MODE ? "Búsqueda ilustrativa en la base CNO. No se utiliza Gemini." : "La IA puede cometer errores. Verifica la información importante en el catálogo oficial."}
              </p>
            </div>
          </div>
        </div>

        {/* Guía de uso - Oculta en móviles; el estado inicial muestra las instrucciones básicas */}
        <div className="hidden xl:flex w-80 border-l bg-background p-6 flex-col gap-6 shrink-0">
          <div className="space-y-4">
            <div className="flex items-center gap-2 font-semibold">
              <HelpCircle className="h-4 w-4" /> Cómo usar el asistente
            </div>
            <Card className="shadow-none bg-muted/30 border-none">
              <CardContent className="p-4">
                <ol className="space-y-3 text-sm text-muted-foreground">
                  <li><strong className="text-foreground">1. Pregunta.</strong> Escribe una ocupación, un código CNO o selecciona una pregunta de ejemplo.</li>
                  <li><strong className="text-foreground">2. Envía.</strong> Pulsa Enter o el botón Enviar para recibir la respuesta.</li>
                  <li><strong className="text-foreground">3. Verifica.</strong> Contrasta la información importante con el catálogo oficial antes de utilizarla.</li>
                </ol>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <div className="font-semibold text-sm">Consejos de búsqueda</div>
            <ul className="text-xs space-y-3 text-muted-foreground">
              <li className="flex gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                Sé específico con los códigos (ej: "4321" en vez de "el código
                ese").
              </li>
              <li className="flex gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                Pregunta por "definiciones", "tareas" o "requisitos".
              </li>
              <li className="flex gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                Puedes pedir comparaciones entre dos ocupaciones.
              </li>
            </ul>
          </div>
        </div>
      </div>

    </div>
  );
}
