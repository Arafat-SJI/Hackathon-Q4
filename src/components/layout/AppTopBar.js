"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import StarBorder from "@/components/reactbits/StarBorder";
import { currentUser } from "@/data/navigation";
import { getPageChrome } from "@/data/page-chrome";

const BAR = "sticky top-0 z-30 backdrop-blur-md border-b border-light-outline py-3";
const STD = `${BAR} bg-light-surface/80 px-gutter-md lg:px-gutter-lg`;
const WIDE = `${BAR} bg-light-surface/85 px-gutter-md lg:px-gutter-xl`;

const TITLE_STYLES = {
  "headline-lg": "font-headline text-headline-lg",
  "headline-md": "font-headline text-headline-md",
  "title-lg": "font-title text-title-lg",
  "title-md": "font-title text-title-md",
};

function BackLink({ back }) {
  return (
    <Link
      href={back.href}
      aria-label={back.label}
      className="w-10 h-10 shrink-0 rounded border border-light-outline flex items-center justify-center text-light-on-surface-subtle hover:text-light-on-surface"
    >
      <Icon name="arrow-left" className="w-4 h-4" />
    </Link>
  );
}

function UserChip({ size = "sm" }) {
  return (
    <div className="flex items-center gap-gutter-sm">
      <Image
        src={currentUser.avatar}
        alt={currentUser.name}
        width={72}
        height={72}
        className={`${size === "xs" ? "w-8 h-8" : "w-9 h-9"} rounded-full object-cover`}
      />
      <span className="hidden sm:inline text-label-md text-light-on-surface">{currentUser.name}</span>
    </div>
  );
}

function Actions({ actions }) {
  return (
    <div className="flex items-center gap-2">
      {actions.map((a) => (
        <Button key={a.label} variant={a.variant} icon={a.icon} href={a.href}>
          {a.label}
        </Button>
      ))}
    </div>
  );
}

function GlobalBar() {
  return (
    <header className={`${STD} flex items-center justify-between gap-gutter-md`}>
      <div className="flex-1 max-w-md relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-subtle">
          <Icon name="search" className="w-4 h-4" />
        </span>
        <input
          type="search"
          aria-label="Global search"
          placeholder="Search patients, notes, memory…"
          className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded border border-light-outline bg-light-surface text-body-md text-light-on-surface placeholder:text-light-on-surface-subtle/60 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
      </div>
      <div className="flex items-center gap-gutter-sm">
        <StarBorder
          as={Link}
          href="/demo"
          theme="light"
          radius={9}
          color="#2563eb"
          className="hidden sm:inline-flex px-3 py-1.5 text-label-md text-primary hover:bg-primary-light/30"
          textColor="#0f766e"
        >
          <Icon name="sparkles" className="w-3.5 h-3.5 text-accent" />
          <span>Start Demo</span>
        </StarBorder>
        <button
          type="button"
          aria-label="Notifications (3 unread)"
          className="relative inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline bg-light-surface text-light-on-surface-subtle hover:text-light-on-surface"
        >
          <Icon name="bell" className="w-4 h-4" />
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-danger text-on-danger text-label-sm flex items-center justify-center tabular-nums">
            3
          </span>
        </button>
        <Link
          href="/settings/profile"
          className="flex items-center gap-gutter-sm pl-gutter-sm border-l border-light-outline"
        >
          <Image
            src={currentUser.avatar}
            alt={currentUser.name}
            width={72}
            height={72}
            className="w-9 h-9 rounded-full object-cover"
          />
          <div className="hidden sm:flex flex-col">
            <span className="text-label-md text-light-on-surface">{currentUser.name}</span>
            <span className="text-label-sm text-primary">{currentUser.role}</span>
          </div>
        </Link>
      </div>
    </header>
  );
}

