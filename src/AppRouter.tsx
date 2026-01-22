import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { App } from "./App";
import VerifyProduct from "./components/VerifyProduct";
import { VerifyPage } from "./components/VerifyPage";
export function AppRouter() {
  return <BrowserRouter>
          <Routes>
            <Route path="/" element={<App />} />
            <Route path="/verify" element={<VerifyProduct />} />
            <Route path="/verify-page" element={<VerifyPage />} />
          </Routes>
      </BrowserRouter>;
}