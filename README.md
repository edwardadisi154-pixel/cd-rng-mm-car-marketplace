# Kerbside — cars for sale, cars for hire, car sourcing

> "Kerbside" is a working name. Change it in `src/lib/config.ts` and `index.html`.

A car platform in three parts:

1. **Cars for sale.** You list cars; anyone can browse, filter, and send an enquiry.
2. **Cars for hire.** You list hire cars with daily and weekly rates. Customers pick dates, see an estimated price and send
   a booking request, which you confirm or decline. Two confirmed bookings for one car can never overlap.
3. **Car sourcing.** A customer fills in what they want (budget, makes, models, body, fuel, gearbox, year, mileage,
   seats, must-have features) and pays **£5.99 for 30 days**. Every car you hold is scored against their list, and
   they see only cars that fit **at least 80%**, as soon as you add them. From a match they can ask for a
   **guided purchase**; you quote a fixed fee, and they accept it from their account.

Fee, access period and match threshold can all be changed in **Admin → Settings**.

## Stack

- **Frontend**: React + TypeScript + Vite, Tailwind CSS v4, React Router
- **Backend**: Supabase: Postgres, email/password & magic-link auth, Storage for car photos
- **Access control**: Postgres Row Level Security. For example, private "sourcing only" cars can't be read by
  anyone except an admin, and reach customers only through the matching function, only while paid up and only
  when they score high enough.

## 1. Create the Supabase project

1. Create a project at [supabase.com](https://supabase.com) (choose a London/EU region).
2. In the **SQL Editor**, paste and run all of `supabase/migrations/0001_init.sql`.
3. In **Project Settings → API**, copy the **Project URL** and the **anon public** key.
4. In **Authentication → URL Configuration**, set the Site URL to where the app will live
   (e.g. `https://your-site.vercel.app`), and add `http://localhost:5173/**` for local testing.

## 2. Run it

```bash
cp .env.example .env.local    # then fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

## 3. Make yourself the admin

Sign up in the app, then run this in the Supabase SQL Editor with your email:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Sign out and back in. An **Admin** link appears in the header. Then go to **Admin → Settings** and enter your bank
details under "Payment instructions" (customers see these with their payment reference), and your contact details.

## 4. Deploy

Push to GitHub, import the repo in [Vercel](https://vercel.com), and add the two `VITE_SUPABASE_*` environment
variables. `vercel.json` already routes every path to the app.

## How the admin side works

| Area | What you do there |
| --- | --- |
| **Cars** | Add cars with photos. Choose *For sale* (public, and offered to sourcing customers), *For hire* (public), or *Sourcing only* (hidden; e.g. a private seller's car you only offer to matching customers). Each car's page lists the paying customers it matches, with their phone and email. |
| **Enquiries** | Questions about cars for sale. Mark them contacted or closed. |
| **Hire bookings** | Confirm, decline or cancel requests and set the final price. |
| **Sourcing** | Each customer's requirements, payment reference and match count. When a £5.99 payment arrives, open the customer and press **Record payment**: that switches on 30 days of access (or extends an active one). A slider shows near-miss cars below 80% that you might suggest by phone. |
| **Guided purchase** | Requests for help buying. Enter your fee and **Send quote**; the customer accepts or declines from their account, then you move it to *In progress* and *Completed*. |

## How matching works

`match_score()` in the migration scores a car from 0 to 100. Only things the customer filled in count, so a short
wish list isn't penalised. Near-misses get partial credit:

| Criterion | Points | Partial credit |
| --- | --- | --- |
| Budget | 30 | Full inside the range; falls to 0 at 10% over the max; 20 if cheaper than their minimum |
| Make | 20 | — |
| Model | 10 | Model words matched against the car's model and variant |
| Body type, fuel, gearbox | 10 each | — |
| Year | 10 | 5 if one year older than their minimum |
| Mileage | 10 | Falls to 0 at 20% over their maximum |
| Seats | 5 | — |
| Must-have features | 5 | Share of the features the car has |

Example: someone wants a petrol, manual VW Golf, 2019 or newer, under 35,000 miles, up to £14,500, with CarPlay. A
2020 Golf at £14,000 that ticks every box scores 100%. A 2021 private-sale Golf at £15,000 scores 90%, so it's still
shown. A diesel Golf scores 71% and a Ford Focus 67%, so neither is shown.

## Database tests

`supabase/tests/run.sh` runs the migration and checks the security rules against a local Postgres 16:
customers can't activate their own access, see other customers' data or private cars, or change a quote; hire
bookings can't double-book; and matching returns what's expected.

## Not built yet

- **Card payments.** Payments are by bank transfer and recorded by you. Next step: Stripe Checkout for the £5.99,
  with a webhook that switches access on automatically.
- **Email notifications.** E.g. "3 new matches for you" or "new enquiry". Next step: a Supabase Edge Function on a schedule.
- **Outside ads.** Matching covers cars in this system (yours and private sellers you add). Pulling in ads from
  sites like AutoTrader needs a licensed data feed from them; the scoring would work on those cars unchanged.
- **Spam protection** on the public enquiry and booking forms (e.g. Cloudflare Turnstile) once the site is live.
