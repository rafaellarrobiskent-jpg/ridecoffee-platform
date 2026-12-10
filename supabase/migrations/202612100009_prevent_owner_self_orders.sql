-- Prevent business owners from placing customer orders at their own coffee shop
CREATE OR REPLACE FUNCTION private.prevent_owner_self_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
declare
  v_owner_id uuid;
begin
  select b.owner_id into v_owner_id
  from public.businesses b
  where b.id = new.business_id;

  if v_owner_id is not null and v_owner_id = new.customer_id then
    raise exception 'Business owners cannot place customer orders from their own coffee shop.';
  end if;

  return new;
end;
$$;

DROP TRIGGER IF EXISTS prevent_owner_self_order_trg ON public.orders;
CREATE TRIGGER prevent_owner_self_order_trg
  BEFORE INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_owner_self_order();
