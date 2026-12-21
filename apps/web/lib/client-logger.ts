type LogLevel = "INFO" | "WARN" | "ERROR" | "DEBUG";

async function sendLog(level: LogLevel, message: string, data?: unknown) {
  // Tarayici konsoluna da yaz
  const consoleFn = level === "ERROR" ? console.error : level === "WARN" ? console.warn : console.log;
  consoleFn(`[${level}]`, message, data || "");

  // Sunucuya gonder (terminalde gorunsun)
  try {
    await fetch("/api/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level, message, data }),
    });
  } catch {
    // Sessizce devam et
  }
}

export const logger = {
  info: (message: string, data?: unknown) => sendLog("INFO", message, data),
  warn: (message: string, data?: unknown) => sendLog("WARN", message, data),
  error: (message: string, data?: unknown) => sendLog("ERROR", message, data),
  debug: (message: string, data?: unknown) => sendLog("DEBUG", message, data),
};