function BreadcrumbBar({ chrome }) {
  return (
    <header className={`${STD} flex items-center justify-between gap-gutter-md`}>
      <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-xs text-label-md text-light-on-surface-subtle min-w-0">
        {chrome.crumbs.map((crumb, i) => (
          <span key={crumb.label} className="flex items-center gap-gutter-xs min-w-0">
            {i > 0 ? <Icon name="chevron-right" className="w-4 h-4 shrink-0" /> : null}
            {crumb.href ? (
              <Link href={crumb.href} className="hover:text-light-on-surface truncate">
                {crumb.label}
              </Link>
            ) : (
              <span className="text-light-on-surface font-medium truncate">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>
      {chrome.user ? <UserChip size="xs" /> : null}
      {chrome.actions ? <Actions actions={chrome.actions} /> : null}
    </header>
  );
}

function SearchBar() {
  return (
    <header className={`${BAR} bg-light-surface/80 px-gutter-md lg:px-gutter-lg py-4`}>
      <div className="max-w-5xl mx-auto flex flex-col gap-gutter-sm">
        <h1 className="font-headline text-headline-md text-light-on-surface">Search memory across patients</h1>
        <div className="relative">
          <Icon
            name="search"
            className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-light-on-surface-subtle"
          />
          <input
            type="search"
            defaultValue="penicillin allergy"
            aria-label="Search memory across all patients"
            placeholder="Search memory across all patients… e.g. penicillin allergy"
            className="w-full min-h-12 pl-11 pr-4 py-2.5 rounded-lg border border-light-outline-strong bg-light-surface text-body-lg focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>
      </div>
    </header>
  );
}

function TitleBar({ chrome }) {
  const layout = chrome.wrap ? "flex-wrap gap-gutter-sm" : "gap-gutter-md";
  const hasLeftCluster = chrome.back || chrome.patient || chrome.tile || chrome.badges;
  const heading = (
    <div className="min-w-0">
      {chrome.badges ? (
        <div className="flex items-center gap-2">
          {chrome.badges.map((b) => (
            <Badge key={b.label} tone={b.tone}>
              {b.label}
            </Badge>
          ))}
        </div>
      ) : null}
      <h1 className={`${TITLE_STYLES[chrome.titleStyle]} text-light-on-surface ${chrome.badges ? "mt-1" : ""}`}>
        {chrome.title}
      </h1>
      {chrome.subtitle ? (
        <p
          className={
            chrome.subtitleStyle === "mono"
              ? "font-mono text-mono-sm text-light-on-surface-subtle"
              : "text-caption text-light-on-surface-subtle"
          }
        >
          {chrome.subtitle}
        </p>
      ) : null}
    </div>
  );

  return (
    <header className={`${chrome.wide ? WIDE : STD} flex items-center justify-between ${layout}`}>
      {hasLeftCluster || chrome.subtitle || chrome.badges ? (
        <div className="flex items-center gap-gutter-sm min-w-0">
          {chrome.back ? <BackLink back={chrome.back} /> : null}
          {chrome.patient ? <Avatar person={chrome.patient} size="sm" /> : null}
          {chrome.tile ? (
            <span className="w-9 h-9 shrink-0 rounded bg-gradient-to-br from-primary via-cyan-accent to-accent text-on-primary flex items-center justify-center">
              <Icon name={chrome.tile} className="w-5 h-5" />
            </span>
          ) : null}
          {heading}
        </div>
      ) : (
        <h1 className={`${TITLE_STYLES[chrome.titleStyle]} text-light-on-surface`}>{chrome.title}</h1>
      )}
      {chrome.meta ? (
        <span className="font-mono text-mono-sm px-2.5 py-1 rounded bg-light-surface-subtle text-light-on-surface-subtle">
          {chrome.meta}
        </span>
      ) : null}
      {chrome.checkbox ? (
        <label className="inline-flex items-center gap-2 text-label-md text-light-on-surface">
          <input type="checkbox" defaultChecked={chrome.checkbox.checked} className="rounded text-primary focus:ring-primary" />
          <span>{chrome.checkbox.label}</span>
        </label>
      ) : null}
      {chrome.toggles ? (
        <div className="flex items-center gap-2">
          {chrome.toggles.map((t) => (
            <button
              key={t.label}
              type="button"
              className={`px-3 py-1.5 rounded text-label-md ${
                t.active
                  ? "bg-primary-light text-on-primary-light"
                  : "border border-light-outline text-light-on-surface-subtle"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      ) : null}
      {chrome.actions ? <Actions actions={chrome.actions} /> : null}
    </header>
  );
}

/** Sticky top bar for the signed-in shell. Content depends on the route. */
export default function AppTopBar() {
  const pathname = usePathname();
  const chrome = getPageChrome(pathname);

  switch (chrome.kind) {
    case "global":
      return <GlobalBar />;
    case "breadcrumb":
      return <BreadcrumbBar chrome={chrome} />;
    case "search":
      return <SearchBar />;
    case "title":
      return <TitleBar chrome={chrome} />;
    default:
      return null;
  }
}
