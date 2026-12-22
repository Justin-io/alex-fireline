# Line-by-Line Atlas: `src/main.tsx`

- **File**: [`src/main.tsx`](../../src/main.tsx)
- **Total Lines**: `29`
- **Imports**: `3` · **Types/Interfaces/Enums**: `0` · **Functions/Classes/Components**: `1` · **Constants**: `0`



## Imports
- `L1–L1`: `import { createRoot } from "react-dom/client";`
- `L2–L2`: `import App from "./App.tsx";`
- `L3–L3`: `import "./index.css";`

## Function, Class & Component Breakdown
### const fn `origConsoleError` (`L12–L12`, 1 lines)
- **Calls**: *(none)*

## Complete Numbered Source Reference (Line-by-Line)
```tsx
   1 | import { createRoot } from "react-dom/client";
   2 | import App from "./App.tsx";
   3 | import "./index.css";
   4 | 
   5 | // Two-tier client-side Google Maps quota & auth listener so the app shows
   6 | // a compact notice and automatically switches to the open-source fallback map.
   7 | (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
   8 |   window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
   9 |   window.dispatchEvent(new CustomEvent("gmp-map-fallback", { detail: "auth_or_billing" }));
  10 | };
  11 | 
  12 | const origConsoleError = console.error;
  13 | console.error = (...args: unknown[]) => {
  14 |   origConsoleError.apply(console, args);
  15 |   const msg = args.map((a) => String(a)).join(" ");
  16 |   if (
  17 |     msg.includes("OverQuotaMapError") ||
  18 |     msg.includes("QuotaExceededError") ||
  19 |     msg.includes("ApiNotActivatedMapError") ||
  20 |     msg.includes("InvalidKeyMapError") ||
  21 |     msg.includes("BillingNotEnabledMapError")
  22 |   ) {
  23 |     window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
  24 |     window.dispatchEvent(new CustomEvent("gmp-map-fallback", { detail: "quota_or_api_error" }));
  25 |   }
  26 | };
  27 | 
  28 | createRoot(document.getElementById("root")!).render(<App />);
  29 | 
```
