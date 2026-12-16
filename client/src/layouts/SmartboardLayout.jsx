// Pemilik: Audy. Layout layar penuh untuk smartboard.
import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  clearSmartboardConnection,
  forgetSmartboardConnection,
  getSmartboardConnection,
  isSmartboardStillLinked,
  subscribeConnectionChange,
  subscribeSmartboardData,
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

  // Guru memutus dari dashboard -> smartboard ikut keluar
  useEffect(
    () =>
      subscribeSmartboardData(() => {
        if (getSmartboardConnection() && !isSmartboardStillLinked()) {
          forgetSmartboardConnection();
          navigate("/smartboard/login", { replace: true });
        }
      }),
    [navigate]
  );

  const isLoginPage = location.pathname.endsWith("/login");
  const isConnected = Boolean(connection?.connected) && !isLoginPage;

  // Halaman selain login hanya bisa dibuka setelah pairing
  if (!isLoginPage && !(connection?.connected && isSmartboardStillLinked())) {
    return <Navigate to="/smartboard/login" replace />;
  }

  function handleDisconnect() {
    clearSmartboardConnection();
    navigate("/smartboard/login");
  }

  return (
    <div className="sb-shell">
      <header className="sb-topbar">
        <div className="sb-brand">
          <span>
            dolan<span className="sb-brand-dot">.</span>
          </span>
          <span className="sb-brand-tag">Smartboard</span>
        </div>
        <div className="sb-status">
          <span className={`sb-status-dot${isConnected ? "" : " pending"}`} />
          <span className="sb-status-text">
            {isConnected
              ? `Terhubung · ${connection.smartboard?.nama || connection.className}`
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
