import { BrandLink, NavLinks } from "@/components/site/HeaderNav";

export function SiteHeader() {
  return (
    <header className="relative z-20">
      <div className="airmail-edge h-2 w-full" aria-hidden="true" />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5 sm:gap-y-3 sm:px-6 sm:py-4">
        <BrandLink />
        <NavLinks />
      </div>
    </header>
  );
}
