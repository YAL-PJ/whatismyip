import { headers } from "next/headers";
import ClientIPInfo from "./ClientIPInfo";

export default async function Home() {
  const headersList = await headers();
  const forwardedFor = headersList.get("x-forwarded-for");
  const realIp = headersList.get("x-real-ip");
  
  // Try to parse the real IP from headers if running behind a proxy (like Vercel)
  let serverPublicIp = realIp || (forwardedFor ? forwardedFor.split(",")[0].trim() : null);

  return (
    <main className="main-container">
      <header className="header">
        <div className="glow"></div>
        <h1>What is my IP?</h1>
        <p>Instant network & location details.</p>
      </header>

      <ClientIPInfo serverPublicIp={serverPublicIp} />

      <footer className="footer">
        <p>Your privacy matters. We do not store your IP address.</p>
      </footer>
    </main>
  );
}
