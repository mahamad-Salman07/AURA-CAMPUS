import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import "./styles.css";
import "./aura-theme.css";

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


// Copy/selection deterrence for the app UI. Inputs and textareas remain usable.
if (typeof document !== "undefined") {
  document.addEventListener("contextmenu", (event) => {
    if (!event.target.closest("input, textarea, [contenteditable='true']")) event.preventDefault();
  });
  document.addEventListener("copy", (event) => {
    if (!event.target.closest("input, textarea, [contenteditable='true']")) event.preventDefault();
  });
  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && ["c", "x", "u", "s"].includes(key) &&
        !event.target.closest("input, textarea, [contenteditable='true']")) event.preventDefault();
  });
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