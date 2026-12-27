import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PaymentPage } from "./features/billing-share/PaymentPage";
import { App } from "./app/App";
import { setUpInstall } from "./app/install";
import { setUpTheme } from "./app/theme";
import { getLanguage } from "./i18n/language";
import "./styles/global.css";

document.documentElement.lang = getLanguage();
setUpTheme();
setUpInstall();

const isPayment = location.pathname === import.meta.env.BASE_URL + "pay/" ||
  new URLSearchParams(location.search).has("pay");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isPayment ? <PaymentPage /> : <App />}
  </StrictMode>,
);
