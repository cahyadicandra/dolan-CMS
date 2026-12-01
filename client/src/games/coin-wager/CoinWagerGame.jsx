// Pembuat: Audy. Coin Wager: tiap siswa mempertaruhkan koin sesuai keyakinannya.
// Benar = koin bertambah sebesar taruhan, salah = berkurang. Mekanisme di games/shared/KuisIndividu.jsx.
import KuisIndividu from "../shared/KuisIndividu";

export default function CoinWagerGame() {
  return <KuisIndividu varian="koin" />;
}
