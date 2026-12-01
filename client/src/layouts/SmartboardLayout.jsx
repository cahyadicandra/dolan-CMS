// Pemilik: Audy. Layout layar penuh untuk smartboard.
import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  clearSmartboardConnection,
  getSmartboardConnection,
  subscribeConnectionChange,
} from "../services/smartboard/smartboardService";

export default function SmartboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [connection, setConnection] = useState(() => getSmartboardConnection());

  useEffect(() => {
    setConnection(getSmartboardConnection());
    return subscribeConnectionChange(() => {
      setConnection(getSmartboardConnection());
    });
  }, [location.pathname]);

  const isLoginPage = location.pathname.endsWith("/login");
  const isConnected = Boolean(connection?.connected) && !isLoginPage;

  function handleDisconnect() {
    clearSmartboardConnection();
    navigate("/smartboard/login");
  }

  return (
    <div className="sb-shell">
      <header className="sb-topbar">
        <div className="sb-brand">
          <span className="sb-brand-mark">A</span>
          <span>ASALink Arena</span>
        </div>
        <div className="sb-status">
          <span className={`sb-status-dot${isConnected ? "" : " pending"}`} />
          <span>
            {isConnected
              ? `Terhubung · ${connection.className}`
              : "Menunggu koneksi"}
          </span>
          {isConnected && (
            <button type="button" className="sb-link-btn" onClick={handleDisconnect}>
              Putuskan
            </button>
          )}
        </div>
      </header>
      <Outlet />
    </div>
  );
}
