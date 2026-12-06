import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import "./styles.css";
import "./aura-theme.css";
import "./aura-dashboard-schedule-overrides.css";

/*
 * ============================================================
 * AURA CAMPUS — APPLICATION ENTRY
 * ============================================================
 *
 * React application entry point.
 *
 * Responsibilities:
 *
 *   1. Import React.
 *   2. Import the root App component.
 *   3. Import global glassmorphism styles.
 *   4. Mount the application into #root.
 *
 * The actual application logic remains inside App.jsx.
 * ============================================================
 */


// App-wide copy and selection restrictions. Inputs remain editable, but copying
// application content is disabled. This is a deterrent, not DRM.
if (typeof document !== "undefined") {
  const isEditable = (target) => Boolean(target?.closest?.("input, textarea, [contenteditable='true']"));

  document.addEventListener("contextmenu", (event) => {
    if (!isEditable(event.target)) event.preventDefault();
  }, true);
  ["copy", "cut", "dragstart"].forEach((eventName) => {
    document.addEventListener(eventName, (event) => event.preventDefault(), true);
  });
  document.addEventListener("selectstart", (event) => {
    if (!isEditable(event.target)) event.preventDefault();
  }, true);
  document.addEventListener("keydown", (event) => {
    const key = String(event.key || "").toLowerCase();
    const modifier = event.ctrlKey || event.metaKey;
    if (modifier && ["c", "x", "a", "u", "s", "p"].includes(key)) {
      // Keep select-all available inside fields so normal editing is not broken.
      if (!(key === "a" && isEditable(event.target))) event.preventDefault();
    }
    if (event.key === "PrintScreen") event.preventDefault();
  }, true);
}

const rootElement =
  document.getElementById("root");

/*
 * Fail clearly if index.html does not contain
 * the required React root element.
 */
if (!rootElement) {
  throw new Error(
    'AURA Campus could not start because the "#root" element was not found.'
  );
}

/*
 * Create the React 18+ root.
 */
const root =
  ReactDOM.createRoot(rootElement);

/*
 * Render the complete AURA Campus application.
 *
 * StrictMode is intentionally preserved because it helps
 * identify unsafe React patterns during development.
 */
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);