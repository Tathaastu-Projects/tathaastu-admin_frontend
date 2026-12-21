"use client";

import { useState, type ReactNode } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { AboutSection } from "@/components/homepage/AboutSection";
import { FeaturedFindsSection } from "@/components/homepage/FeaturedFindsSection";
import { HomeBannersSection } from "@/components/homepage/HomeBannersSection";
import { HomeFaqsSection } from "@/components/homepage/HomeFaqsSection";
import { ShopCategoriesSection } from "@/components/homepage/ShopCategoriesSection";
import { HomeBlogSection } from "@/components/homepage/HomeBlogSection";
import { TestimonialsSection } from "@/components/homepage/TestimonialsSection";
import { ScreenToSpaceSection } from "@/components/homepage/ScreenToSpaceSection";
import { CategoryBannersSection } from "@/components/homepage/CategoryBannersSection";
import { SeoSection } from "@/components/homepage/SeoSection";
import { HeaderBarSection } from "@/components/homepage/HeaderBarSection";
import { HeroTickerSection } from "@/components/homepage/HeroTickerSection";
import { HomeHeroVideoSection } from "@/components/homepage/HomeHeroVideoSection";
import { Remedies3dPricesSection } from "@/components/homepage/Remedies3dPricesSection";
import { VideoSpeedSection } from "@/components/homepage/VideoSpeedSection";
import { RashiLogosSection } from "@/components/homepage/RashiLogosSection";
import { IntentionIconsSection } from "@/components/homepage/IntentionIconsSection";
import { HowAbhimantritSection } from "@/components/homepage/HowAbhimantritSection";
import { Home } from "lucide-react";

const PORTIONS = [
  {
    id: "portion-seo",
    number: "00",
    title: "SEO (meta title & description)",
    text: "Homepage and all main pages — Google / WhatsApp share title and description. Edit anytime from here.",
  },
  {
    id: "portion-header-bar",
    number: "00b",
    title: "Top header bar",
    text: "The thin strip at the very top of the website (Priyanka Singh / Lab-Certified / Shipping text).",
  },
  {
    id: "portion-video-speed",
    number: "00b2",
    title: "Video speed (slow / fast)",
    text: "Control playback speed for Siddhmantrit homepage videos — slow, normal, fast, or very fast.",
  },
  {
    id: "portion-rashi-logos",
    number: "00b3",
    title: "Rashi bracelet logos",
    text: "Upload the zodiac logo for each Rashi Bracelets Collection card (Mesh, Vrishabha, Mithun, …).",
  },
  {
    id: "portion-intention-icons",
    number: "00b4",
    title: "Shop by Intention icons",
    text: "Upload the circular icon for each intention card (Peace, Wealth, Health, …). Empty = first letter.",
  },
  {
    id: "portion-hero-video",
    number: "00c",
    title: "Hero video (full screen)",
    text: "Zomato-style looping background video on homepage open — upload MP4, edit headline, and Scroll down cue.",
  },
  {
    id: "portion-hero-ticker",
    number: "00d",
    title: "Hero ticker (auto-scroll)",
    text: "Dark green scrolling strip under the hero — Astrology-Guided, Lab-Certified, Free Shipping, etc.",
  },
  {
    id: "portion-banners",
    number: "01",
    title: "Logo and banners",
    text: "The header logo and the images that slide at the top of the homepage.",
  },
  {
    id: "portion-categories",
    number: "02",
    title: "Shop by Category",
    text: "Each frame in the category mosaic: name, image, and the size to upload.",
  },
  {
    id: "portion-about",
    number: "03",
    title: "About",
    text: "The Siddhmantrit paragraph and the four points. Paste an image or Drive video link, or upload a photo.",
  },
  {
    id: "portion-faqs",
    number: "04",
    title: "FAQs",
    text: "The questions at the bottom of the homepage.",
  },
  {
    id: "portion-featured",
    number: "05",
    title: "Karungali mala",
    text: "The video and photo shown before the testimonials.",
  },
  {
    id: "portion-screen-to-space",
    number: "06",
    title: "Screen to space (Reels)",
    text: "Portrait video reels that open a selected shop category tab when clicked.",
  },
  {
    id: "portion-testimonials",
    number: "07",
    title: "Testimonials",
    text: "The quote cards that slide across the homepage. Change the words, the name, the photo link, and the video link.",
  },
  {
    id: "portion-blog",
    number: "08",
    title: "Blog",
    text: "Homepage Blog cards. Write the full article, headings, and body from Admin → Blogs.",
  },
  {
    id: "portion-category-banners",
    number: "09",
    title: "Category Banners",
    text: "Custom banners for Crystal Bracelets, Rudraksha, Anklets, Trees, Pyramids, and all categories.",
  },
  {
    id: "portion-3d-prices",
    number: "10",
    title: "3D remedies prices",
    text: "Selling price, MRP, offer %, and buy button text for every model in the homepage 3D explorer.",
  },
  {
    id: "portion-how-abhimantrit",
    number: "11",
    title: "How Siddhmantrit",
    text: "Four circular images shown after Explore Remedies in 3D — Thoughtfully Sourced, Cleansed Carefully, Energised, Delivered.",
  },
];

