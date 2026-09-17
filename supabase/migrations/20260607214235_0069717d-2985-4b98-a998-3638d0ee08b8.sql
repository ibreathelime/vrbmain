
-- 1) Privilege escalation: brand self-creation enables self-claim of brand_owner role.
-- Drop self-INSERT policy on brands; brand creation becomes admin-mediated.
DROP POLICY IF EXISTS "Users create own brand" ON public.brands;

-- Also tighten the user_roles self-claim: even if a brand row exists, do not allow
-- consumers to grant themselves brand_owner. Require admin grant via admin_grant_role.
DROP POLICY IF EXISTS "Users claim brand_owner role" ON public.user_roles;

-- 2) Storage: require brand_owner role for brand-assets uploads.
DROP POLICY IF EXISTS "Brand owners upload brand assets" ON storage.objects;
CREATE POLICY "Brand owners upload brand assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'brand-assets'
  AND (storage.foldername(name))[1] = (auth.uid())::text
  AND public.has_role(auth.uid(), 'brand_owner'::public.app_role)
);

-- 3) Lock down SECURITY DEFINER RPCs: revoke EXECUTE from anon on admin/claim functions.
REVOKE EXECUTE ON FUNCTION public.claim_first_admin() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_list_users() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_grant_role(uuid, public.app_role) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_revoke_role(uuid, public.app_role) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_stats() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_list_brands() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_set_brand_flags(uuid, boolean, boolean) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_list_payouts() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_set_payout_status(uuid, text, text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_escrow_summary() FROM anon, PUBLIC;

-- Keep authenticated EXECUTE — each function self-gates via has_role('admin').
GRANT EXECUTE ON FUNCTION public.claim_first_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_grant_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_revoke_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_brands() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_brand_flags(uuid, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_payouts() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_payout_status(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_escrow_summary() TO authenticated;
