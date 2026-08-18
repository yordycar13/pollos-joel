-- ============================================================
-- POLLOS JOEL · Pedidos de prueba (datos ficticios)
-- Cubre TODOS los estados del flujo. Seguro de re-ejecutar.
-- IMPORTANTE: requiere haber corrido antes migration.sql.
-- ============================================================

insert into public.orders
  (id, service_type, table_number, customer_name, turn_number,
   customer_phone, customer_address, payment_timing, payment_method,
   payment_status, kitchen_status, total_amount, notes, created_at)
values
  ('10000000-0000-4000-8000-000000000001','mesa',3,'ROJAS',1,'712-34001',null,'prepaid','qr','paid','preparing',80.00,'Sin ají', now() - interval '12 minutes'),
  ('10000000-0000-4000-8000-000000000002','pickup',null,'MAMANI',2,'712-34002',null,'prepaid','qr','verifying','pending',122.00,null, now() - interval '9 minutes'),
  ('10000000-0000-4000-8000-000000000003','delivery',null,'FERNANDEZ',3,'712-34003','Av. del Sabor #450, zona central','postpaid','cash','unpaid','pending',140.00,'Timbre 2', now() - interval '8 minutes'),
  ('10000000-0000-4000-8000-000000000004','mesa',5,'QUISPE',4,'712-34004',null,'prepaid','qr','paid','ready',73.00,null, now() - interval '20 minutes'),
  ('10000000-0000-4000-8000-000000000005','pickup',null,'CONDORI',5,'712-34005',null,'postpaid','card','unpaid','pending',57.00,null, now() - interval '6 minutes'),
  ('10000000-0000-4000-8000-000000000006','delivery',null,'VARGAS',6,'712-34006','Calle Lanza #123, esquina plaza','prepaid','qr','paid','delivered',124.00,null, now() - interval '45 minutes'),
  ('10000000-0000-4000-8000-000000000007','mesa',2,'HUANCA',7,'712-34007',null,'prepaid','qr','paid','delivered',120.00,null, now() - interval '50 minutes'),
  ('10000000-0000-4000-8000-000000000008','pickup',null,'TICONA',8,'712-34008',null,'prepaid','qr','verifying','pending',97.00,'Cuerito bien crocante', now() - interval '4 minutes'),
  ('10000000-0000-4000-8000-000000000009','delivery',null,'APAZA',9,'712-34009','Av. Arce #789, zona sur','postpaid','cash','unpaid','pending',150.00,null, now() - interval '3 minutes'),
  ('10000000-0000-4000-8000-000000000010','mesa',7,'LUNA',10,'712-34010',null,'prepaid','qr','paid','cancelled',65.00,'Cliente se retiró', now() - interval '30 minutes')
on conflict (id) do nothing;

insert into public.order_items
  (id, order_id, product_id, quantity, unit_price)
values
  ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','p-bro-12',1,65.00),
  ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','p-refresco',1,15.00),
  ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000002','p-spi-ent',1,110.00),
  ('20000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000002','p-limonada',1,12.00),
  ('20000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000003','p-bro-ent',1,120.00),
  ('20000000-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000003','p-papa',2,10.00),
  ('20000000-0000-4000-8000-000000000007','10000000-0000-4000-8000-000000000004','p-bro-14',1,35.00),
  ('20000000-0000-4000-8000-000000000008','10000000-0000-4000-8000-000000000004','p-spi-14',1,30.00),
  ('20000000-0000-4000-8000-000000000009','10000000-0000-4000-8000-000000000004','p-arroz',1,8.00),
  ('20000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000005','p-bro-alitas',1,42.00),
  ('20000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000005','p-refresco',1,15.00),
  ('20000000-0000-4000-8000-000000000012','10000000-0000-4000-8000-000000000006','p-spi-12',2,58.00),
  ('20000000-0000-4000-8000-000000000013','10000000-0000-4000-8000-000000000006','p-platano',1,8.00),
  ('20000000-0000-4000-8000-000000000014','10000000-0000-4000-8000-000000000007','p-bro-ent',1,120.00),
  ('20000000-0000-4000-8000-000000000015','10000000-0000-4000-8000-000000000008','p-lechon',1,85.00),
  ('20000000-0000-4000-8000-000000000016','10000000-0000-4000-8000-000000000008','p-limonada',1,12.00),
  ('20000000-0000-4000-8000-000000000017','10000000-0000-4000-8000-000000000009','p-pato',1,150.00),
  ('20000000-0000-4000-8000-000000000018','10000000-0000-4000-8000-000000000010','p-bro-12',1,65.00)
on conflict (id) do nothing;

-- Para borrar los pedidos de prueba:
-- delete from public.order_items where order_id::text like '10000000-%';
-- delete from public.orders      where id::text        like '10000000-%';
