"use client";

import "./Services.css";

import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { gsap, ScrollTrigger, isTouchToolbarResize, refreshScrollTriggers } from "@/lib/gsap";
import { useHomePageQuery } from "@/hooks/queries/useHomePageQuery";
import { useServicePostsQuery } from "@/hooks/queries/useServicePostsQuery";
import { useServicesQuery } from "@/hooks/queries/useServicesQuery";
import { homeSectionItem, splitTrailingWords, stripHtml } from "@/lib/home-page";
import { mapServicePostsToStory } from "@/lib/service-posts";
import { WEBSITE_SEO } from "@/lib/website-seo-content";
import type { StoryService } from "@/types/service-posts";

/* -------------------------------------------------------------------------- */
/* Data                                                                       */
/* -------------------------------------------------------------------------- */

const SERVICES_BADGE = "Services";
const VIEW_DETAILS_LABEL = "View Details";

function CtaArrow() {
  return (
    <svg
      className="services-story-list-cta-icon"
      viewBox="0 0 36 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M1 6h28.5M24.5 2.25 33 6l-8.5 3.75"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type Service = StoryService;

/** One viewport of scroll for intro header exit */
const INTRO_SCROLL_VIEWS = 1;

const DESKTOP_GROUP_STEP_PX = 837 + 160;
const LG_GROUP_STEP_PX = 837 + 100;
/** Mobile stack: scroll length per card (higher = slower) */
const MOBILE_SCROLL_VH = 1.6;

function getGroupStepPx(width: number, mobileSlotHeight: number) {
  if (width >= 1280) return DESKTOP_GROUP_STEP_PX;
  if (width >= 1024) return LG_GROUP_STEP_PX;
  return Math.max(mobileSlotHeight, 280);
}

function computeSectionHeight(
  width: number,
  total: number,
  introViews: number,
  stepPx: number,
  viewportH: number,
) {
  if (width < 1024) {
    const introScroll = introViews * viewportH;
    return `${viewportH + introScroll + Math.max(total - 1, 0) * stepPx}px`;
  }
  return `${(total + introViews) * SCROLL_VH_PER_STEP * 100}vh`;
}

/** Frame-rate independent ease — silky follow, zero overshoot */
/** Extra scroll room per service = slower, more controlled scrub */
const SCROLL_VH_PER_STEP = 1.15;

/**
 * Hysteresis keeps active row stable while smoothed progress drifts near edges.
 */
function getActiveIndex(progress: number, total: number, prev: number) {
  if (total <= 1) return 0;
  const exact = progress * (total - 1);
  if (Math.abs(exact - prev) < 0.38) return prev;
  return Math.min(total - 1, Math.max(0, Math.round(exact)));
}

function useActiveIndex(progress: MotionValue<number>, total: number) {
  const [activeIndex, setActiveIndex] = useState(0);

  useMotionValueEvent(progress, "change", (latest) => {
    setActiveIndex((prev) => {
      const next = getActiveIndex(latest, total, prev);
      return next === prev ? prev : next;
    });
  });

  return activeIndex;
}


const ServicesHeader = memo(function ServicesHeader() {
  const { data } = useHomePageQuery();
  const item = homeSectionItem(data?.data?.sections?.services);
  const split = splitTrailingWords(WEBSITE_SEO.servicesHeading, 3);
  const description = item?.subtitle ? stripHtml(item.subtitle) : "";

  return (
    <>
      <span className="inline-block rounded-full border border-[#38F8AB] px-6 py-2.5 text-[15px] font-medium text-[#15D286] sm:px-7 md:text-lg">
        {SERVICES_BADGE}
      </span>

      {split.head || split.tail ? (
        <h2 className="section-heading">
          {split.head ? (
            <span className="section-heading-split-accent section-accent-text">
              {split.head}
            </span>
          ) : null}
          {split.tail ? (
            <>
              {" "}
              <span className="section-heading-split-title">{split.tail}</span>
            </>
          ) : null}
        </h2>
      ) : null}

      {description ? (
        <p className="services-story-header-desc mx-auto mt-6 max-w-2xl px-2 text-sm leading-relaxed text-gray-600 sm:mt-8 sm:text-base">
          {description}
        </p>
      ) : null}
    </>
  );
});

const ServicesIntroHeader = memo(function ServicesIntroHeader({
  introProgress,
}: {
  introProgress: MotionValue<number>;
}) {
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);

  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const update = () => setHeaderHeight(header.offsetHeight);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(header);
    window.addEventListener("resize", update);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  const headerY = useTransform(introProgress, [0, 1], ["0%", "-108%"]);
  const headerOpacity = useTransform(introProgress, [0, 0.72, 1], [1, 0.35, 0]);
  const wrapHeight = useTransform(introProgress, (p) => {
    if (!headerHeight) return "auto";
    return `${Math.max(0, headerHeight * (1 - p))}px`;
  });

  return (
    <motion.div
      className="services-story-header-wrap hidden shrink-0 overflow-hidden lg:block"
      style={{ height: headerHeight ? wrapHeight : "auto", willChange: "height" }}
    >
      <motion.header
        ref={headerRef}
        className="services-story-header relative z-20 text-center"
        style={{
          y: headerY,
          opacity: headerOpacity,
          willChange: "transform, opacity",
        }}
      >
        <ServicesHeader />
      </motion.header>
    </motion.div>
  );
});

/* -------------------------------------------------------------------------- */
/* Left — sticky list; active row expands description                         */
/* -------------------------------------------------------------------------- */

const ServicesListPanel = memo(function ServicesListPanel({
  activeIndex,
  services,
}: {
  activeIndex: number;
  services: Service[];
}) {
  return (
    <div className="services-story-text-panel hidden w-[50%]  min-w-0 items-start font-montserrat lg:flex lg:items-center">
      <ul className="services-story-list w-full">
        {services.map((service, index) => {
          const isActive = index === activeIndex;
          const fullTitle = [service.title, service.highlight]
            .filter(Boolean)
            .join(" ");

          return (
            <li
              key={`${service.id}-${service.title}`}
              className={`services-story-list-item${isActive ? " is-active" : ""}`}
            >
              <h3 className="services-story-list-title">{fullTitle}</h3>
              <p className="services-story-list-subtitle">{service.subtitle}</p>

              <div className="services-story-list-desc-wrap" aria-hidden={!isActive}>
                <div className="services-story-list-desc-inner">
                  <p className="services-story-list-desc">{service.desc}</p>
                  {service.link ? (
                    <div className="services-story-list-cta-slot">
                      <div className="services-story-list-cta-slot-inner">
                        <Link
                          href={service.link}
                          className="services-story-list-cta"
                          tabIndex={isActive ? 0 : -1}
                        >
                          <span>{VIEW_DETAILS_LABEL}</span>
                          <CtaArrow />
                        </Link>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/* Right — scroll-driven image column                                         */
/* -------------------------------------------------------------------------- */

const ServiceImageGroup = memo(function ServiceImageGroup({
  service,
  index,
  progress,
  total,
}: {
  service: Service;
  index: number;
  progress: MotionValue<number>;
  total: number;
}) {
  const focus = useTransform(progress, (p) => {
    const pos = p * (total - 1);
    return Math.max(0, 1 - Math.abs(pos - index));
  });
  // Soft ease — never fully disappears, gentle scale
  const scale = useTransform(focus, [0, 1], [0.97, 1]);
  const opacity = useTransform(focus, [0, 0.35, 1], [0.4, 0.72, 1]);

  return (
    <motion.div
      className="services-story-image-group"
      style={{ scale, opacity }}
    >
      {service.link ? (
        <Link
          href={service.link}
          data-project-cursor
          className="services-story-img services-story-img--primary"
          aria-label={`${service.title} — view details`}
        >
          <Image
            src={service.images[0]}
            alt={`${service.title} preview`}
            fill
            sizes="(max-width: 1023px) 100vw, 420px"
            className="object-cover object-top" loading="lazy"/>
        </Link>
      ) : (
        <div className="services-story-img services-story-img--primary">
          <Image
            src={service.images[0]}
            alt={`${service.title} preview`}
            fill
            sizes="(max-width: 1023px) 100vw, 420px"
            className="object-cover object-top" loading="lazy"/>
        </div>
      )}
      {service.link ? (
        <Link
          href={service.link}
          data-project-cursor
          className="services-story-img services-story-img--secondary"
          aria-label={`${service.title} — view details`}
        >
          <Image
            src={service.images[1]}
            alt={`${service.title} detail`}
            fill
            sizes="(max-width: 1023px) 100vw, 360px"
            className="object-cover object-top" loading="lazy"/>
        </Link>
      ) : (
        <div className="services-story-img services-story-img--secondary">
          <Image
            src={service.images[1]}
            alt={`${service.title} detail`}
            fill
            sizes="(max-width: 1023px) 100vw, 360px"
            className="object-cover object-top" loading="lazy"/>
        </div>
      )}
    </motion.div>
  );
});

const ServicesImageTrack = memo(function ServicesImageTrack({
  columnY,
  progress,
  viewportRef,
  slotHeight,
  services,
}: {
  columnY: MotionValue<number>;
  progress: MotionValue<number>;
  viewportRef: React.Ref<HTMLDivElement>;
  slotHeight: number;
  services: Service[];
}) {
  const total = services.length;

  return (
    <div
      ref={viewportRef}
      className="services-story-images-viewport relative hidden min-h-0 w-[50%] flex-1 overflow-hidden lg:block lg:h-full lg:w-[var(--services-layout-w)] lg:max-w-[var(--services-layout-w)] lg:flex-none"
      style={
        {
          "--services-slot-h": `${slotHeight}px`,
        } as React.CSSProperties
      }
    >
      <motion.div
        className="services-story-track"
        style={{ y: columnY, willChange: "transform" }}
      >
        {services.map((service, index) => (
          <ServiceImageGroup
            key={`${service.id}-${service.title}`}
            service={service}
            index={index}
            progress={progress}
            total={total}
          />
        ))}
      </motion.div>
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/* Mobile — natural scroll + slow fade in / out per card                        */
/* -------------------------------------------------------------------------- */

const ServicesMobileSlide = memo(function ServicesMobileSlide({
  service,
}: {
  service: Service;
}) {
  const fullTitle = [service.title, service.highlight].filter(Boolean).join(" ");

  return (
    <article className="services-story-mobile-slide">
      <div className="services-story-mobile-slide-image">
        {service.link ? (
          <Link
            href={service.link}
            className="relative block h-full w-full"
            aria-label={`${fullTitle} — view details`}
          >
            <Image
              src={service.images[0]}
              alt={`${service.title} preview`}
              fill
              sizes="100vw"
              className="object-cover object-top" loading="lazy"/>
          </Link>
        ) : (
          <div className="relative h-full w-full">
            <Image
              src={service.images[0]}
              alt={`${service.title} preview`}
              fill
              sizes="100vw"
              className="object-cover object-top" loading="lazy"/>
          </div>
        )}
      </div>

      <div className="services-story-mobile-slide-text">
        <h3 className="services-story-mobile-slide-title">{fullTitle}</h3>
        <p className="services-story-mobile-slide-subtitle">{service.subtitle}</p>
        <p className="services-story-mobile-slide-desc">{service.desc}</p>
        {service.link ? (
          <Link href={service.link} className="services-story-list-cta">
            <span>{VIEW_DETAILS_LABEL}</span>
            <CtaArrow />
          </Link>
        ) : null}
      </div>
    </article>
  );
});

const ServicesMobileTrack = memo(function ServicesMobileTrack({
  viewportRef,
  stackRef,
  services,
}: {
  viewportRef: React.Ref<HTMLDivElement>;
  stackRef: React.Ref<HTMLDivElement>;
  services: Service[];
}) {
  return (
    <div
      ref={viewportRef}
      className="services-story-mobile-viewport relative w-full lg:hidden"
    >
      <div ref={stackRef} className="services-story-mobile-track">
        {services.map((service) => (
          <ServicesMobileSlide
            key={`mobile-${service.id}-${service.title}`}
            service={service}
          />
        ))}
      </div>
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/* Section                                                                    */
/* -------------------------------------------------------------------------- */

export default function Services() {
  const { data: postsData } = useServicePostsQuery();
  const { data: navServicesData } = useServicesQuery();
  const services = useMemo(
    () =>
      mapServicePostsToStory(postsData?.data?.posts, navServicesData?.data),
    [postsData, navServicesData],
  );

  const sectionRef = useRef<HTMLElement>(null);
  const imageViewportRef = useRef<HTMLDivElement>(null);
  const mobileViewportRef = useRef<HTMLDivElement>(null);
  const mobileStackRef = useRef<HTMLDivElement>(null);
  const groupStepRef = useRef(DESKTOP_GROUP_STEP_PX);
  const total = services.length;
  const [slotHeight, setSlotHeight] = useState(420);
  const [introViews, setIntroViews] = useState(INTRO_SCROLL_VIEWS);
  const [sectionHeight, setSectionHeight] = useState(
    `${(Math.max(total, 1) + INTRO_SCROLL_VIEWS) * SCROLL_VH_PER_STEP * 100}vh`,
  );
  const introViewsRef = useRef(INTRO_SCROLL_VIEWS);
  const overall = useMotionValue(0);

  /** 0→1: intro header slides up; 0→1: service story after intro */
  const introProgress = useTransform(overall, (p) => {
    const views = introViewsRef.current;
    if (views <= 0) return 1;
    const introShare = views / (total + views);
    return Math.min(1, Math.max(0, p / introShare));
  });

  const storyProgress = useTransform(overall, (p) => {
    const views = introViewsRef.current;
    if (views <= 0) return Math.min(1, Math.max(0, p));
    const introShare = views / (total + views);
    if (p <= introShare) return 0;
    return Math.min(1, (p - introShare) / (1 - introShare));
  });

  const activeIndex = useActiveIndex(storyProgress, total);

  const columnY = useTransform(storyProgress, (p) => {
    const step = groupStepRef.current;
    return -p * (total - 1) * step;
  });

  useLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const syncIntro = () => {
      const next = mq.matches ? INTRO_SCROLL_VIEWS : 0;
      introViewsRef.current = next;
      setIntroViews(next);
    };
    syncIntro();
    mq.addEventListener("change", syncIntro);
    return () => mq.removeEventListener("change", syncIntro);
  }, []);

  /* Desktop scroll progress (framer) + layout measure */
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const viewport = imageViewportRef.current;
    if (!section) return;

    const measureLayout = () => {
      const width = window.innerWidth;
      const viewportH = window.innerHeight;

      if (width >= 1024) {
        setSlotHeight(0);
        groupStepRef.current = getGroupStepPx(width, 0);
        setSectionHeight(
          computeSectionHeight(
            width,
            total,
            introViewsRef.current,
            groupStepRef.current,
            viewportH,
          ),
        );
      } else {
        /* Natural document flow on mobile — no tall pin spacer / bottom gap */
        groupStepRef.current = Math.round(viewportH * MOBILE_SCROLL_VH);
        setSlotHeight(0);
        setSectionHeight("auto");
      }
    };

    let sectionTop = 0;
    let sectionHeightPx = 0;

    const cacheMetrics = () => {
      sectionTop = window.scrollY + section.getBoundingClientRect().top;
      sectionHeightPx = section.offsetHeight;
    };

    const readProgress = () => {
      const scrollable = Math.max(sectionHeightPx - window.innerHeight, 1);
      const passed = Math.min(Math.max(window.scrollY - sectionTop, 0), scrollable);
      overall.set(passed / scrollable);
    };

    measureLayout();
    cacheMetrics();
    readProgress();

    const onTick = () => {
      const viewBottom = window.scrollY + window.innerHeight;
      if (viewBottom < sectionTop - 240 || window.scrollY > sectionTop + sectionHeightPx + 240) {
        return;
      }
      readProgress();
    };

    let viewportWidth = window.innerWidth;
    const onResize = () => {
      if (isTouchToolbarResize(viewportWidth)) return;
      viewportWidth = window.innerWidth;
      measureLayout();
      cacheMetrics();
      readProgress();
      if (window.matchMedia("(max-width: 1023px)").matches) return;
      refreshScrollTriggers();
    };

    const observer = new ResizeObserver(onResize);
    if (viewport) observer.observe(viewport);

    window.addEventListener("resize", onResize);
    gsap.ticker.add(onTick);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      gsap.ticker.remove(onTick);
    };
  }, [overall, introViews, total]);

  /* Mobile: natural scroll + slow fade in / fade out per card */
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const stack = mobileStackRef.current;
    if (!section || !stack) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(max-width: 1023px)", () => {
        const slides = gsap.utils.toArray<HTMLElement>(
          stack.querySelectorAll(".services-story-mobile-slide"),
        );
        if (!slides.length) return;

        gsap.set(slides, { autoAlpha: 1, y: 0 });

        const triggers: ScrollTrigger[] = [];

        slides.forEach((slide) => {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: slide,
              start: "top 92%",
              end: "top 58%",
              scrub: 1.1,
              invalidateOnRefresh: true,
            },
          });

          tl.fromTo(
            slide,
            { autoAlpha: 0.35, y: 28 },
            { autoAlpha: 1, y: 0, duration: 1, ease: "none" },
          );

          if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
        });

        requestAnimationFrame(() => refreshScrollTriggers());

        return () => {
          triggers.forEach((t) => t.kill());
          gsap.set(slides, { clearProps: "transform,opacity,visibility" });
        };
      });
    }, section);

    return () => ctx.revert();
  }, [total]);

  /* Reserve scroll height while API loads — keeps Video/Case pins from shifting. */
  if (!total) {
    return (
      <section
        className="services-story relative"
        style={{
          height: `${(5 + INTRO_SCROLL_VIEWS) * SCROLL_VH_PER_STEP * 100}vh`,
        }}
      >
        <header className="services-story-header services-story-header--static relative z-20 text-center">
          <ServicesHeader />
        </header>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="services-story relative"
      style={{ height: sectionHeight }}
    >
      <div className="services-story-pin sticky top-0 h-[100dvh] overflow-hidden max-lg:relative max-lg:h-auto max-lg:overflow-visible">
        <div className="services-story-shell max-lg:h-auto">
          <header className="services-story-header services-story-header--static relative z-20 text-center lg:hidden">
            <ServicesHeader />
          </header>
          <ServicesIntroHeader introProgress={introProgress} />

          <div className="services-story-body flex min-h-0 w-full flex-1 flex-row items-stretch gap-0 max-lg:flex-none lg:min-h-0 lg:gap-0">
            <ServicesMobileTrack
              viewportRef={mobileViewportRef}
              stackRef={mobileStackRef}
              services={services}
            />

            <ServicesListPanel activeIndex={activeIndex} services={services} />
            <ServicesImageTrack
              columnY={columnY}
              progress={storyProgress}
              viewportRef={imageViewportRef}
              slotHeight={slotHeight}
              services={services}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
