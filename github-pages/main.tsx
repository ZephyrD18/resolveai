import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ResolveAIApp from "../app/resolve-ai-app";
import "../app/globals.css";

const root = document.getElementById("root");

if (!root) {
  throw new Error("ResolveAI could not find its application root.");
}

createRoot(root).render(
  <StrictMode>
    <ResolveAIApp firstName="Issam" demoMode />
  </StrictMode>,
);
