import { LandingPage } from "./components/LandingPage";
import { JoinPage } from "./join/JoinPage";

export function App({ path = typeof window === "undefined" ? "/" : window.location.pathname }: { path?: string }) {
  return path === "/join" || path === "/join/" ? <JoinPage /> : <LandingPage />;
}
