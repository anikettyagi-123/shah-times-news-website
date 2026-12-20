"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays, MapPin, CloudSun, Home, Newspaper,
  PlayCircle, Search, Menu, X, ArrowUpRight, Globe
} from "lucide-react";
import { isEditorialReservedTag, slugifyCategory, tagHref } from "@/lib/public-content-shared";
import type { PublicCategory } from "@/lib/public-content";

type SearchResult = { id: string; title: string; slug: string; category: string };

type SiteHeaderProps = { categories?: PublicCategory[]; tags?: string[] };
type TickerItem = { id: string; text: string; href?: string };

const LANGUAGE_OPTIONS = [
  { code: "hi", label: "हिन्दी" },
  { code: "en", label: "English" },
  { code: "ur", label: "اردو" },
  { code: "bn", label: "বাংলা" },
  { code: "mr", label: "मराठी" },
  { code: "pa", label: "ਪੰਜਾਬੀ" },
  { code: "gu", label: "ગુજરાતી" },
  { code: "ta", label: "தமிழ்" },
  { code: "te", label: "తెలుగు" },
  { code: "ar", label: "العربية" },
  { code: "ne", label: "नेपाली" },
];

type TranslateWindow = Window & {
  googleTranslateElementInit?: () => void;
  google?: {
    translate?: {
      TranslateElement?: new (
        options: { pageLanguage: string; includedLanguages: string; autoDisplay: boolean },
        elementId: string,
      ) => unknown;
    };
  };
};

function installGoogleTranslate() {
  const w = window as TranslateWindow;
  w.googleTranslateElementInit = () => {
    const TranslateElement = w.google?.translate?.TranslateElement;
    if (!TranslateElement || document.querySelector(".goog-te-combo")) return;
    new TranslateElement(
      {
        pageLanguage: "hi",
        includedLanguages: "en,ur,bn,mr,pa,gu,ta,te,ar,ne",
        autoDisplay: false,
      },
      "google_translate_element",
    );
  };

  if (!document.getElementById("shah-google-translate-script")) {
    const script = document.createElement("script");
    script.id = "shah-google-translate-script";
    script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    script.async = true;
    document.head.appendChild(script);
  } else {
    w.googleTranslateElementInit();
  }
}

function SocialMark({ kind }: { kind: "youtube" | "facebook" | "instagram" | "whatsapp" }) {
  if (kind === "youtube") return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor"/><path d="M10 9v6l5-3z" fill="#8b1118"/></svg>;
  if (kind === "facebook") return <span aria-hidden="true" className="social-letter">f</span>;
  if (kind === "instagram") return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2.3"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2.1"/><circle cx="17.5" cy="6.8" r="1.2" fill="currentColor"/></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.7a8.3 8.3 0 0 1-12.3 7.2L3 20l1.2-5a8.3 8.3 0 1 1 16.3-3.3Z" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M9 8.3c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.3.1.5-.1.7l-.5.6c-.2.2-.2.4-.1.6.5.9 1.2 1.6 2.1 2.1.2.1.4.1.6-.1l.7-.7c.2-.2.4-.2.7-.1l1.5.7c.3.1.4.3.4.6v.5c0 .3-.1.6-.5.8-.5.3-1.3.4-2.2.1-1-.3-2.3-1.1-3.5-2.3-1.1-1.1-1.9-2.5-2.2-3.4-.3-.8-.2-1.7.1-2.1Z" fill="currentColor"/></svg>;
}

function SocialLinks() {
  const links = [
    { kind: "youtube" as const, href: "https://www.youtube.com/@shahtimesnews", label: "YouTube" },
    { kind: "facebook" as const, href: "https://www.facebook.com/share/1ALkKRmNez/", label: "Facebook" },
    { kind: "instagram" as const, href: "https://www.instagram.com/shahtimesnews", label: "Instagram" },
    { kind: "whatsapp" as const, href: "https://whatsapp.com/channel/0029Va5Y585Fsn0kJrLmbu15", label: "WhatsApp Channel" },
  ];
  return <div className="social-links">{links.map((item) => (
    <a key={item.kind} className={`social social-${item.kind}`} href={item.href} target="_blank" rel="noreferrer" aria-label={item.label} title={item.label}>
      <SocialMark kind={item.kind} />
    </a>
  ))}</div>;
}

