import { ConfirmProvider } from './context/ConfirmContext';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <ConfirmProvider>
      <AppRoutes />
    </ConfirmProvider>
  );
}
