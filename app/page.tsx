import { HomeView } from "@/components/HomeView";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function HomePage() {
  return (
    <>
      <SiteHeader variant="home" />
      <main id="main">
        <HomeView />
      </main>
      <SiteFooter />
    </>
  );
}