const PANELS: Record<string, ReactNode> = {
  "portion-seo": <SeoSection />,
  "portion-header-bar": <HeaderBarSection />,
  "portion-video-speed": <VideoSpeedSection />,
  "portion-rashi-logos": <RashiLogosSection />,
  "portion-intention-icons": <IntentionIconsSection />,
  "portion-hero-video": <HomeHeroVideoSection />,
  "portion-hero-ticker": <HeroTickerSection />,
  "portion-banners": <HomeBannersSection />,
  "portion-categories": <ShopCategoriesSection />,
  "portion-about": <AboutSection />,
  "portion-faqs": <HomeFaqsSection />,
  "portion-featured": <FeaturedFindsSection />,
  "portion-screen-to-space": <ScreenToSpaceSection />,
  "portion-testimonials": <TestimonialsSection />,
  "portion-blog": <HomeBlogSection />,
  "portion-category-banners": <CategoryBannersSection />,
  "portion-3d-prices": <Remedies3dPricesSection />,
  "portion-how-abhimantrit": <HowAbhimantritSection />,
};

export default function HomePageAdmin() {
  const [activeId, setActiveId] = useState(PORTIONS[0].id);
  const active = PORTIONS.find((portion) => portion.id === activeId) || PORTIONS[0];

  return (
    <DashboardLayout>
      <div className="min-h-[calc(100vh-8rem)] bg-brand-softCream">
        <div className="space-y-8 p-6 md:p-8">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-brand-maroon/20 bg-white/80 px-3 py-1 text-xs font-medium text-brand-maroon">
              <Home className="h-3.5 w-3.5" />
              Store homepage
            </div>
            <h1 className="font-serif text-4xl font-semibold text-brand-deepMaroon">Home Page</h1>
            <p className="mt-2 max-w-2xl text-sm text-stone-600">
              Open one tab at a time. Only that portion is shown.
            </p>
            <div className="mt-5 flex flex-wrap gap-2" role="tablist">
              {PORTIONS.map((portion) => {
                const selected = portion.id === active.id;
                return (
                  <button
                    key={portion.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveId(portion.id)}
                    className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                      selected
                        ? "bg-brand-maroon text-white"
                        : "border border-brand-maroon/20 bg-white text-brand-deepMaroon"
                    }`}
                  >
                    {portion.number} {portion.title}
                  </button>
                );
              })}
            </div>
          </div>

          <Portion {...active}>{PANELS[active.id]}</Portion>
        </div>
      </div>
    </DashboardLayout>
  );
}

function Portion({
  id,
  number,
  title,
  text,
  children,
}: {
  id: string;
  number: string;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 overflow-hidden rounded-[28px] border border-brand-maroon/15 bg-white shadow-sm">
      <div className="flex items-start gap-4 border-b border-brand-maroon/10 bg-[#fbf7f2] px-5 py-4 md:px-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-maroon text-sm font-semibold text-white">
          {number}
        </span>
        <div>
          <h2 className="font-serif text-2xl font-semibold text-brand-deepMaroon">{title}</h2>
          <p className="mt-1 text-sm text-stone-600">{text}</p>
        </div>
      </div>
      <div className="bg-brand-softCream/60 p-5 md:p-6">{children}</div>
    </section>
  );
}
