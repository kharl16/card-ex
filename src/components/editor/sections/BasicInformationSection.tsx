import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { Sparkles, X } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import type { CardTheme } from "@/lib/theme";
import ImageUpload from "@/components/ImageUpload";
import { RotatingPhotoSlot } from "@/components/editor/RotatingPhotoSlot";
import { parseImageCarousels, type ImageCarouselsData } from "@/lib/imageCarousels";
import { useMemo } from "react";

type CardData = Tables<"cards">;

interface BasicInformationSectionProps {
  card: CardData;
  validationErrors: Record<string, string>;
  onCardChange: (updates: Partial<CardData>) => void;
  onValidationErrorChange: (errors: Record<string, string>) => void;
  theme?: CardTheme;
  onThemeChange?: (theme: CardTheme) => void;
  /** The Actual Card edits photos in their own window. */
  hideImages?: boolean;
}

// Allow all characters in name fields
const validateNameField = (_value: string, _fieldName: string): string | null => {
  return null;
};

// Sanitize prefix/suffix to prevent vCard-breaking characters
const sanitizeNameField = (value: string): string => {
  return value
    .replace(/[;\n\r]/g, " ")
    .replace(/[\\,]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 20);
};

// Generate formatted full name preview
const getFormattedName = (card: CardData): string => {
  const mainParts = [
    card.prefix?.trim(),
    card.first_name?.trim(),
    card.middle_name?.trim(),
    card.last_name?.trim(),
  ].filter((part) => part && part.length > 0) as string[];

  let name = mainParts.join(" ");

  if (card.suffix && card.suffix.trim()) {
    name = `${name}, ${card.suffix.trim()}`;
  }

  return name || "Enter your name above";
};

