import { useEffect, useState } from "react";
import { getHealth, type HealthResponse } from "@/lib/api";
import { DEMO_MODE } from "@/lib/demo-config";

export function useBackendHealth() {
  const [health, setHealth] = useState<HealthResponse | null>();

  useEffect(() => {
    let active = true;
    getHealth()
      .then((value) => { if (active) setHealth(value); })
      .catch(() => { if (active) setHealth(null); });
    return () => { active = false; };
  }, []);

  const chatReady = DEMO_MODE ? Boolean(health?.chatbot_ready) : Boolean(health?.gemini_configured && health.chatbot_ready);
  let chatStatus = DEMO_MODE ? "Consulta CNO en modo demo" : "Asistente disponible";
  if (health === undefined) chatStatus = "Consultando estado…";
  else if (health === null) chatStatus = "Sin conexión con el servidor";
  else if (!chatReady) chatStatus = "Asistente CNO no disponible";

  return { health, chatReady, chatStatus };
}
