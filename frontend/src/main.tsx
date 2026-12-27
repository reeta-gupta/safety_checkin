import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppLayout from "./layouts/AppLayout";
import Foundation from "./pages/Foundation";
import NotReady from "./pages/NotReady";
import SosPage from "./pages/SosPage";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Foundation />} />
          <Route path="journey" element={<NotReady title="Journey" />} />
          <Route path="sos" element={<SosPage />} />
          <Route path="contacts" element={<NotReady title="Contacts" />} />
          <Route path="history" element={<NotReady title="History" />} />
          <Route path="*" element={<Foundation />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