function LanguageSelector() {
  const [language, setLanguage] = useState("hi");

  useEffect(() => {
    const match = document.cookie.match(/(?:^|; )googtrans=\/hi\/([^;]+)/);
    const initialLanguage = match?.[1];
    const timer = initialLanguage && LANGUAGE_OPTIONS.some((item) => item.code === initialLanguage)
      ? window.setTimeout(() => setLanguage(initialLanguage), 0)
      : null;
    installGoogleTranslate();
    return () => { if (timer !== null) window.clearTimeout(timer); };
  }, []);

  function changeLanguage(code: string) {
    setLanguage(code);
    if (code === "hi") {
      document.cookie = "googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
      document.cookie = "googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=" + window.location.hostname;
      window.location.reload();
      return;
    }

    document.cookie = `googtrans=/hi/${code};path=/`;
    document.cookie = `googtrans=/hi/${code};path=/;domain=${window.location.hostname}`;
    const combo = document.querySelector<HTMLSelectElement>(".goog-te-combo");
    if (combo) {
      combo.value = code;
      combo.dispatchEvent(new Event("change", { bubbles: true }));
    } else {
      installGoogleTranslate();
      window.setTimeout(() => {
        const loadedCombo = document.querySelector<HTMLSelectElement>(".goog-te-combo");
        if (loadedCombo) {
          loadedCombo.value = code;
          loadedCombo.dispatchEvent(new Event("change", { bubbles: true }));
        } else {
          window.location.reload();
        }
      }, 700);
    }
  }

  return (
    <div className="language-selector">
      <Globe size={14} />
      <select aria-label="भाषा चुनें" value={language} onChange={(event) => changeLanguage(event.target.value)}>
        {LANGUAGE_OPTIONS.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
      </select>
      <div id="google_translate_element" className="google-translate-hidden" aria-hidden="true" />
    </div>
  );
}

export function SiteHeader({ categories = [], tags = [] }: SiteHeaderProps) {
  const [fontSize, setFontSize] = useState(1);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const dateText = useMemo(() => new Intl.DateTimeFormat("hi-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata"
  }).format(new Date()), []);

  const mainNav = useMemo(() => {
    const priority = [/अंतरराष्ट्र|अंतरराष्ट्रीय/i, /अपराध/i, /खेल/i];
    return priority.flatMap((pattern) => {
      const item = categories.find((category) => pattern.test(category.name));
      return item ? [{ href: `/category/${encodeURIComponent(item.slug)}`, label: item.name }] : [];
    });
  }, [categories]);
  const navTags = useMemo(() => {
    const categoryNames = new Set(mainNav.map((item) => slugifyCategory(item.label)));
    return tags.filter((tag) =>
      !isEditorialReservedTag(tag) && !categoryNames.has(slugifyCategory(tag))
    );
  }, [tags, mainNav]);

  useEffect(() => {
    const term = searchTerm.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      try {
        const response = await fetch(`/api/public/search?q=${encodeURIComponent(term)}`, {
          cache: "default",
          signal: controller.signal,
        });
        const payload = await response.json();
        if (response.ok) setResults(Array.isArray(payload.items) ? payload.items : []);
        else setResults([]);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.warn("Website search failed:", error);
        }
      } finally {
        if (!controller.signal.aborted) setSearchLoading(false);
      }
    }, 350);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchTerm]);

  function changeFont(delta: number) {
    const next = Math.min(1.16, Math.max(.9, Number((fontSize + delta).toFixed(2))));
    setFontSize(next);
    document.documentElement.style.setProperty("--reader-scale", String(next));
  }

  return (
    <>
      <div className="utility-bar">
        <div className="site-container utility-inner">
          <div className="utility-meta">
            <span><CalendarDays size={15} /> {dateText}</span>
            <i />
            <span className="utility-location"><MapPin size={16} /> मुजफ्फरनगर, उत्तर प्रदेश</span>
            <i />
            <span className="weather-meta"><CloudSun size={17} /> शाह टाइम्स</span>
          </div>
          <div className="utility-actions">
            <span className="follow-label">हमें फॉलो करें:</span>
            <SocialLinks />
            <i />
            <LanguageSelector />
            <span className="font-controls" aria-label="अक्षरों का आकार बदलें">
              <button onClick={() => changeFont(-.04)} aria-label="अक्षर छोटे करें">A-</button>
              <button onClick={() => changeFont(0)} aria-label="अक्षर सामान्य करें">A</button>
              <button onClick={() => changeFont(.04)} aria-label="अक्षर बड़े करें">A+</button>
            </span>
          </div>
        </div>
      </div>

      <header className="masthead">
        <img className="masthead-art" src="/images/header-decoration.webp" alt="" aria-hidden="true" />
        <div className="site-container masthead-inner">
          <button className="mobile-menu-button" onClick={() => setMobileOpen((v) => !v)} aria-label={mobileOpen ? "मेन्यू बंद करें" : "मेन्यू खोलें"}>
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <Link href="/" className="brand-logo" aria-label="शाह टाइम्स होम">
            <img src="/images/shah-times-logo.webp" alt="शाह टाइम्स — सच छुपाता नहीं, छापता है" />
          </Link>
        </div>
      </header>

      <nav className={`main-navigation ${mobileOpen ? "is-open" : ""}`} aria-label="मुख्य नेविगेशन">
        <div className="site-container nav-inner">
          <Link href="/" className="home-nav" aria-label="होम" onClick={() => setMobileOpen(false)}><Home size={22} fill="currentColor" strokeWidth={2.3} /></Link>
          {mainNav.map((item) => (
            <Link href={item.href} key={item.href} onClick={() => setMobileOpen(false)}>{item.label}</Link>
          ))}
          {navTags.map((tag) => (
            <Link className="nav-tag" href={tagHref(tag)} key={tag} onClick={() => setMobileOpen(false)}>#{tag}</Link>
          ))}
          <Link href="/epaper" className="nav-special" onClick={() => setMobileOpen(false)}><Newspaper size={16} /> ई-पेपर</Link>
          <Link href="/#videos" className="nav-special" onClick={() => setMobileOpen(false)}><PlayCircle size={16} /> वीडियो</Link>
          <Link href="/#shorts" className="nav-special" onClick={() => setMobileOpen(false)}>शॉर्ट्स</Link>
          <button className="nav-search" aria-label="खबर खोजें" onClick={() => setSearchOpen((v) => !v)}><Search size={20} /></button>
        </div>
      </nav>

      {searchOpen && (
        <div className="search-panel">
          <div className="site-container search-panel-inner">
            <div className="search-input-wrap">
              <Search size={18} />
              <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="खबर खोजें — शीर्षक, विषय या टैग..." autoFocus />
              <button onClick={() => { setSearchOpen(false); setSearchTerm(""); setResults([]); }} aria-label="खोज बंद करें"><X size={18} /></button>
            </div>
            {searchTerm.trim().length >= 2 && (
              <div className="search-results">
                {searchLoading ? <p>खबरें खोजी जा रही हैं...</p> : results.length ? results.map((story) => (
                  <Link href={`/news/${encodeURIComponent(story.slug)}`} key={story.id} onClick={() => setSearchOpen(false)}>
                    <span><small>{story.category}</small>{story.title}</span><ArrowUpRight size={14} />
                  </Link>
                )) : <p>इस शब्द से कोई प्रकाशित खबर नहीं मिली।</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export function LiveTicker({ items = [] }: { items?: TickerItem[] }) {
  const tickerItems = items.length
    ? items.slice(0, 8)
    : [{ id: "empty", text: "शाह टाइम्स की ताज़ा खबरों के लिए जुड़े रहें।" }];
  const repeated = [...tickerItems, ...tickerItems];
  return (
    <div className="ticker-wrap">
      <div className="site-container ticker-inner">
        <div className="live-pill"><span /> लाइव खबरें</div>
        <div className="ticker-label">ताज़ा अपडेट <b>›</b></div>
        <div className="ticker-window"><div className="ticker-track">
          {repeated.map((item, index) => (
            <span key={`${item.id}-${index}`}>
              {item.href ? <Link href={item.href}>{item.text}</Link> : item.text}
              <i>●</i>
            </span>
          ))}
        </div></div>
      </div>
    </div>
  );
}

export function SiteFooter({ categories = [] }: SiteHeaderProps) {
  return (
    <footer className="site-footer">
      <div className="site-container footer-grid">
        <div className="footer-brand"><img src="/images/shah-times-logo.webp" alt="शाह टाइम्स" /><p>सच छुपाता नहीं, छापता है।<br />क्योंकि छिपता नहीं सच।</p></div>
        <div><h3>शाह टाइम्स</h3><Link href="/">होम पेज</Link><Link href="/epaper">ई-पेपर</Link><Link href="/#videos">वीडियो रिपोर्ट</Link><Link href="/#shorts">वीडियो शॉर्ट्स</Link></div>
        <div><h3>मुख्य श्रेणियां</h3>{categories.slice(0, 8).map((item) => <Link key={item.id} href={`/category/${encodeURIComponent(item.slug)}`}>{item.name}</Link>)}</div>
        <div><h3>हमसे जुड़ें</h3><p>आपकी खबर, आपका सुझाव — हमें लिखें।</p><SocialLinks /><b className="footer-motto">निष्पक्ष खबर • विश्वसनीय आवाज़</b></div>
      </div>
      <div className="copyright"><div className="site-container"><span>© {new Date().getFullYear()} शाह टाइम्स. सर्वाधिकार सुरक्षित।</span><span>सच छुपाता नहीं, छापता है।</span></div></div>
    </footer>
  );
}
