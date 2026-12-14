import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, BookOpen, Target } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useActiveCompany } from "@/contexts/ActiveCompanyContext";
import { businessBibleVerses } from "@/data/bibleVerses";
import { dailyQuotes } from "@/data/dailyQuotes";
import {
  useBibleWisdom,
  getCurrentSlot,
  getSlotIndex,
  getZonedDayOfYear,
} from "@/hooks/useBibleWisdom";
import { QuoteBackdrop } from "@/components/dashboard/QuoteBackdrop";
import { getQuoteBusinessAction } from "@/lib/quoteActions";
import quoteBg from "@/assets/tiles/tile-quote.jpg";
import scriptureBg from "@/assets/tiles/tile-scripture.jpg";

interface Quote {
  text: string;
  author: string;
  source_url: string | null;
  business_action: string | null;
}

const getSlot = getCurrentSlot;
const slotIndex = (_slot: unknown, d: Date = new Date()) => getSlotIndex(d);
const dayOfYear = getZonedDayOfYear;

const FALLBACK: Quote = {
  text: "The secret of getting ahead is getting started.",
  author: "Mark Twain",
  source_url: null,
  business_action: "Pick one task you have been avoiding and do the first small step right now.",
};

// Shared, quote-specific business-action generator (same behavior as the dashboard).
const getFallbackBusinessAction = getQuoteBusinessAction;

interface CardDailyQuoteProps {
  accentColor?: string;
}

/**
 * Compact, card-tuned variant of the dashboard MotivationalQuote.
 * Swipeable: slide 1 = daily quote, slide 2 = business Bible verse.
 * Rotates 3x per day (morning/afternoon/evening) across a 1,095-item pool.
 */
export default function CardDailyQuote({ accentColor }: CardDailyQuoteProps) {
  const { activeCompanyId } = useActiveCompany();
  const { current: wisdom } = useBibleWisdom();
  const [now, setNow] = useState(() => new Date());
  const [quotes, setQuotes] = useState<Quote[]>([]);

  useEffect(() => {
    const id = setInterval(() => {
      const next = new Date();
      setNow((prev) => (getSlot(prev) === getSlot(next) ? prev : next));
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!activeCompanyId) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("daily_quotes")
        .select("text, author, source_url, business_action")
        .eq("is_active", true)
        .eq("company_id", activeCompanyId)
        .order("sort_index", { ascending: true });
      if (!cancelled && !error && data && data.length > 0) {
        setQuotes(data as Quote[]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeCompanyId]);

  // Admin-curated quotes first, built-in library fills up to 1,095.
  const quotePool = useMemo<Quote[]>(() => {
    const seen = new Set<string>();
    const pool: Quote[] = [];
    for (const q of quotes) {
      const k = q.text.trim().toLowerCase();
      if (seen.has(k) || pool.length >= 1095) continue;
      seen.add(k);
      pool.push(q);
    }
    for (const q of dailyQuotes) {
      const k = q.text.trim().toLowerCase();
      if (seen.has(k) || pool.length >= 1095) continue;
      seen.add(k);
      pool.push({
        text: q.text,
        author: q.author,
        source_url: q.source_url ?? null,
        business_action: q.business_action ?? null,
      });
    }
    return pool;
  }, [quotes]);

  const quote = useMemo<Quote>(() => {
    if (quotePool.length === 0) return FALLBACK;
    const idx = (dayOfYear(now) * 3 + slotIndex(null, now)) % quotePool.length;
    return quotePool[idx];
  }, [now, quotePool]);

  const verse = useMemo(() => {
    const idx =
      (dayOfYear(now) * 3 + slotIndex(null, now)) % businessBibleVerses.length;
    return businessBibleVerses[idx];
  }, [now]);

  const [slide, setSlide] = useState(1);
  const touchStartX = useRef<number | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 40) return;
    setSlide((s) => (dx < 0 ? Math.min(1, s + 1) : Math.max(0, s - 1)));
  };

  const accent = accentColor || "hsl(var(--primary))";

  return (
    <div className="px-6 pt-3 pb-3">
      <div
        className="relative overflow-hidden rounded-2xl gold-pulse-lining border border-primary/20 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        aria-roledescription="carousel"
      >

        <div
          className="flex transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${slide * 100}%)` }}
        >
          {/* Slide 1 — Daily quote */}
          <div className="relative w-full shrink-0 overflow-hidden px-3 pb-8 pt-3 sm:px-5 sm:pt-4">
            <QuoteBackdrop src={quoteBg} objectPosition="right" />
              <div className="relative z-10 flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0" style={{ color: accent }} />
              <div className="min-w-0 flex-1">
                <p className="text-sm italic leading-relaxed text-foreground/90">
                  "{quote.text}"
                </p>
                <p className="mt-1 text-xs font-medium" style={{ color: accent, opacity: 0.85 }}>
                  — {quote.author}
                </p>
                <div className="mt-1.5 flex items-start gap-2">
                  <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <p className="text-xs leading-relaxed text-foreground/90">
                    <span className="font-semibold text-primary/90">Business action: </span>
                    {quote.business_action || getFallbackBusinessAction(quote.text)}
                  </p>
                </div>
                <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground/70">
                  Daily inspiration · Card-Ex
                </p>
              </div>
            </div>
          </div>

          {/* Slide 2 — Bible verse for business */}
          <div className="relative w-full shrink-0 overflow-hidden px-3 pb-8 pt-3 sm:px-5 sm:pt-4">
            <QuoteBackdrop src={scriptureBg} />
            <div className="relative z-10 flex items-start gap-2.5">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0" style={{ color: accent }} />
              <div className="min-w-0 flex-1">
                {wisdom?.title && (
                  <p className="mb-1 text-sm font-bold tracking-tight text-foreground">
                    {wisdom.title}
                  </p>
                )}
                <p className="text-sm italic leading-relaxed text-foreground/90">
                  "{wisdom ? wisdom.verse_text : verse.text}"
                </p>
                <p className="mt-1 text-xs font-medium" style={{ color: accent, opacity: 0.85 }}>
                  — {wisdom ? `${wisdom.reference}${wisdom.bible_translation ? ` (${wisdom.bible_translation})` : ""}` : verse.reference}
                </p>
                <div className="mt-1.5 flex items-start gap-2">
                  <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <p className="text-xs leading-relaxed text-foreground/90">
                    <span className="font-semibold text-primary/90">Business action: </span>
                    {wisdom
                      ? wisdom.business_principle
                      : "Apply this verse to one business decision today — then follow up with one prospect before the day ends."}
                  </p>
                </div>
                <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground/70">
                  Bible verse for business · Card-Ex
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Dots — overlaid on the card bottom so no extra row of height is added */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-center">
          {["Daily quote", "Bible verse for business"].map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setSlide(i)}
              aria-label={label}
              aria-current={slide === i}
              className="pointer-events-auto flex h-11 w-11 items-center justify-center"
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full border border-primary/40 transition-all duration-300"
                style={{
                  background: accent,
                  opacity: slide === i ? 1 : 0.35,
                  boxShadow:
                    slide === i
                      ? "0 0 8px 1px hsl(var(--primary) / 0.55), 0 0 2px hsl(var(--primary) / 0.9)"
                      : "none",
                  transform: slide === i ? "scale(1.15)" : "scale(1)",
                }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
