import { useEffect, useState } from "react";
import { getHealth, type HealthResponse } from "@/lib/api";

export function useBackendHealth() {
  const [health, setHealth] = useState<HealthResponse | null>();

  useEffect(() => {
    let active = true;
    getHealth()
      .then((value) => { if (active) setHealth(value); })
      .catch(() => { if (active) setHealth(null); });
    return () => { active = false; };
  }, []);

  const chatReady = Boolean(health?.gemini_configured && health.chatbot_ready);
  let chatStatus = "Asistente disponible";
  if (health === undefined) chatStatus = "Consultando estado…";
  else if (health === null) chatStatus = "Sin conexión con el servidor";
  else if (!chatReady) chatStatus = "Asistente CNO no disponible";

  return { health, chatReady, chatStatus };
}
