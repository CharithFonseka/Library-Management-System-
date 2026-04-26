import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4500,
            className: "font-sans !text-sm !shadow-card-lg !rounded-xl !border !border-slate-200/80 !p-3",
            style: { background: "#fff", color: "#1e293b" },
            success: {
              duration: 4000,
              iconTheme: { primary: "#1e3a5f", secondary: "#fff" },
            },
            error: {
              duration: 6000,
              iconTheme: { primary: "#be123c", secondary: "#fff" },
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
