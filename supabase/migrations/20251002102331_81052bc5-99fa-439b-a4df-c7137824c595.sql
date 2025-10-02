-- =========================================
-- CORRECTION : Visibilité des profils pour la messagerie
-- =========================================

-- Permettre aux participants d'une conversation de voir les infos de base de l'autre
-- (username, avatar uniquement - pas email ni téléphone)
CREATE POLICY "Conversation participants can view each other's basic info"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE (
      (c.participant_1_id = auth.uid() AND c.participant_2_id = profiles.user_id)
      OR
      (c.participant_2_id = auth.uid() AND c.participant_1_id = profiles.user_id)
    )
  )
);

COMMENT ON POLICY "Conversation participants can view each other's basic info" ON public.profiles IS 
'Allows users in a conversation to see basic profile info (username, avatar) of their conversation partner. 
Note: RLS applies at row level, so frontend code must explicitly select only non-sensitive columns (username, avatar_url) 
to avoid exposing email and phone numbers.';