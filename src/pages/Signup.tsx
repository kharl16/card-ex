import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { isLeakedPasswordError, LEAKED_PASSWORD_MESSAGE } from "@/lib/passwordError";
import { PageBackButton } from "@/components/PageBackButton";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";
import { resolveSignInDestination } from "@/lib/authDestination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Gift } from "lucide-react";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { TurnstileWidget, turnstileEnabled, readTurnstileToken, resetTurnstile } from "@/components/auth/TurnstileWidget";
import { verifySignupAllowed, recordAuthEvent } from "@/lib/authClient";
import { GOOGLE_BLOCKED_GUIDANCE, GOOGLE_PREVIEW_GUIDANCE, googlePreviewUrl, googleReturnPath, openGooglePreview, type GoogleGuidance } from "@/lib/googlePreview";
import { GooglePreviewGuidance } from "@/components/auth/GooglePreviewGuidance";

import CardExLogo from "@/assets/Card-Ex-Logo-sparkle.webp";
import { storeReferralCode, getStoredReferralCode } from "@/hooks/useReferral";
import { getAuthCallbackUrl, storeAuthNext } from "@/lib/authUrl";
import { SEO } from "@/components/SEO";


export default function Signup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [redirectTo] = useState(() => googleReturnPath(searchParams));
  const [googleGuidance, setGoogleGuidance] = useState<GoogleGuidance | null>(null);
  const [googleFallbackUrl, setGoogleFallbackUrl] = useState<string>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const pendingUserId = useRef<string | null>(null);


  useEffect(() => {
    // Check for referral code in URL
    const refCode = searchParams.get("ref");
    if (refCode) {
      storeReferralCode(refCode);
      setReferralCode(refCode);
    } else {
      // Check localStorage for previously stored code
      const storedCode = getStoredReferralCode();
      if (storedCode) {
        setReferralCode(storedCode);
      }
    }
  }, [searchParams]);

  useEffect(() => {
    let leaving = false;
    let redirectTimer: ReturnType<typeof setTimeout> | undefined;
    // Existing members must still be able to open referral signup from a card.
    // Only a sign-in initiated here may leave this page, never initial/refresh events.
    const go = (session: Session | null) => {
      if (!session || session.user.id !== pendingUserId.current || leaving) return;
      leaving = true;
      // Auth callbacks run under the SDK's session lock. Resolve the destination
      // only after the callback returns, so its card query can acquire that lock.
      redirectTimer = setTimeout(() => {
        void resolveSignInDestination(session.user, redirectTo).then((to) => navigate(to, { replace: true }));
      }, 0);
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN") go(session);
    });
    return () => {
      subscription.unsubscribe();
      clearTimeout(redirectTimer);
    };
  }, [navigate, redirectTo]);

  const getErrorMessage = (error: any): string => {
    if (isLeakedPasswordError(error)) return LEAKED_PASSWORD_MESSAGE;
    const message = error?.message?.toLowerCase() || "";
    
    if (message.includes("user already registered") || 
        message.includes("already been registered") ||
        message.includes("email already in use") ||
        message.includes("duplicate")) {
      return "This email is already registered. Please sign in or use a different email.";
    }
    
    if (message.includes("password") && message.includes("weak")) {
      return "Password is too weak. Please use at least 8 characters with a mix of letters and numbers.";
    }

    if (message.includes("access denied") || message.includes("403") || message.includes("unauthorized")) {
      return "Google sign-in is blocked. Please ask your admin to add this domain to the Google Cloud Console OAuth origins.";
    }
    
    return error?.message || "An unexpected error occurred. Please try again.";
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = captchaToken ?? readTurnstileToken();
    if (turnstileEnabled && !token) {
      toast.error("Please complete the security check first.");
      return;
    }
    if (token && token !== captchaToken) setCaptchaToken(token);
    setLoading(true);
    try {
      await verifySignupAllowed(email, token);

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { 
            full_name: fullName,
            referral_code: referralCode, // Store referral code in user metadata
          },
          emailRedirectTo: getAuthCallbackUrl()
        }
      });
      if (error) throw error;
      
      // Check if user already exists
      // Case 1: Confirmed user — Supabase returns empty identities
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        toast.error("This email address already has a Card-Ex account.");
        return;
      }
      
      // Case 2: Unconfirmed existing user — Supabase resends confirmation and returns the user
      // Detect by checking if created_at is NOT recent (more than 10 seconds ago)
      if (data.user?.created_at) {
        const createdAt = new Date(data.user.created_at).getTime();
        const now = Date.now();
        if (now - createdAt > 10000) {
          toast.error("This email is already registered. Please check your inbox for a verification email, or sign in.");
          return;
        }
      }
      
      // Analytics must never delay the next screen (even if the request hangs).
      void recordAuthEvent("signup", "email");
      if (data.session) {
        const to = await resolveSignInDestination(data.session.user, redirectTo);
        navigate(to, { replace: true });
      } else {
        pendingUserId.current = data.user?.id ?? null;
        storeAuthNext(redirectTo);
        setConfirmationEmail(email.trim());
      }
    } catch (error: any) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
      setCaptchaToken(null);
      resetTurnstile();
    }
  };


  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const preview = openGooglePreview(redirectTo);
      if (preview !== "standalone") {
        setGoogleGuidance(preview === "blocked" ? GOOGLE_BLOCKED_GUIDANCE : GOOGLE_PREVIEW_GUIDANCE);
        setGoogleFallbackUrl(preview === "blocked" ? googlePreviewUrl(redirectTo) : undefined);
        setLoading(false);
        return;
      }
      // Store intended destination before OAuth redirect
      storeAuthNext(redirectTo);
      
      const redirectUrl = getAuthCallbackUrl();
      if (import.meta.env.DEV) {
        console.log("[Signup] Google OAuth redirectTo:", redirectUrl);
      }
      
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl,
          queryParams: { prompt: "select_account" },
        }
      });
      if (error) throw error;
    } catch (error: any) {
      toast.error(getErrorMessage(error));
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <PageBackButton floating to="/auth" label="Back to sign in" />
      <SEO
        title="Create your Card-Ex account — Digital Business Portfolio"
        description="Sign up for Card-Ex and launch your premium, shareable digital business portfolio in minutes."
        path="/signup"
        noIndex
      />
      <h1 className="sr-only">Create your Card-Ex account</h1>
      <Card className="w-full max-w-md border-border/50 bg-card/50 backdrop-blur">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-2xl overflow-hidden bg-transparent animate-fade-in">
            <img src={CardExLogo} alt="Card-Ex Logo" className="h-full w-full object-contain animate-scale-in" />
          </div>
          <CardTitle className="text-2xl font-bold">
            {confirmationEmail ? "Check your email" : "Create Your Card-Ex"}
          </CardTitle>
          <CardDescription>{confirmationEmail ? "Your account has been created" : "Start your digital business card journey"}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {confirmationEmail ? (
            <div className="space-y-4" role="status" aria-live="polite">
              <p className="text-center text-sm text-muted-foreground">
                We sent a confirmation link to <strong className="break-all text-foreground">{confirmationEmail}</strong>.
                {" "}Open it to verify your email and continue setting up your card.
              </p>
              <p className="text-center text-sm text-muted-foreground">If you don't see it, check your spam or junk folder.</p>
              <Button className="min-h-11 w-full" onClick={() => navigate("/auth")}>
                Go to sign in
              </Button>
            </div>
          ) : (
          <>
          <GooglePreviewGuidance guidance={googleGuidance} fallbackUrl={googleFallbackUrl} />
          {referralCode && (
            <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm">
              <Gift className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium text-primary">Referral Applied!</p>
                <p className="text-xs text-muted-foreground">Code: {referralCode}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleEmailSignUp} className="space-y-4" autoComplete="off">
            <div className="space-y-2">
              <Label htmlFor="signup-name">Full Name</Label>
              <Input
                id="signup-name"
                name="signup-name"
                type="text"
                placeholder="John Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="off"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-email">Email</Label>
              <Input
                id="signup-email"
                name="signup-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="new-email"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-password">Password</Label>
              <Input
                id="signup-password"
                name="signup-password"
                type="password"
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
                minLength={8}
              />
            </div>
            <TurnstileWidget
              onVerify={setCaptchaToken}
              onExpire={() => setCaptchaToken(null)}
              className="flex justify-center"
            />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
            </Button>

          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">Or sign up with</span>
            </div>
          </div>

          <Button
            type="button"
            variant="obsidian"
            className="h-14 w-full gap-3 rounded-xl text-base font-semibold active:scale-[0.98] motion-reduce:active:scale-100 disabled:opacity-70 [&_svg]:size-5"
            onClick={handleGoogleSignIn}
            disabled={loading}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center" aria-hidden="true">
              <GoogleIcon className="h-5 w-5" />
            </span>
            Continue with Google
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Button variant="link" className="p-0 h-auto" onClick={() => navigate("/auth")}>
              Sign in
            </Button>
          </p>
          </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
