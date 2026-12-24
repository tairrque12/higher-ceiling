import { privacyCopy } from "@/analytics/privacy";
import { SiteFooter, SiteHeader } from "./Chrome";

export function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="privacy">
        <h1>{privacyCopy.title}</h1>
        <p>{privacyCopy.form}</p>
        <p>{privacyCopy.summary}</p>
        <p>{privacyCopy.masking}</p>
        <p>{privacyCopy.sale}</p>
        <p>{privacyCopy.contact}</p>
      </main>
      <SiteFooter />
    </>
  );
}
