-- SupplySarthi 2.0 — Reference Seed Data (Plans, Units, Permissions)

INSERT INTO public.units (code, name, allow_fractional) VALUES
  ('KG', 'Kilogram', TRUE),
  ('GM', 'Gram', TRUE),
  ('PCS', 'Pieces', FALSE),
  ('BOX', 'Box', FALSE),
  ('PACKET', 'Packet', FALSE),
  ('LTR', 'Litre', TRUE),
  ('BAG', 'Bag', FALSE),
  ('DOZEN', 'Dozen', FALSE),
  ('CRATE', 'Crate', FALSE),
  ('BOTTLE', 'Bottle', FALSE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.permissions (key, module, description) VALUES
  ('view_dashboard', 'Dashboard', 'View supplier dashboard and KPIs'),
  ('manage_products', 'Products', 'Create, edit, and archive products'),
  ('manage_customers', 'Customers', 'Create and edit customers and sites'),
  ('manage_pricing', 'Pricing', 'Manage customer and site pricing'),
  ('create_orders', 'Orders', 'Create orders on behalf of customers'),
  ('approve_orders', 'Orders', 'Accept or reject customer orders'),
  ('cancel_orders', 'Orders', 'Cancel orders'),
  ('manage_deliveries', 'Deliveries', 'Record deliveries and generate challans'),
  ('view_assigned_deliveries', 'Deliveries', 'View assigned deliveries only'),
  ('generate_invoices', 'Billing', 'Generate daily and monthly invoices'),
  ('record_payments', 'Payments', 'Record and reverse customer payments'),
  ('view_ledger', 'Accounting', 'View customer ledger and outstanding'),
  ('manage_credit_notes', 'Accounting', 'Create and post credit notes'),
  ('manage_debit_notes', 'Accounting', 'Create and post debit notes'),
  ('view_reports', 'Reports', 'View business reports'),
  ('export_data', 'Reports', 'Export Excel, PDF, and Tally XML'),
  ('manage_complaints', 'Complaints', 'Review and resolve customer complaints'),
  ('manage_staff', 'Administration', 'Invite and manage staff roles'),
  ('manage_subscription', 'Administration', 'Manage SaaS subscription and billing'),
  ('manage_settings', 'Administration', 'Configure business and Tally settings')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.plans (code, name, description, monthly_price, yearly_price, trial_days, max_customers, max_monthly_orders, max_staff_seats, sort_order) VALUES
  ('trial', '14-Day Free Trial', 'Full access trial for new B2B suppliers', 0, 0, 14, 25, 300, 2, 0),
  ('starter', 'Starter', 'For growing wholesalers & local distributors', 499, 4999, 14, 25, 300, 1, 1),
  ('growth', 'Growth', 'For multi-site HORECA & FMCG distributors', 999, 9999, 14, 100, 1500, 5, 2),
  ('business', 'Business', 'For high-volume regional distribution enterprises', 1999, 19999, 14, 500, 5000, 15, 3)
ON CONFLICT (code) DO NOTHING;

