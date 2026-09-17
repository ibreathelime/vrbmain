
-- Revoke EXECUTE from anon/public on privileged SECURITY DEFINER functions
REVOKE EXECUTE ON FUNCTION public.admin_grant_role(uuid, public.app_role) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_revoke_role(uuid, public.app_role) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_stats() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_set_brand_flags(uuid, boolean, boolean) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_list_brands() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_list_users() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_list_payouts() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_set_payout_status(uuid, text, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.admin_escrow_summary() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.claim_first_admin() FROM anon, public;

GRANT EXECUTE ON FUNCTION public.admin_grant_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_revoke_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_brand_flags(uuid, boolean, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_brands() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_payouts() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_payout_status(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_escrow_summary() TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_first_admin() TO authenticated;
