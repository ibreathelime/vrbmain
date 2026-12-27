-- Remove the unauthenticated-to-admin bootstrap attack surface.
-- Initial administrator setup must use the deployment-controlled server function
-- and is not available through an SQL RPC.
REVOKE ALL ON FUNCTION public.claim_first_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.claim_first_admin() FROM authenticated;
REVOKE ALL ON FUNCTION public.claim_first_admin() FROM anon;

-- Keep the initial and subsequent admin grant model singular and atomic.
CREATE UNIQUE INDEX IF NOT EXISTS one_admin_role_per_platform
  ON public.user_roles (role)
  WHERE role = 'admin';
