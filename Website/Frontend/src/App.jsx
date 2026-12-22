import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AppRoutes from './routes/AppRoutes';
import ScrollReveal from './components/ScrollReveal';
import LiveSync from './components/LiveSync';
import FormValidation from './components/FormValidation';
import { ToastProvider } from './context/ToastContext';
import { DialogProvider } from './context/DialogContext';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <DialogProvider>
          <BrowserRouter>
            <ScrollReveal />
            <LiveSync />
            <FormValidation />
            <AppRoutes />
          </BrowserRouter>
        </DialogProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
