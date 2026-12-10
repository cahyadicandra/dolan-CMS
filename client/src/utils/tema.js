// Pembuat: Cahya. Mode tampilan dashboard: 'gelap' (bawaan) atau 'terang'.
// Disimpan di localStorage dan dipasang sebagai <html data-tema="..."> (lihat dashboard.css).
import { useCallback, useEffect, useState } from 'react';

const KEY = 'dolan_tema';
const EVENT = 'dolan:tema';

export function bacaTema() {
  try {
    return localStorage.getItem(KEY) === 'terang' ? 'terang' : 'gelap';
  } catch {
    return 'gelap';
  }
}

export function pasangTema(tema = bacaTema()) {
  document.documentElement.dataset.tema = tema;
}

export function useTema() {
  const [tema, setTema] = useState(bacaTema);

  useEffect(() => {
    const sinkron = () => setTema(bacaTema());
    window.addEventListener(EVENT, sinkron);
    window.addEventListener('storage', sinkron);
    return () => {
      window.removeEventListener(EVENT, sinkron);
      window.removeEventListener('storage', sinkron);
    };
  }, []);

  useEffect(() => pasangTema(tema), [tema]);

  const gantiTema = useCallback(() => {
    const berikut = bacaTema() === 'terang' ? 'gelap' : 'terang';
    try {
      localStorage.setItem(KEY, berikut);
    } catch {
      // abaikan
    }
    // animasi warna singkat, lalu dilepas supaya hover tetap responsif
    const shell = document.querySelector('.dash-shell');
    shell?.classList.add('is-ganti-tema');
    setTimeout(() => shell?.classList.remove('is-ganti-tema'), 300);
    setTema(berikut);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { tema, gantiTema };
}
