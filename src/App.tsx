import { LandingPage } from "./components/LandingPage";
import { PrivacyPage } from "./components/PrivacyPage";
import { JoinPage } from "./join/JoinPage";

export function App({ path = typeof window === "undefined" ? "/" : window.location.pathname }: { path?: string }) {
  if (path === "/join" || path === "/join/") return <JoinPage />;
  if (path === "/privacy" || path === "/privacy/") return <PrivacyPage />;
  return <LandingPage />;
}
