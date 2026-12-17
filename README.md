# Mehfilo — Pakistan's All-in-One Event Marketplace & AI Planner
> **Tagline:** *Har Event, Sab Kuch Ek Jagah.* (محفلوں کی تیاری، اب آسان)

---

## 🌟 Overview
**Mehfilo** is a modern, mobile-first, database-driven event marketplace and AI planning platform purpose-built for Pakistan. It empowers families, corporate coordinators, and event hosts to plan any celebration or solemn occasion—from grand multi-day Pakistani weddings (Mehndi, Barat, Walima, Nikkah) to birthday milestones, corporate summits, and 24/7 dignified Janazah and bereavement services.

---

## 🚀 Key Features

### 1. 🛍️ All-in-One Event Marketplace (`/marketplace`)
- **Buy, Rent, Book, or Request Quotes**:
  - **Venues & Marquees**: High-ceiling air-conditioned marquees, banquet halls, waterfront lawns, and farmhouses in Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, Multan, and Peshawar.
  - **Catering & Deghs**: Authentic wood-fired deghs (Biryani, Mutton Kunna, Daal Gosht, Zarda), live BBQ charcoal counters, high-tea buffets, and per-head daawat packages.
  - **Bridal & Groom Attire (Buy & Rent)**: Rent designer hand-embroidered velvet lehengas and Jamawar sherwanis with turbans (kulla) at up to **85% savings** compared to purchasing.
  - **Stage Decor & Florals**: 30-foot floral stages, LED tunnels, fresh cut roses, fairy lights, and themed neon backdrops.
  - **Photography & Drone**: 4K cinematic film crews, aerial drone operators, candid photographers, and luxury flush-mount leather albums.
  - **Cars & VIP Transport**: Vintage Mercedes convertibles for Rukhsati, Toyota Prado escort protocols, and Daewoo coasters for family transit.
  - **Sound, DJ & Qawwali**: Traditional Sufi Qawwali troupes, sound line arrays, and wireless audio setups.
- **Advanced Pakistani Filters**:
  - City filter (Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, Quetta, Gujranwala, Sialkot, etc.).
  - Roman Urdu & English intelligent search (e.g., *"shadi hall"*, *"biryani catering"*, *"dulhan lehenga rent"*, *"janazah shamiana"*).
  - Price range slider in PKR.
  - Direct WhatsApp inquiry button with pre-filled event quotation generator.

---

### 2. 🤖 Groq AI Event Planner (`/planner`)
- **Server-Side Groq AI Integration**:
  - Securely configured backend handler (`/api/ai-plan`) querying Groq API models (`qwen/qwen3.8-27b` and `openai/gpt-oss-120b`).
- **Interactive Multi-Step Questionnaire**:
  - Event occasion, Pakistani city, date, expected headcount, and target budget in PKR.
  - Custom preferences: Segregated seating, live BBQ, designer attire rental, 4K drone videography.
- **Smart Outputs**:
  - **3 Tailored Tiers**: **Economy**, **Balanced (Mehfilo Choice)**, and **VIP Luxury**.
  - **Itemized Cost Breakdown**: Realistic PKR allocations for venue, catering deghs, stage decor, attire, photography, and logistics.
  - **Recommended Local Marketplace Vendors**: One-click booking connections with real vetted vendors.
  - **Step-by-Step Timeline Checklist**: 30 days before, 7 days before, and event day instructions.
  - **Actionable Pakistani Budget Tips**: Actionable advice to save money on marquee slots and bridal rentals.
  - **Save or Share**: Save plan to Customer Dashboard or share instantly via WhatsApp.

---

### 3. 💰 Budget Calculator & Expense Optimizer (`/budget`)
- Real-time budget allocation calibrated to Pakistani event benchmarks:
  - 40% Catering & Deghs
  - 22% Venue / Marquee
  - 14% Stage Decor & Florals
  - 9% Bridal & Groom Attire
  - 8% Photography & Drone
  - 7% Logistics, Sound & Contingency Envelopes
- Interactive sliders with live percentage and PKR recalculations.
- **Affordable Alternatives**: Specific suggestions to reduce costs (e.g. rental bridal dresses, afternoon hall slots, beef vs mutton deghs).

---

### 4. 📋 Customer Event Dashboard (`/dashboard`)
- **My Events**: Active project progress, budget spent vs remaining buffer.
- **My Bookings & Quotes**: Track booking statuses (*Pending, Confirmed, Completed*), advance payments, and direct vendor WhatsApp follow-ups.
- **Guest List & RSVP Manager**:
  - Groom vs Bride side categorization.
  - Seating / Table assignments.
  - **One-Click WhatsApp Invitation Sender**: Sends personalized digital event invitations to guests with RSVP links.
- **Checklist & To-Do**:
  - Due dates, priority indicators, and interactive task completion toggles.

---

### 5. 🏪 Vendor Dashboard (`/vendor-dashboard`)
- Vendor profile with verification badge (CNIC & NTN verified).
- Service & Product Listing Manager with photo previews, pricing types (Buy/Rent/Book/Quote), and city tags.
- Incoming client booking requests manager (Accept / Decline / WhatsApp Quote).
- Performance & earnings analytics in PKR.

---

### 6. 🛡️ Admin Master Control Room (`/admin`)
- Platform-wide GMV (Gross Merchandise Value) in PKR.
- 5% Commission earnings tracker.
- Vendor verification and compliance audit table.
- Transaction logs with local payment channels (JazzCash, EasyPaisa, Raast).

---

### 7. 🕊️ Dedicated Janazah & Bereavement Services (`/janazah-services`)
- **Dignified & Respectful Interface**: Sober color palette and Quranic condolences without celebratory animations.
- **24/7 Emergency Dispatch Helpline**: `+92 312 9998877`.
- **Essential Bereavement Packages**:
  - 90-minute rapid dispatch shamiana tent, 80 clean folding chairs, prayer carpets (Safain), and sound PA systems for Janazah prayers.
  - Mobile mortuary temperature-controlled body chillers (Mayyat chiller) and ambulance transport.
  - Soyem & Quran Khwani package: 30 Holy Quran Siparay in velvet covers, rehal stands, grave floral chadar, and cooked degh distribution takeaway boxes.

---

### 8. 💬 Ask Mehfilo AI Advisor (Floating Widget)
- Omnipresent floating assistant in the bottom-right corner.
- Powered by Groq AI (`/api/ai-chat`) to answer Pakistani event inquiries:
  - Degh headcount calculations (1 degh serves 35-40 adults).
  - Shadi ceremony sequencing (Dholki, Mayun, Mehndi, Barat, Walima).
  - Money-saving negotiation tips.

---

## 🛠️ Tech Stack
- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4 & custom Pakistani design tokens
- **AI Integration**: Groq API (`qwen/qwen3.8-27b` / `openai/gpt-oss-120b`)
- **Icons**: Lucide React
- **Animations & Effects**: Canvas Confetti, CSS glassmorphism, micro-transitions
- **Localization**: PKR currency formatting, Roman Urdu search normalizer, dual English/Urdu support, WhatsApp deep links.

---

## 💻 Running Locally

1. Clone or navigate to the project directory:
   ```bash
   cd "C:\Users\FIVE STAR COMPUTER\Desktop\EventManager"
   ```

2. Environment variables are configured in `.env.local`:
   ```env
   GROQ_API_KEY=your_groq_api_key
   NEXT_PUBLIC_APP_NAME=Mehfilo
   NEXT_PUBLIC_APP_TAGLINE="Har Event, Sab Kuch Ek Jagah."
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.