export function BasicInformationSection({
  card,
  validationErrors,
  onCardChange,
  onValidationErrorChange,
  theme,
  onThemeChange,
  hideImages = false,
}: BasicInformationSectionProps) {
  const avatarDisplayMode = theme?.avatarDisplayMode || "contain";
  const logoDisplayMode = theme?.logoDisplayMode || "contain";

  const carousels: ImageCarouselsData = useMemo(
    () => parseImageCarousels((card as any).image_carousels),
    [card]
  );

  const handleAvatarDisplayModeChange = (mode: "contain" | "cover") => {
    if (onThemeChange && theme) {
      onThemeChange({ ...theme, avatarDisplayMode: mode });
    }
  };

  const handleLogoDisplayModeChange = (mode: "contain" | "cover") => {
    if (onThemeChange && theme) {
      onThemeChange({ ...theme, logoDisplayMode: mode });
    }
  };
  const handleNameFieldChange = (
    field: string,
    value: string,
    shouldSanitize: boolean = false
  ) => {
    const processedValue = shouldSanitize ? sanitizeNameField(value) : value;
    const capitalized = processedValue.charAt(0).toUpperCase() + processedValue.slice(1);
    const error = validateNameField(capitalized, field.replace("_", " "));
    
    onValidationErrorChange({
      ...validationErrors,
      [field]: error || "",
    });
    
    onCardChange({ [field]: capitalized });
  };

  const clearAllNames = () => {
    onCardChange({
      prefix: "",
      first_name: "",
      middle_name: "",
      last_name: "",
      suffix: "",
    });
    onValidationErrorChange({
      ...validationErrors,
      prefix: "",
      first_name: "",
      middle_name: "",
      last_name: "",
      suffix: "",
    });
  };

  return (
    <div className="space-y-6 w-full max-w-full overflow-x-hidden">
      {/* Image Uploaders - Avatar, Logo, Cover (with rotating multi-photo support) */}
      {!hideImages && (
        <div className="space-y-3 w-full">
          <Label className="text-sm font-medium">Profile Images</Label>
          <p className="text-xs text-muted-foreground leading-snug">
            Each slot starts with one photo. Add more to enable a slow Ken Burns rotation.
          </p>
          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 w-full">
            <RotatingPhotoSlot
              slot="avatar"
              label="Avatar"
              primaryUrl={card.avatar_url}
              onPrimaryChange={(url) => onCardChange({ avatar_url: url })}
              carousels={carousels}
              onCarouselsChange={(next) => onCardChange({ image_carousels: next as any })}
              aspectRatio="aspect-square"
              maxSize={5}
              imageType="avatar"
              showDisplayToggle
              displayMode={avatarDisplayMode}
              onDisplayModeChange={handleAvatarDisplayModeChange}
            />
            <RotatingPhotoSlot
              slot="logo"
              label="Company Logo"
              primaryUrl={card.logo_url}
              onPrimaryChange={(url) => onCardChange({ logo_url: url })}
              carousels={carousels}
              onCarouselsChange={(next) => onCardChange({ image_carousels: next as any })}
              aspectRatio="aspect-square"
              maxSize={2}
              imageType="logo"
              showDisplayToggle
              displayMode={logoDisplayMode}
              onDisplayModeChange={handleLogoDisplayModeChange}
            />
            <RotatingPhotoSlot
              slot="cover"
              label="Cover Photo"
              primaryUrl={card.cover_url}
              onPrimaryChange={(url) => onCardChange({ cover_url: url })}
              carousels={carousels}
              onCarouselsChange={(next) => onCardChange({ image_carousels: next as any })}
              aspectRatio="aspect-video"
              maxSize={5}
              imageType="cover"
            />
          </div>
        </div>
      )}

      {/* Name Section */}
      <div className="space-y-2 w-full">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label>Name * (Left to Right)</Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearAllNames}
            className="h-8 text-xs"
          >
            <X className="h-3 w-3 mr-1" />
            Clear All
          </Button>
        </div>

        {/* Name Preview */}
        <div className="text-sm text-muted-foreground mb-2 p-2 bg-muted/50 rounded-md break-words">
          <span className="font-medium">Preview: </span>
          {getFormattedName(card)}
        </div>

        {/* Name Fields Grid - responsive wrap */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3 w-full">
          <div className="space-y-1">
            <Label htmlFor="prefix" className="text-xs text-muted-foreground">
              Prefix
            </Label>
            <Input
              id="prefix"
              value={card.prefix || ""}
              onChange={(e) => handleNameFieldChange("prefix", e.target.value, true)}
              placeholder="Engr."
              maxLength={20}
              className={cn("text-sm", validationErrors.prefix && "border-destructive")}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="first_name" className="text-xs text-muted-foreground">
              First Name *
            </Label>
            <Input
              id="first_name"
              value={card.first_name || ""}
              onChange={(e) => handleNameFieldChange("first_name", e.target.value)}
              placeholder="Carl"
              maxLength={50}
              className={cn("text-sm", validationErrors.first_name && "border-destructive")}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="middle_name" className="text-xs text-muted-foreground">
              Middle Name
            </Label>
            <Input
              id="middle_name"
              value={card.middle_name || ""}
              onChange={(e) => handleNameFieldChange("middle_name", e.target.value)}
              placeholder="Ayala"
              maxLength={50}
              className={cn("text-sm", validationErrors.middle_name && "border-destructive")}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="last_name" className="text-xs text-muted-foreground">
              Last Name *
            </Label>
            <Input
              id="last_name"
              value={card.last_name || ""}
              onChange={(e) => handleNameFieldChange("last_name", e.target.value)}
              placeholder="Tamayao"
              maxLength={50}
              className={cn("text-sm", validationErrors.last_name && "border-destructive")}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="suffix" className="text-xs text-muted-foreground">
              Suffix
            </Label>
            <Input
              id="suffix"
              value={card.suffix || ""}
              onChange={(e) => handleNameFieldChange("suffix", e.target.value, true)}
              placeholder="V"
              maxLength={20}
              className={cn("text-sm", validationErrors.suffix && "border-destructive")}
            />
          </div>
        </div>

        {/* Name Validation Errors */}
        {(validationErrors.prefix ||
          validationErrors.first_name ||
          validationErrors.middle_name ||
          validationErrors.last_name ||
          validationErrors.suffix) && (
          <div className="space-y-1 text-sm text-destructive">
            {validationErrors.prefix && <p>{validationErrors.prefix}</p>}
            {validationErrors.first_name && <p>{validationErrors.first_name}</p>}
            {validationErrors.middle_name && <p>{validationErrors.middle_name}</p>}
            {validationErrors.last_name && <p>{validationErrors.last_name}</p>}
            {validationErrors.suffix && <p>{validationErrors.suffix}</p>}
          </div>
        )}
      </div>

      {/* Title & Company */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 w-full">
        <div className="space-y-2 w-full">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={card.title || ""}
            onChange={(e) => onCardChange({ title: e.target.value })}
            placeholder="e.g. CEO, Designer"
            maxLength={100}
            className={cn("w-full", validationErrors.title && "border-destructive")}
          />
          {validationErrors.title && (
            <p className="text-sm text-destructive">{validationErrors.title}</p>
          )}
        </div>
        <div className="space-y-2 w-full">
          <Label htmlFor="company">Company</Label>
          <Input
            id="company"
            value={card.company || ""}
            onChange={(e) => onCardChange({ company: e.target.value })}
            maxLength={100}
            className={cn("w-full", validationErrors.company && "border-destructive")}
          />
          {validationErrors.company && (
            <p className="text-sm text-destructive">{validationErrors.company}</p>
          )}
        </div>
      </div>

      {/* Bio */}
      <div className="space-y-2">
        <Label htmlFor="bio">Bio</Label>
        <Textarea
          id="bio"
          value={card.bio || ""}
          onChange={(e) => onCardChange({ bio: e.target.value })}
          rows={4}
          maxLength={1000}
          className={validationErrors.bio ? "border-destructive" : ""}
        />
        {validationErrors.bio && (
          <p className="text-sm text-destructive">{validationErrors.bio}</p>
        )}
        <p className="text-xs text-muted-foreground">
          {(card.bio?.length || 0)}/1000 characters
        </p>
      </div>

      {/* Daily inspirational quote toggle */}
      <div className="flex items-start justify-between gap-4 rounded-xl border border-primary/15 bg-primary/[0.03] p-4">
        <div className="flex items-start gap-3 min-w-0">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div className="min-w-0">
            <Label htmlFor="show_daily_quote" className="text-sm font-semibold cursor-pointer">
              Show daily inspirational quote
            </Label>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              A rotating quote from Card-Ex appears below your header to inspire visitors.
            </p>
          </div>
        </div>
        <Switch
          id="show_daily_quote"
          checked={!!(card as any).show_daily_quote}
          onCheckedChange={(checked) => onCardChange({ show_daily_quote: checked } as any)}
        />
      </div>

      {/* Referral earnings badge toggle */}
      <div className="flex items-start justify-between gap-4 rounded-xl border border-primary/15 bg-primary/[0.03] p-4">
        <div className="flex items-start gap-3 min-w-0">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div className="min-w-0">
            <Label htmlFor="show_referral_earnings" className="text-sm font-semibold cursor-pointer">
              Show referral earnings
            </Label>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              Display your referral earnings badge on the public card and preview.
            </p>
          </div>
        </div>
        <Switch
          id="show_referral_earnings"
          checked={!!(card as any).show_referral_earnings}
          onCheckedChange={(checked) => onCardChange({ show_referral_earnings: checked } as any)}
        />
      </div>
    </div>
  );
}
