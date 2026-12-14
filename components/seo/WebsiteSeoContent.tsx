import { WEBSITE_SEO } from "@/lib/website-seo-content";

export function EcommerceContentSection() {
  return (
    <section className="bg-[#FFFEFB] px-5 py-[clamp(52px,7vw,88px)]">
      <div className="mx-auto w-full max-w-[1180px]">
        <h2 className="m-0 font-montserrat text-[clamp(26px,3.2vw,40px)] font-bold leading-[1.15] tracking-[-0.02em] text-[#111827]">
          {WEBSITE_SEO.ecommerceHeading}
        </h2>
        <p className="mt-5 m-0 max-w-[980px] font-manrope text-[16px] font-medium leading-[1.75] text-[#667085] lg:text-[18px]">
          {WEBSITE_SEO.ecommerceDescription}
        </p>
      </div>
    </section>
  );
}

export function HireDevelopersHeading() {
  return (
    <h2 className="mx-auto mb-8 mt-0 max-w-[1180px] px-5 text-center font-montserrat text-[clamp(26px,3.2vw,40px)] font-bold leading-[1.15] tracking-[-0.02em] text-[#111827]">
      {WEBSITE_SEO.hireHeading}
    </h2>
  );
}
