// Pemilik: Audy. Route di bawah /smartboard
import { Navigate, Route } from "react-router-dom";
import LoginPage from "../pages/smartboard/login/LoginPage";
import BerandaPage from "../pages/smartboard/beranda/BerandaPage";
import HostPage from "../pages/smartboard/host/HostPage";
import LobiPage from "../pages/smartboard/lobi/LobiPage";
import SpeedClashGame from "../games/speed-clash/SpeedClashGame";
import TerritoryGridGame from "../games/territory-grid/TerritoryGridGame";
import CoinWagerGame from "../games/coin-wager/CoinWagerGame";

const smartboardRoutes = [
  <Route key="index" index element={<Navigate to="login" replace />} />,
  <Route key="login" path="login" element={<LoginPage />} />,
  <Route key="beranda" path="beranda" element={<BerandaPage />} />,
  <Route key="lobi" path="lobi/:sessionId" element={<LobiPage />} />,
  <Route key="host" path="host/:sessionId" element={<HostPage />} />,
  <Route key="speed" path="games/speed-clash/:sessionId" element={<SpeedClashGame />} />,
  <Route key="territory" path="games/territory-grid/:sessionId" element={<TerritoryGridGame />} />,
  <Route key="coin" path="games/coin-wager/:sessionId" element={<CoinWagerGame />} />,
];

export default smartboardRoutes;
