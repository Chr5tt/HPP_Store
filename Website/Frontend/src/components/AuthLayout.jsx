import Brand from './Brand';

export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <header className="auth-top"><Brand /></header>
      <main className="auth-body">
        <div className="auth-card">{children}</div>
      </main>
    </div>
  );
}
