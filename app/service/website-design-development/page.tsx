import type { Metadata } from "next";
import FAQ from "@/components/services/website-design-development/FAQ";
import Services from "@/components/services/website-design-development/Services";
import Hero from "@/components/services/website-design-development/Hero";
import Integrations from "@/components/services/website-design-development/Integrations";
import Portfolio from "@/components/services/website-design-development/Portfolio";
import Pricing from "@/components/services/website-design-development/Pricing";
import Reviews from "@/components/services/website-design-development/Reviews";
import Team from "@/components/services/website-design-development/Team";
import WhyChoose from "@/components/services/website-design-development/WhyChoose";
import HomeConsultation from "@/components/home/HomeConsultation";
import ServiceMarquee from "@/components/services/ServiceMarquee";
import { EcommerceContentSection, HireDevelopersHeading } from "@/components/seo/WebsiteSeoContent";
import { WEBSITE_DESIGN_DEVELOPMENT_METADATA } from "@/lib/website-design-development-data";
import { WEBSITE_SEO } from "@/lib/website-seo-content";
import "@/styles/service-pages-laptop.css";

export const revalidate = 900;

export const metadata: Metadata = WEBSITE_DESIGN_DEVELOPMENT_METADATA;

export default function WebsiteDesignDevelopmentPage() {
    return (
        <div className="svc-laptop bg-[#FFFEFB]">
            <Hero />
            <Services />
            <EcommerceContentSection />
            <WhyChoose />
            <Integrations />
            <Portfolio />
            <Reviews />
            <HireDevelopersHeading />
            <Team />
            <Pricing />
            <FAQ className="bg-white" ctaHref="#contact" seoItems={WEBSITE_SEO.faqs} />
            <ServiceMarquee />
            <HomeConsultation />
        </div>
    );
}
