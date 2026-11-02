export default function Home() {
  return (
    <main style={{ fontFamily: "system-ui", padding: 32 }}>
      <h1>FizzRanked API</h1>
      <p>Cloud API bootstrap is live.</p>
      <ul>
        <li>
          <a href="/api/health">/api/health</a>
        </li>
        <li>/api/auth/* (Better Auth)</li>
      </ul>
    </main>
  );
}
