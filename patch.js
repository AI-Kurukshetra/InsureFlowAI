const fs = require('fs');
const path = require('path');
const file = path.join('supabase','seed','seed.sql');
let text = fs.readFileSync(file,'utf8');
const target =   ('00000000-0000-0000-0000-000000000000', '11000000-0000-0000-0000-000000000005', 'authenticated', 'authenticated', 'priya.nair@apexmutual.com', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Priya Nair"}'::jsonb, now(), now())\non conflict (id) do nothing;;
const addition =   ('00000000-0000-0000-0000-000000000000', '11000000-0000-0000-0000-000000000005', 'authenticated', 'authenticated', 'priya.nair@apexmutual.com', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Priya Nair"}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', '12000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'superadmin@insureflow.ai', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Global Admin"}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', '12000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'carrier.admin@velocityinsurance.com', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Velocity Admin"}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', '12000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 'underwriter@velocityinsurance.com', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Velocity Underwriter"}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', '12000000-0000-0000-0000-000000000004', 'authenticated', 'authenticated', 'adjuster@velocityinsurance.com', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Velocity Adjuster"}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', '12000000-0000-0000-0000-000000000005', 'authenticated', 'authenticated', 'emma.johnson@velocitycustomer.com', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Emma Johnson"}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', '12000000-0000-0000-0000-000000000006', 'authenticated', 'authenticated', 'charlotte.ward@apexcustomer.com', crypt('DemoPass123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Charlotte Ward"}'::jsonb, now(), now())
on conflict (id) do nothing;;
if (!text.includes(target)) throw new Error('needle not found');
text = text.replace(target, addition);
fs.writeFileSync(file, text);
