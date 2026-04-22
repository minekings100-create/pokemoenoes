import { Hero } from "@/components/home/hero";
import { UspStrip } from "@/components/home/usp-strip";
import { NewArrivals } from "@/components/home/new-arrivals";
import { SaleSection } from "@/components/home/sale-section";
import { ShopBySet } from "@/components/home/shop-by-set";
import { PreordersTeaser } from "@/components/home/preorders-teaser";
import { WaitlistReminder } from "@/components/home/waitlist-reminder";
import { ScrollFollower } from "@/components/animations/scroll-follower";

export default function HomePage() {
  return (
    <>
      <ScrollFollower />
      <Hero />
      <UspStrip />
      <NewArrivals />
      <SaleSection />
      <ShopBySet />
      <PreordersTeaser />
      <WaitlistReminder />
    </>
  );
}
