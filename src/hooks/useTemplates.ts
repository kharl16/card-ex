import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { buildCardSnapshot, type CardSnapshot, type CardLink } from "@/lib/cardSnapshot";
import { toFriendlyTemplateError, type FriendlyTemplateError } from "@/lib/templateErrors";

export type TemplateVisibility = 'global' | 'team' | 'private';

export type SaveTemplateResult =
  | { success: true }
  | { success: false; error: FriendlyTemplateError };

export interface CardTemplate {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  thumbnail_url: string | null;
  layout_data: CardSnapshot;
  is_global: boolean;
  visibility: TemplateVisibility;
  category?: string | null;
  created_at: string;
  updated_at: string;
}

// Re-export CardSnapshot as LayoutData for backward compatibility
export type LayoutData = CardSnapshot;

export function useTemplates() {
  const { user, isAdmin } = useAuth();
  const [templates, setTemplates] = useState<CardTemplate[]>([]);
  const [userTemplate, setUserTemplate] = useState<CardTemplate | null>(null);
  const [loading, setLoading] = useState(true);

  const loadTemplates = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Fetch all accessible templates using the new RLS policy
      // This includes: global, own templates, and team templates from referrer
      const { data: accessibleTemplates, error } = await supabase
        .from("card_templates")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Type cast the data to our interface
      const typedTemplates = (accessibleTemplates || []) as unknown as CardTemplate[];

      // Separate global/team templates from personal templates
      const globalAndTeam = typedTemplates.filter(t => t.visibility === 'global' || t.visibility === 'team');
      const personal = typedTemplates.filter(t => t.visibility === 'private' && t.owner_id === user.id);

      setTemplates([...globalAndTeam, ...personal]);
      setUserTemplate(personal[0] || null);
    } catch (error) {
      console.error("Error loading templates:", error);
      toast.error("Failed to load templates");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  /**
   * Extract ALL layout/design data from a card for template storage.
   * Uses the unified buildCardSnapshot utility.
   * Product images are read directly from card.product_images JSON.
   * 
   * @param card - The card object from the database
   * @param cardLinks - Card links fetched from the card_links table
   */
  const extractLayoutData = (
    card: Record<string, any>,
    cardLinks?: CardLink[]
  ): LayoutData => {
    const snapshot = buildCardSnapshot(card, cardLinks);
    const countHidden = (arr: unknown) =>
      Array.isArray(arr) ? arr.filter((i: any) => i?.hidden === true).length : 0;
    console.log("[useTemplates] Template snapshot built — hidden items stripped:", {
      sourceCardId: card.id,
      source: {
        product_images: Array.isArray(card.product_images) ? card.product_images.length : 0,
        package_images: Array.isArray(card.package_images) ? card.package_images.length : 0,
        testimony_images: Array.isArray(card.testimony_images) ? card.testimony_images.length : 0,
        hidden_products: countHidden(card.product_images),
        hidden_packages: countHidden(card.package_images),
        hidden_testimonies: countHidden(card.testimony_images),
      },
      snapshot: {
        product_images: snapshot.product_images.length,
        package_images: snapshot.package_images.length,
        testimony_images: snapshot.testimony_images.length,
        remaining_hidden:
          countHidden(snapshot.product_images) +
          countHidden(snapshot.package_images) +
          countHidden(snapshot.testimony_images),
      },
    });
    return snapshot;
  };

  const saveAsGlobalTemplate = async (
    card: Record<string, any>,
    name: string,
    description?: string,
    thumbnailUrl?: string,
    cardLinks?: Array<{ kind: string; label: string; value: string; icon?: string | null; sort_index?: number | null }>,
    visibility: TemplateVisibility = 'global'
  ): Promise<SaveTemplateResult> => {
    if (!user || (!isAdmin && visibility === 'global')) {
      const friendly: FriendlyTemplateError = {
        title: "Only admins can create global templates",
        message: "Your account isn't authorized to publish global templates.",
        nextSteps: ["Save this as a Team or Private template instead.", "Ask an admin to publish it globally for you."],
      };
      toast.error(friendly.title);
      return { success: false, error: friendly };
    }

    try {
      const layoutData = extractLayoutData(card, cardLinks);

      const { error } = await supabase.from("card_templates").insert([{
        owner_id: user.id,
        name,
        description: description || null,
        thumbnail_url: thumbnailUrl || null,
        layout_data: layoutData as any,
        is_global: visibility === 'global',
        visibility,
      }]);

      if (error) throw error;

      toast.success("Template saved successfully!");
      await loadTemplates();
      return { success: true };
    } catch (error: any) {
      console.error("Error saving template:", error);
      const friendly = toFriendlyTemplateError(error);
      toast.error(friendly.title);
      return { success: false, error: friendly };
    }
  };

  const savePersonalTemplate = async (
    card: Record<string, any>,
    name: string,
    description?: string,
    cardLinks?: Array<{ kind: string; label: string; value: string; icon?: string | null; sort_index?: number | null }>,
    visibility: TemplateVisibility = 'private'
  ): Promise<SaveTemplateResult> => {
    if (!user) {
      const friendly: FriendlyTemplateError = {
        title: "You must be signed in to save a template",
        message: "We couldn't find an active session.",
        nextSteps: ["Sign in, then try saving again."],
      };
      toast.error(friendly.title);
      return { success: false, error: friendly };
    }

    try {
      const layoutData = extractLayoutData(card, cardLinks);

      // Always create a new template — users can save unlimited templates.
      // If the name collides with an existing one, auto-suffix it.
      let finalName = name;
      let attempt = 0;
      let lastError: any = null;
      while (attempt < 5) {
        const { error } = await supabase.from("card_templates").insert([{
          owner_id: user.id,
          name: finalName,
          description: description || null,
          layout_data: layoutData as any,
          is_global: visibility === 'global',
          visibility,
        }]);

        if (!error) {
          toast.success("Template saved successfully!");
          await loadTemplates();
          return { success: true };
        }
        lastError = error;
        if (error.code === "23505") {
          attempt += 1;
          finalName = `${name} (${attempt + 1})`;
          continue;
        }
        throw error;
      }
      throw lastError ?? new Error("Failed to save template");
    } catch (error: any) {
      console.error("Error saving template:", error);
      const friendly = toFriendlyTemplateError(error);
      toast.error(friendly.title);
      return { success: false, error: friendly };
    }
  };

  const updateTemplate = async (
    templateId: string,
    updates: { name?: string; description?: string; thumbnail_url?: string; visibility?: TemplateVisibility }
  ): Promise<boolean> => {
    try {
      const updateData: TablesUpdate<"card_templates"> = { ...updates };
      
      // If visibility is being changed to global, also update is_global flag
      if (updates.visibility) {
        updateData.is_global = updates.visibility === 'global';
      }
      
      const { error } = await supabase
        .from("card_templates")
        .update(updateData)
        .eq("id", templateId);

      if (error) throw error;

      toast.success("Template updated successfully!");
      await loadTemplates();
      return true;
    } catch (error) {
      console.error("Error updating template:", error);
      toast.error("Failed to update template");
      return false;
    }
  };

  const cloneTemplate = async (template: CardTemplate): Promise<CardTemplate | null> => {
    if (!user) {
      toast.error("You must be logged in to clone a template");
      return null;
    }

    try {
      // Find a unique name (case-insensitive) for this owner
      const baseName = `${template.name} (Copy)`;
      let candidate = baseName;
      let suffix = 2;
      // Check existing names owned by current user
      const { data: existing, error: existingErr } = await supabase
        .from("card_templates")
        .select("name")
        .eq("owner_id", user.id);
      if (existingErr) throw existingErr;
      const lowerNames = new Set((existing || []).map((t) => t.name.toLowerCase()));
      while (lowerNames.has(candidate.toLowerCase())) {
        candidate = `${baseName} ${suffix++}`;
      }

      const { data, error } = await supabase
        .from("card_templates")
        .insert([{
          owner_id: user.id,
          name: candidate,
          description: template.description,
          thumbnail_url: template.thumbnail_url,
          layout_data: template.layout_data as any,
          is_global: false,
          visibility: 'private',
        }])
        .select("*")
        .single();

      if (error) throw error;

      toast.success(`Cloned as "${candidate}"`);
      await loadTemplates();
      return data as unknown as CardTemplate;
    } catch (error: any) {
      console.error("Error cloning template:", error);
      toast.error("Failed to clone template");
      return null;
    }
  };

  const deleteTemplate = async (templateId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("card_templates")
        .delete()
        .eq("id", templateId);

      if (error) throw error;

      toast.success("Template deleted successfully!");
      await loadTemplates();
      return true;
    } catch (error) {
      console.error("Error deleting template:", error);
      toast.error("Failed to delete template");
      return false;
    }
  };

  const getAllTemplatesForAdmin = async (): Promise<CardTemplate[]> => {
    if (!isAdmin) return [];

    try {
      const { data, error } = await supabase
        .from("card_templates")
        .select("*")
        .order("is_global", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as unknown as CardTemplate[];
    } catch (error) {
      console.error("Error fetching all templates:", error);
      return [];
    }
  };

  return {
    templates,
    userTemplate,
    loading,
    isAdmin,
    hasPersonalTemplate: !!userTemplate,
    saveAsGlobalTemplate,
    savePersonalTemplate,
    updateTemplate,
    deleteTemplate,
    cloneTemplate,
    loadTemplates,
    getAllTemplatesForAdmin,
    extractLayoutData,
  };
}
