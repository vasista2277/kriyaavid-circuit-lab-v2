import { spaceQueryClient } from "@hatch/space-sdk/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./theme.css";

const rootEl = document.querySelector<HTMLElement>("[data-generated-space-root]");
if (!rootEl) {
  throw new Error("missing generated space root element");
}

// If you edit this file: keep `<QueryClientProvider client={spaceQueryClient}>`
// wrapping the app (every space shares the SDK's QueryClient), and keep
// BOTH the `hatch-space-root` class AND the `data-hatch-space-root`
// attribute on the outer div. The SDK styles select on
// `.hatch-space-root[data-hatch-space-root]` to apply mobile safe-area
// insets (notches, gesture bars, etc.), correct viewport sizing, and the
// hosting header/chrome offsets — dropping either breaks layout silently.
createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={spaceQueryClient}>
      <div className="hatch-space-root" data-hatch-space-root>
        {/* Heavy panels (Lessons/Mentor/Settings/…) load on tap; this
            boundary keeps a tap from ever blanking the page. */}
        <Suspense
          fallback={
            <p
              role="status"
              style={{
                minHeight: "100dvh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "#fff8ec",
                color: "#17233b",
                fontFamily: "system-ui, sans-serif",
                fontSize: 17,
                fontWeight: 800,
                margin: 0,
              }}
            >
              KRIYAAVID Circuit Lab — opening your bench
            </p>
          }
        >
          <App />
        </Suspense>
      </div>
    </QueryClientProvider>
  </StrictMode>,
);
