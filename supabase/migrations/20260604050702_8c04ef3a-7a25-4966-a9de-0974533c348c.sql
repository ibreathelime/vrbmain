
CREATE OR REPLACE FUNCTION public.admin_set_payout_status(_payout_id uuid, _status text, _notes text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  IF _status NOT IN ('requested','frozen','paid','rejected') THEN
    RAISE EXCEPTION 'Invalid status %', _status;
  END IF;
  UPDATE public.payouts
  SET status = _status::payout_status,
      notes = COALESCE(NULLIF(_notes, ''), notes),
      paid_at = CASE WHEN _status = 'paid' THEN now() ELSE paid_at END,
      updated_at = now()
  WHERE id = _payout_id;
  RETURN true;
END $$;
