import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Two-tier client-side Google Maps quota & auth listener so the app shows
// a compact notice and automatically switches to the open-source fallback map.
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
  window.dispatchEvent(new CustomEvent("gmp-map-fallback", { detail: "auth_or_billing" }));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(" ");
  if (
    msg.includes("OverQuotaMapError") ||
    msg.includes("QuotaExceededError") ||
    msg.includes("ApiNotActivatedMapError") ||
    msg.includes("InvalidKeyMapError") ||
    msg.includes("BillingNotEnabledMapError")
  ) {
    window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
    window.dispatchEvent(new CustomEvent("gmp-map-fallback", { detail: "quota_or_api_error" }));
  }
};

createRoot(document.getElementById("root")!).render(<App />);
