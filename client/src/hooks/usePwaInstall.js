import { useCallback, useEffect, useState } from 'react';

function sedangStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

/** Mengelola event beforeinstallprompt agar aplikasi bisa dipasang lewat tombol di dalam UI. */
export default function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [terpasang, setTerpasang] = useState(sedangStandalone);

  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleInstalled = () => {
      setDeferredPrompt(null);
      setTerpasang(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const pasang = useCallback(async () => {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') setTerpasang(true);
    return outcome === 'accepted';
  }, [deferredPrompt]);

  return {
    bisaPasang: Boolean(deferredPrompt) && !terpasang,
    terpasang,
    pasang,
  };
}
