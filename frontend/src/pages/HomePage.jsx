import { useAuth } from '../context/AuthContext.jsx';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <section className="card">
      <h1>Hello, {user.name}</h1>
      <p className="lede">You are signed in as {user.email}.</p>
    </section>
  );
}
