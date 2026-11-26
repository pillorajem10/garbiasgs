import HomeBannerSection from "@sections/HomeBannerSection";
import HomeIntroSection from "@sections/HomeIntroSection";
import HomeTeamSection from "@sections/HomeTeamSection";
import HomeServicesSection from "@sections/HomeServicesSection";
import ProcessSection from "@components/ProcessSection";
import HomeProjectsSection from "@sections/HomeProjectsSection";
import HomeMissionVisionSection from "@sections/HomeMissionVisionSection";
import HomeObjectivesSection from "@sections/HomeObjectivesSection";
import HomeCompanyWithHeartSection from "@sections/HomeCompanyWithHeartSection";
import FaqSection from "@components/FaqSection";
import { HOME_FAQ } from "@/seo/faqData";

const Page = () => (
  <>
    <HomeBannerSection />
    <HomeIntroSection />
    <HomeTeamSection />
    <HomeServicesSection />
    <ProcessSection
      id="home-process"
      eyebrow="How an engagement runs"
      title="From first call to finished foundation"
      intro="Six steps, from the first conversation to the foundation works themselves."
    />
    <HomeProjectsSection />
    <HomeMissionVisionSection />
    <HomeObjectivesSection />
    <HomeCompanyWithHeartSection />
    <FaqSection
      id="faq"
      title="Geotechnical & Construction FAQs"
      intro="Common questions about soil investigation, foundation engineering, and construction services in the Philippines."
      faqs={HOME_FAQ}
    />
  </>
);

export default Page;
