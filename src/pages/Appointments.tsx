import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import AppointmentSettings from "@/components/appointments/AppointmentSettings";
import AppointmentManager from "@/components/appointments/AppointmentManager";
import CardExLogo from "@/assets/Card-Ex-Logo-sparkle.webp";
import SignOutButton from "@/components/auth/SignOutButton";

export default function Appointments() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const cardsQuery = useQuery({
    queryKey: ["appointment-cards", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from("cards").select("id, title, slug")
        .eq("user_id", user!.id).order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });
  const cards = cardsQuery.data ?? [];
  const requestedCard = params.get("card");
  const selectedCard = cards.find(card => card.id === requestedCard)
    ?? (cards.length === 1 ? cards[0] : undefined);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 bg-card/30 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center overflow-hidden">
                <img src={CardExLogo} alt="Card-Ex" className="h-full w-full object-contain" />
              </div>
              <span className="text-xl font-bold">Appointments</span>
            </div>
          </div>
          <SignOutButton />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-3xl space-y-6">
        {cardsQuery.isPending ? <p>Loading your cards…</p> : cardsQuery.isError ? (
          <div><p role="alert">Unable to load your cards.</p><Button onClick={() => cardsQuery.refetch()}>Try again</Button></div>
        ) : cards.length === 0 ? <p>Create a card to set booking hours.</p> : (
          <div className="space-y-4">
            <label className="block font-medium" htmlFor="booking-card">Booking hours for</label>
            <Select value={selectedCard?.id ?? ""} onValueChange={card => setParams(previous => {
              previous.set("card", card);
              return previous;
            })}>
              <SelectTrigger id="booking-card"><SelectValue placeholder="Choose a card" /></SelectTrigger>
              <SelectContent>{cards.map(card => (
                <SelectItem key={card.id} value={card.id}>{card.title || card.slug} — {card.slug}</SelectItem>
              ))}</SelectContent>
            </Select>
            {selectedCard ? <AppointmentSettings key={selectedCard.id} cardId={selectedCard.id} />
              : <p>Choose the card whose booking hours you want to change.</p>}
          </div>
        )}
        <AppointmentManager />
      </main>
    </div>
  );
}
