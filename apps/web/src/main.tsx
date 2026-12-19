import { PersonalProviderContext } from "./PersonalProviders";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./style.css";
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <PersonalProviderContext>
      <App />
    </PersonalProviderContext>
  </BrowserRouter>,
);
if ("serviceWorker" in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
