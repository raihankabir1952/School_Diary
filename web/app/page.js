
import Hero from "@/components/shared/Hero";
import Statistics from "@/components/shared/Statistics";
import Features from "@/components/shared/Features";
import HowItWorks from "@/components/shared/HowItWorks";
import UpcomingActivities from "@/components/shared/UpcomingActivities";

export default function Home() {
  return (
    <>
      <Hero />
      <Statistics />
      <UpcomingActivities/>
      <Features/>
      <HowItWorks/>
    </>
  );
}
