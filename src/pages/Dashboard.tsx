import { useEffect, useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { setHomeScreenIdentity } from "@/lib/homeScreenIdentity";
import AddToHomeScreenButton from "@/components/AddToHomeScreenButton";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import SignOutButton from "@/components/auth/SignOutButton";
import AdminButton from "@/components/AdminButton";
import { CreditCard, Palette, ListTree, AlertTriangle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import type { Tables } from "@/integrations/supabase/types";
import CardExLogo from "@/assets/Card-Ex-Logo-sparkle.webp";
import LoadingAnimation from "@/components/LoadingAnimation";
import deepSearchBackdrop from "@/assets/tiles/tile-deep-search.jpg";
import presentationsBackdrop from "@/assets/dashboard/presentations-boardroom.webp.asset.json";
import superAdminBackdrop from "@/assets/dashboard/super-admin-control-room.webp.asset.json";
import eagleImg from "@/assets/disc/eagle.jpg";
import roosterImg from "@/assets/disc/rooster.jpg";
import carabaoImg from "@/assets/disc/carabao.jpg";
import tarsierImg from "@/assets/disc/tarsier.jpg";

const discAnimalImages: Record<string, string> = {
  D: eagleImg, I: roosterImg, S: carabaoImg, C: tarsierImg,
};
const discLabels: Record<string, string> = {
  D: "Dominant (Eagle)", I: "Influential (Rooster)", S: "Steady (Carabao)", C: "Conscientious (Tarsier)",
};
import { discResults } from "@/data/discResults";
import { loveLanguageResults } from "@/data/loveLanguageResults";
import ShareCardDialog from "@/components/ShareCardDialog";
import { NewCardDialog } from "@/components/templates/NewCardDialog";
import { AdminTemplateManager } from "@/components/templates/AdminTemplateManager";
import { MyTemplatesManager } from "@/components/templates/MyTemplatesManager";
import { DuplicateCardDialog } from "@/components/DuplicateCardDialog";
import { useAuth } from "@/contexts/AuthContext";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { TodaySummary } from "@/components/dashboard/TodaySummary";
import { Pencil, Upload, Copy as CopyIcon, QrCode, Share2, FilePlus2, Plus } from "lucide-react";


import { DashboardCardTile } from "@/components/dashboard/DashboardCardTile";
import { MobileBottomNav } from "@/components/dashboard/MobileBottomNav";
import { DashboardDock } from "@/components/dashboard/DashboardDock";

import { ReferralsFeed } from "@/components/dashboard/ReferralsFeed";
import { DashboardOrb } from "@/components/dashboard/DashboardOrb";
import { AnimatedStatsCards } from "@/components/dashboard/AnimatedStatsCards";
import { MotivationalQuote } from "@/components/dashboard/MotivationalQuote";
import { FreeAccessBanner } from "@/components/dashboard/FreeAccessBanner";
import { hasCardAccess } from "@/lib/freeAccess";
import { Presentation as PresentationIcon, Crown, ChevronRight } from "lucide-react";
import { DashboardQuadrantTiles } from "@/components/dashboard/DashboardQuadrantTiles";
import { GlobalItemsOverview } from "@/components/dashboard/GlobalItemsOverview";
import { ExecutiveCockpit } from "@/components/dashboard/ExecutiveCockpit";
import { GlobalSearch } from "@/components/dashboard/GlobalSearch";
import { ProgressTracker } from "@/components/dashboard/ProgressTracker";
import { ReferralEarningsBadge } from "@/components/referral/ReferralEarningsBadge";
import { PendingReferralCommissions } from "@/components/referral/PendingReferralCommissions";
import AmbientThemeBackground from "@/components/ambient/AmbientThemeBackground";
import { resolveDashboardAmbientTheme } from "@/lib/ambientThemes";

type CardData = Tables<"cards">;

export default function Dashboard() {
  const navigate = useNavigate();
  const { isAdmin, isSuperAdmin } = useAuth();
  const [searchParams] = useSearchParams();
  useEffect(() => {
    setHomeScreenIdentity("Card-Ex Dashboard", "Card-Ex", "/dashboard");
  }, []);
  const viewAsUserId = isAdmin ? searchParams.get("viewAs") : null;

  const [cards, setCards] = useState<CardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [cardsError, setCardsError] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [cardViewsMap, setCardViewsMap] = useState<Record<string, number>>({});
  const [referralsExpanded, setReferralsExpanded] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [impersonatedEmail, setImpersonatedEmail] = useState<string | null>(null);

  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [selectedCardForDuplicate, setSelectedCardForDuplicate] = useState<CardData | null>(null);
  const [newCardDialogOpen, setNewCardDialogOpen] = useState(false);
  const [templateManagerOpen, setTemplateManagerOpen] = useState(false);
  const [myTemplatesOpen, setMyTemplatesOpen] = useState(false);

  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renameTargetCard, setRenameTargetCard] = useState<CardData | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);


  useEffect(() => {
    loadProfile();
    loadCards();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewAsUserId]);

  // Refresh cards when user returns to dashboard (e.g. after retaking DISC / Love Language test)
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") loadCards();
    };
    window.addEventListener("focus", loadCards);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", loadCards);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const loadProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const targetId = viewAsUserId || user?.id;
    if (targetId) {
      const { data } = await supabase.from("profiles").select("*").eq("id", targetId).single();
      setProfile(data);
      if (viewAsUserId) {
        setImpersonatedEmail((data as any)?.full_name || viewAsUserId.slice(0, 8));
      } else {
        setImpersonatedEmail(null);
      }
    }
  };

  const loadCards = async () => {
    setLoading(true);
    setCardsError(false);
    try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    // A failed verification request is not evidence that the session ended.
    // Preserve local credentials and use the existing Retry state for outages.
    const invalidSession = userError && userError.name !== "AuthRetryableFetchError" && (
      userError.status === 401 || userError.status === 403 ||
      userError.name === "AuthSessionMissingError" ||
      userError.code === "session_not_found" || userError.code === "session_expired"
    );
    if (userError && !invalidSession) {
      setCardsError(true);
      return;
    }
    if (userError || !user) {
      await supabase.auth.signOut({ scope: "local" });
      window.location.replace(`/auth?redirect=${encodeURIComponent("/dashboard")}`);
      return;
    }
    const targetId = viewAsUserId || user.id;
    if (targetId) {
      try {
      const { data, error } = await supabase
        .from("cards")
        .select("*")
        .eq("user_id", targetId)
        .order("created_at", { ascending: false });
      if (error) {
        console.error(error);
        setCardsError(true);
        toast.error("Failed to load cards");
      } else {
        setCards(data || []);
        // Fetch real views from analytics_daily per card
        const cardIds = (data || []).map((c) => c.id);
        if (cardIds.length > 0) {
          supabase
            .from("analytics_daily")
            .select("card_id, views")
            .in("card_id", cardIds)
            .then(({ data: rows }) => {
              const map: Record<string, number> = {};
              (rows || []).forEach((r) => {
                map[r.card_id] = (map[r.card_id] || 0) + (r.views || 0);
              });
              setCardViewsMap(map);
            });
        }
      }
      } catch (err) {
        console.error(err);
        setCardsError(true);
        toast.error("Failed to load cards");
      }
    }
    } catch (err) {
      console.error(err);
      setCardsError(true);
    } finally {
      setLoading(false);
    }
  };

  const openShareDialog = (cardId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedCardId(cardId);
    setShareDialogOpen(true);
  };

  const openDuplicateDialog = (card: CardData, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedCardForDuplicate(card);
  };

  const handleDeleteCard = async (card: CardData, e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmed = window.confirm(`Delete "${card.full_name || "Untitled Card"}"? This cannot be undone.`);
    if (!confirmed) return;
    try {
      const { error } = await supabase.from("cards").delete().eq("id", card.id);
      if (error) { toast.error("Failed to delete card"); return; }
      toast.success("Card deleted");
      setCards((prev) => prev.filter((c) => c.id !== card.id));
    } catch { toast.error("Failed to delete card"); }
  };

  const openRenameDialog = (card: CardData, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenameTargetCard(card);
    setRenameValue(card.full_name || "Untitled Card");
    setRenameDialogOpen(true);
  };

  const handleTogglePublish = async (card: CardData, e: React.MouseEvent) => {
    e.stopPropagation();
    const willPublish = !card.is_published;

    if (willPublish && !isAdmin) {
      if (!hasCardAccess(card as any)) {
        toast.info("Activate this card to publish it.", {
          description: "You'll be redirected to choose a plan and pay.",
        });
        navigate(`/billing/${card.id}`);
        return;
      }
      const otherPublished = cards.find((c) => c.id !== card.id && c.is_published);
      if (otherPublished) {
        toast.error("You can only publish one card. Unpublish your other card first.");
        return;
      }
    }

    try {
      const { error } = await supabase
        .from("cards")
        .update({ is_published: willPublish })
        .eq("id", card.id);
      if (error) {
        toast.error(willPublish ? "Failed to publish card" : "Failed to unpublish card");
        return;
      }
      toast.success(willPublish ? "Card published 🎉" : "Card unpublished");
      setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, is_published: willPublish } : c)));
    } catch {
      toast.error("Something went wrong");
    }
  };

  const handleRenameSave = async () => {
    if (!renameTargetCard) return;
    const trimmedName = renameValue.trim();
    if (!trimmedName) { toast.error("Card name cannot be empty."); return; }
    if (trimmedName === (renameTargetCard.full_name || "Untitled Card")) { setRenameDialogOpen(false); return; }
    try {
      setRenameSaving(true);
      const { error } = await supabase.from("cards").update({ full_name: trimmedName }).eq("id", renameTargetCard.id);
      if (error) { toast.error("Failed to save changes"); return; }
      toast.success("Card name updated");
      setCards((prev) => prev.map((c) => (c.id === renameTargetCard.id ? { ...c, full_name: trimmedName } : c)));
      setRenameDialogOpen(false);
      setRenameTargetCard(null);
    } catch { toast.error("Failed to save changes"); }
    finally { setRenameSaving(false); }
  };

  const handleRenameDialogOpenChange = (open: boolean) => {
    setRenameDialogOpen(open);
    if (!open) { setRenameTargetCard(null); setRenameValue(""); setRenameSaving(false); }
  };

  // The user's main card: prefer a published card, otherwise the oldest one.
  const primaryCard = useMemo(() => {
    if (cards.length === 0) return null;
    const byOldest = [...cards].sort(
      (a, b) => new Date(a.created_at || "").getTime() - new Date(b.created_at || "").getTime()
    );
    return byOldest.find((c) => c.is_published) || byOldest[0];
  }, [cards]);

  const dashboardAmbientTheme = useMemo(() => resolveDashboardAmbientTheme(cards), [cards]);

  const handleQuickShare = () => {
    if (primaryCard) {
      setSelectedCardId(primaryCard.id);
      setShareDialogOpen(true);
    }
  };


  const filteredAndSortedCards = useMemo(() => {
    const list = [...cards];
    list.sort((a, b) => new Date(b.created_at || "").getTime() - new Date(a.created_at || "").getTime());
    return list;
  }, [cards]);

  const discType = useMemo(() => {
    let best: { type: string; takenAt: number } | null = null;
    for (const card of cards) {
      const dr = card.disc_result as any;
      if (dr?.type && discAnimalImages[dr.type]) {
        const takenAt = dr.taken_at ? new Date(dr.taken_at).getTime() : 0;
        if (!best || takenAt > best.takenAt) best = { type: dr.type as string, takenAt };
      }
    }
    return best?.type ?? null;
  }, [cards]);

  const loveLanguageType = useMemo(() => {
    let best: { type: string; takenAt: number } | null = null;
    for (const card of cards) {
      const lr = card.love_language_result as any;
      if (lr?.type) {
        const takenAt = lr.taken_at ? new Date(lr.taken_at).getTime() : 0;
        if (!best || takenAt > best.takenAt) best = { type: lr.type as string, takenAt };
      }
    }
    return best?.type ?? null;
  }, [cards]);

  return (
    <div
      className={`min-h-screen bg-background overflow-x-hidden max-w-[100vw] pb-20 sm:pb-0 ${dashboardAmbientTheme !== "classic" ? "dashboard-ambient" : ""}`}
      data-dashboard-ambient-theme={dashboardAmbientTheme}
    >
      <AmbientThemeBackground theme={dashboardAmbientTheme} />
      {viewAsUserId && (
        <div className="sticky top-0 z-50 bg-amber-500 text-black px-4 py-2 text-sm font-medium flex items-center justify-between gap-3">
          <span className="truncate">
            👁️ Viewing dashboard as <strong>{impersonatedEmail || viewAsUserId}</strong> (Super Admin impersonation — read-only context, your actions still apply to this account)
          </span>
          <Button
            size="sm"
            variant="outline"
            className="bg-black text-amber-400 border-black hover:bg-black/90"
            onClick={() => navigate("/admin/cards")}
          >
            Exit
          </Button>
        </div>
      )}
      {/* Header - minimal */}
      <header className="sticky top-0 z-40 border-b border-border/20 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <img src={CardExLogo} alt="Card-Ex" className="h-8 w-8 object-contain" />
            <span className="text-lg font-bold tracking-tight">Card-Ex</span>
          </div>
          <div className="flex items-center gap-1">
            {discType && (() => {
              const result = discResults.find(r => r.type === discType);
              return result ? (
                <Popover>
                  <PopoverTrigger asChild>
                    <img
                      src={discAnimalImages[discType]}
                      alt={discLabels[discType]}
                      className="h-7 w-7 rounded-full object-cover border-2 border-primary/50 cursor-pointer hover:scale-110 transition-transform"
                    />
                  </PopoverTrigger>
                  <PopoverContent side="bottom" align="end" className="w-72 p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <img src={discAnimalImages[discType]} alt={result.animalName} className="h-12 w-12 rounded-full object-cover border-2 border-primary/30" />
                      <div>
                        <p className="font-semibold text-sm">{result.englishTitle}</p>
                        <p className="text-xs text-muted-foreground">{result.animalName} {result.emoji}</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">{result.englishDescription}</p>
                    <div className="mb-2">
                      <p className="text-xs font-medium mb-1">Strengths</p>
                      <ul className="text-xs text-muted-foreground space-y-0.5">
                        {result.strengths.english.slice(0, 3).map((s, i) => (
                          <li key={i} className="flex items-start gap-1"><span className="text-primary">•</span>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-medium mb-1">Growth Tips</p>
                      <ul className="text-xs text-muted-foreground space-y-0.5">
                        {result.growthTips.english.slice(0, 3).map((t, i) => (
                          <li key={i} className="flex items-start gap-1"><span className="text-accent-foreground">•</span>{t}</li>
                        ))}
                      </ul>
                    </div>
                  </PopoverContent>
                </Popover>
              ) : null;
            })()}
            {loveLanguageType && (() => {
              const result = loveLanguageResults.find(r => r.type === loveLanguageType);
              return result ? (
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      aria-label={result.englishTitle}
                      className="h-7 w-7 rounded-full border-2 border-primary/50 bg-primary/10 flex items-center justify-center text-base cursor-pointer hover:scale-110 transition-transform"
                    >
                      <span aria-hidden>{result.emoji}</span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent side="bottom" align="end" className="w-72 p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-12 w-12 rounded-full border-2 border-primary/30 bg-primary/10 flex items-center justify-center text-2xl">
                        {result.emoji}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{result.englishTitle}</p>
                        <p className="text-xs text-muted-foreground">{result.tagalogTitle}</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">{result.englishDescription}</p>
                    <div className="mb-2">
                      <p className="text-xs font-medium mb-1">How to Love</p>
                      <ul className="text-xs text-muted-foreground space-y-0.5">
                        {result.howToLove.english.slice(0, 3).map((s, i) => (
                          <li key={i} className="flex items-start gap-1"><span className="text-primary">•</span>{s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-medium mb-1">Examples</p>
                      <ul className="text-xs text-muted-foreground space-y-0.5">
                        {result.examples.english.slice(0, 3).map((t, i) => (
                          <li key={i} className="flex items-start gap-1"><span className="text-accent-foreground">•</span>{t}</li>
                        ))}
                      </ul>
                    </div>
                  </PopoverContent>
                </Popover>
              ) : null;
            })()}
            {isAdmin ? (
              <Button onClick={() => setTemplateManagerOpen(true)} variant="ghost" size="icon" className="h-8 w-8" title="Manage Templates" aria-label="Manage Templates">
                <Palette className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button onClick={() => setMyTemplatesOpen(true)} variant="ghost" size="icon" className="h-8 w-8" title="My Templates" aria-label="My Templates">
                <Palette className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button
              onClick={() => navigate("/toc")}
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="Table of Contents"
              aria-label="Table of Contents"
            >
              <ListTree className="h-3.5 w-3.5" />
            </Button>
            <AdminButton />
            <NotificationBell />
            <SignOutButton />
          </div>
        </div>
      </header>

      {/* Desktop / Tablet dock nav */}
      <DashboardDock onOpenStats={() => setStatsOpen(true)} />

      {/* Sticky Deep Search — always visible while scrolling */}
      <div className="sticky top-0 z-40 border-b border-amber-400/20">
        <div className="container relative mx-auto px-3 sm:px-4 py-2 sm:py-3">
          <div className="relative overflow-hidden rounded-2xl border border-amber-400/40 px-2.5 py-2 sm:px-4 sm:py-3 shadow-[0_6px_24px_-12px_rgba(212,175,55,0.5)]">
            {/* Search-themed background photo, fully visible through transparent overlays */}
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <img
                src={deepSearchBackdrop}
                alt=""
                loading="eager"
                width={1920}
                height={512}
                className="h-full w-full object-cover object-center"
              />
            </div>
            <div className="relative">
              <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5 bg-transparent">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="relative inline-flex h-2 w-2 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400/70" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
                  </span>
                  <span className="text-[11px] sm:text-sm font-semibold uppercase tracking-[0.16em] text-amber-300 truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    Deep Search
                  </span>
                </div>
                <span className="hidden md:inline text-[11px] text-amber-100 truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  Locator · Videos · Resources · Gallery · Tools
                </span>
              </div>
              <GlobalSearch />
            </div>
          </div>
        </div>
      </div>

      <main className="container relative z-10 mx-auto space-y-4 overflow-hidden px-4 py-3 sm:space-y-8 sm:py-6">
        <FreeAccessBanner card={primaryCard as any} />

        <ExecutiveCockpit
          profile={profile}
          cards={cards}
          primaryCard={primaryCard}
          primaryCardViews={primaryCard ? (cardViewsMap[primaryCard.id] ?? primaryCard.views_count ?? 0) : 0}
          onShare={openShareDialog}
          onCreateCard={() => setNewCardDialogOpen(true)}
          loading={loading}
          error={cardsError}
        />

        <section aria-labelledby="command-center-heading" className="space-y-3">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Command center</p>
              <h2 id="command-center-heading" className="mt-1 text-xl font-bold tracking-tight text-foreground sm:text-2xl">Everything within reach</h2>
            </div>
            <span className="hidden rounded-full border border-primary/25 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary sm:block">5 tools</span>
          </div>
          <DashboardQuadrantTiles />
        </section>

        <section aria-labelledby="daily-briefing-heading" className="space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Daily briefing</p>
            <h2 id="daily-briefing-heading" className="mt-1 text-xl font-bold tracking-tight text-foreground sm:text-2xl">A clear next step</h2>
          </div>
          <MotivationalQuote />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center rounded-2xl border border-primary/20 bg-card/40 p-2">
              <AddToHomeScreenButton label="Install Card-Ex" variant="outline" />
            </div>
            <TodaySummary cards={cards} />
          </div>
        </section>

        <section aria-labelledby="member-tools-heading" className="space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Member tools</p>
            <h2 id="member-tools-heading" className="mt-1 text-xl font-bold tracking-tight text-foreground sm:text-2xl">Learn and manage</h2>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <button
              type="button"
              onClick={() => navigate("/dashboard/presentations")}
              className={`relative flex min-h-[88px] w-full items-center gap-4 overflow-hidden rounded-2xl border border-primary/30 bg-card p-4 text-left transition-colors hover:border-primary/60 ${!isSuperAdmin ? "lg:col-span-2" : ""}`}
            >
              <img
                src={presentationsBackdrop.url}
                alt=""
                aria-hidden="true"
                width={1536}
                height={384}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
              />
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-background/95 via-background/80 to-background/25" />
              <span aria-hidden className="guilloche-rosette -right-8 top-1/2 w-36 -translate-y-1/2" style={{ ["--guilloche-strength" as string]: 0.11 }} />
              <PresentationIcon className="relative h-8 w-8 shrink-0 text-primary" />
              <span className="relative min-w-0 flex-1">
                <span className="block text-lg font-semibold text-foreground">Presentations</span>
                <span className="block text-sm text-muted-foreground">View slides right here, one at a time</span>
              </span>
              <ChevronRight className="relative h-6 w-6 shrink-0 text-primary" />
            </button>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => navigate("/superadmin")}
                className="relative flex min-h-[88px] w-full items-center gap-4 overflow-hidden rounded-2xl border border-primary/50 bg-card p-4 text-left transition-colors hover:border-primary/70"
              >
                <img
                  src={superAdminBackdrop.url}
                  alt=""
                  aria-hidden="true"
                  width={1536}
                  height={384}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                />
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-background/95 via-background/80 to-background/25" />
                <Crown className="relative h-8 w-8 shrink-0 text-primary" />
                <span className="relative min-w-0 flex-1">
                  <span className="block text-lg font-semibold text-foreground">Super Admin</span>
                  <span className="block text-sm text-muted-foreground">Users, GCash payments, AI training and system controls</span>
                </span>
                <ChevronRight className="relative h-6 w-6 shrink-0 text-primary" />
              </button>
            )}
          </div>
        </section>

        {isSuperAdmin && <GlobalItemsOverview />}

        <Button variant="outline" className="min-h-12 w-full justify-between gap-3 border-primary/35" onClick={() => navigate("/dashboard/layout-templates")}>
          <span className="flex items-center gap-3"><Palette className="h-5 w-5 text-primary" />Global Layout Templates</span>
          <ChevronRight className="h-5 w-5 shrink-0" />
        </Button>

        {!loading && profile?.id && (
          <section aria-label="Referral commissions" className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <PendingReferralCommissions />
              <button
                type="button"
                onClick={() => setReferralsExpanded((v) => !v)}
                className="w-full rounded-2xl text-left transition-transform hover:scale-[1.005] active:scale-[0.995] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                aria-expanded={referralsExpanded}
                aria-controls="referrals-feed-panel"
              >
                <ReferralEarningsBadge userId={profile.id} variant="dashboard" />
              </button>
            </div>
            <p className="px-2 text-xs text-muted-foreground">
              {referralsExpanded ? "Tap paid-out card to hide referrals ▲" : "Tap paid-out card to view your referrals ▼"}
            </p>
            {referralsExpanded && (
              <div id="referrals-feed-panel">
                <ReferralsFeed />
              </div>
            )}
          </section>
        )}

        <section aria-labelledby="your-cards-heading" className="space-y-4">
          <div className="flex flex-col gap-3 xs:flex-row xs:items-end xs:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Card fleet</p>
              <h2 id="your-cards-heading" className="mt-1 text-xl font-bold tracking-tight text-foreground sm:text-2xl">Your Cards</h2>
              <p className="mt-1 text-sm text-muted-foreground">Manage every card from one place.</p>
            </div>
            <Button onClick={() => setNewCardDialogOpen(true)} className="h-11 w-full gap-2 rounded-xl xs:w-auto">
              <Plus className="h-5 w-5" aria-hidden />
              New Card
            </Button>
          </div>

          {loading ? (
            <LoadingAnimation />
          ) : cardsError ? (
            <Card className="border-primary/30 bg-card/60">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                  <AlertTriangle className="h-8 w-8 text-primary/70" />
                </div>
                <h3 className="mb-2 text-lg font-bold">We couldn't load your cards</h3>
                <p className="mb-6 max-w-xs text-sm text-muted-foreground">
                  Something went wrong while connecting. Check your internet connection and try again — your cards are safe.
                </p>
                <Button onClick={loadCards} className="h-12 gap-2 rounded-xl px-8 text-base font-semibold">
                  <RefreshCw className="h-5 w-5" />
                  Retry
                </Button>
              </CardContent>
            </Card>
          ) : cards.length === 0 ? (
            <Card className="border-dashed border-primary/30 bg-card/50">
              <CardContent className="flex flex-col items-center justify-center py-16">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                  <CreditCard className="h-8 w-8 text-primary/60" />
                </div>
                <h3 className="mb-2 text-lg font-bold">No cards yet</h3>
                <p className="mb-6 max-w-xs text-center text-sm text-muted-foreground">
                  Create your first digital business card and start networking smarter.
                </p>
                <Button onClick={() => setNewCardDialogOpen(true)} className="h-12 gap-2 rounded-xl px-8 text-base font-semibold">
                  Create Your First Card
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredAndSortedCards.map((card) => (
                <DashboardCardTile
                  key={card.id}
                  card={card}
                  analyticsViews={cardViewsMap[card.id] ?? null}
                  onShare={openShareDialog}
                  onDuplicate={openDuplicateDialog}
                  onDelete={handleDeleteCard}
                  onRename={openRenameDialog}
                  onTogglePublish={handleTogglePublish}
                />
              ))}
            </div>
          )}
        </section>

        {!loading && cards.length > 0 && (
          <ProgressTracker cards={cards} profile={profile} cardViewsMap={cardViewsMap} />
        )}
      </main>

      {/* Dashboard floating action button — Quick Actions from anywhere */}
      <DashboardOrb
        label="Quick Actions"
        actions={[
          {
            id: "edit-profile",
            label: "Edit Profile",
            description: "Update your personal details",
            icon: Pencil,
            onSelect: () => navigate("/dashboard/profile"),
          },
          {
            id: "edit-card",
            label: "Upload Photos / Videos",
            description: "Open your card editor media",
            icon: Upload,
            disabled: !primaryCard,
            onSelect: () => primaryCard && navigate(`/cards/${primaryCard.id}/edit`),
          },
          {
            id: "create-template",
            label: "Create Template",
            description: "Start a new card or template",
            icon: FilePlus2,
            onSelect: () => setNewCardDialogOpen(true),
          },
          {
            id: "duplicate",
            label: "Duplicate Card",
            description: "Copy an existing card",
            icon: CopyIcon,
            disabled: !primaryCard,
            onSelect: () => {
              if (!primaryCard) return;
              setSelectedCardForDuplicate(primaryCard);
            },

          },
          {
            id: "qr",
            label: "Download QR / vCard",
            description: "Share your card offline",
            icon: QrCode,
            disabled: !primaryCard,
            onSelect: () => primaryCard && navigate(`/cards/${primaryCard.id}/edit?section=share`),
          },
          {
            id: "share",
            label: "Share Card",
            description: "Send your card link",
            icon: Share2,
            disabled: !primaryCard,
            onSelect: handleQuickShare,
          },
        ]}
      />


      {/* Mobile bottom navigation */}
      <MobileBottomNav />


      {/* Dialogs */}
      {selectedCardId && (
        <ShareCardDialog
          cardId={selectedCardId}
          allCardIds={selectedCardId === cards[0]?.id && cards.length > 1 ? cards.map(c => c.id) : undefined}
          open={shareDialogOpen}
          onOpenChange={setShareDialogOpen}
        />
      )}
      <Dialog open={statsOpen} onOpenChange={setStatsOpen}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>Your Stats</DialogTitle>
            <DialogDescription>Total views, published cards, leads and this week's activity.</DialogDescription>
          </DialogHeader>
          <AnimatedStatsCards cards={cards} />
        </DialogContent>
      </Dialog>
      <NewCardDialog open={newCardDialogOpen} onOpenChange={setNewCardDialogOpen} profileName={profile?.full_name} />

      <AdminTemplateManager open={templateManagerOpen} onOpenChange={setTemplateManagerOpen} />
      <MyTemplatesManager open={myTemplatesOpen} onOpenChange={setMyTemplatesOpen} />
      {selectedCardForDuplicate && (
        <DuplicateCardDialog
          card={selectedCardForDuplicate}
          open={!!selectedCardForDuplicate}
          onOpenChange={(open) => !open && setSelectedCardForDuplicate(null)}
          onDuplicated={loadCards}
        />
      )}
      <Dialog open={renameDialogOpen} onOpenChange={handleRenameDialogOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Card</DialogTitle>
            <DialogDescription>Change the display name. This does not affect the card URL.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input value={renameValue} onChange={(e) => setRenameValue(e.target.value)} placeholder="Enter new card name" autoFocus className="h-11 text-base" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => handleRenameDialogOpenChange(false)} disabled={renameSaving} className="h-11">Cancel</Button>
            <Button onClick={handleRenameSave} disabled={renameSaving} className="h-11">{renameSaving ? "Saving..." : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
