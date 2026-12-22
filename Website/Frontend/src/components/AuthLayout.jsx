import Brand from './Brand';
import ContactLinks from './ContactLinks';

export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <header className="auth-top"><Brand /></header>
      <main className="auth-body">
        <div className="auth-card">{children}</div>
      </main>
      <footer className="auth-contact"><ContactLinks /></footer>
    </div>
  );
}
