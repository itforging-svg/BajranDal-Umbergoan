# Bajrang Dal — A4 Printable Forms Portal (Umargaon)

A bilingual (Hindi + English) web application for filling, capturing live photos, saving to **Convex DB**, and exporting/printing **A4-sized (`210mm × 297mm`)** PDFs for two distinct Bajrang Dal / VHP forms, hosted on **Cloudflare Workers**.

- **Live App (Cloudflare Workers):** https://bajrang-dal-forms.it-forging.workers.dev

---

## Features

- **Two Distinct A4 Printable Forms**
  1. **Form 1 — सदस्य - कार्यकर्ता परिचय प्रपत्र / Member Information Form** (`src/components/MemberInfoFormA4.tsx`)
     - Vishwa Hindu Parishad (Bajrang Dal) header with `form_preview_logo.jpeg`
     - Structured Current & Permanent Address (`City/Village`, `Taluka/District`, `State`, `Pincode`)
     - Mobile / WhatsApp numbers, Email ID, auto-calculated Age from Date of Birth
     - Personal Information, Qualification, Profession, Office Address, VHP Related Information (`Tenure`, `Position`, `Area`, `Training`), Reference, and Prankhand Signatories
  2. **Form 2 — सदस्यता आवेदन पत्र / Membership Application Form** (`src/components/MembershipAppFormA4.tsx`)
     - Bajrang Dal (`सेवा • सुरक्षा • संस्कार` — Umargaon, Khand Team) header & watermark (`logo.jpeg`)
     - Application ID, Date of Application, Membership Type
     - Personal Details, Contact Details, Education & Professional Details
     - 12-digit Aadhaar Number box grid + Front/Back/Other ID Proof image boxes
     - Declaration & For Office Use Only section

- **Live Mobile & Desktop Camera Capture** (`src/components/PhotoField.tsx`)
  - Take live photos via `getUserMedia` with front/back camera switching (`user` / `environment`)
  - Native mobile camera fallback and gallery upload support

- **A4 Print & PDF Export** (`src/lib/pdfExport.ts`)
  - **Download A4 PDF**: Generates a single-page `210mm × 297mm` `.pdf` ready for printing
  - **Print A4**: Clean `@media print` styling (`@page { size: A4 portrait; margin: 0; }`)

- **Convex DB + File Storage** (`convex/`)
  - Stores form records (`memberInfoForms`, `membershipApplications`) and uploaded photos/ID proofs via `generateUploadUrl`
  - Automatic `localStorage` fallback when `VITE_CONVEX_URL` is not configured

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4
- **PDF & Print:** `jspdf`, `html-to-image`
- **Database & Storage:** [Convex](https://convex.dev)
- **Hosting:** [Cloudflare Workers](https://workers.cloudflare.com/) (`@cloudflare/vite-plugin` + Wrangler)

---

## Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure Convex**
   ```bash
   npx convex dev
   ```
   This provisions your Convex deployment and writes `VITE_CONVEX_URL` to `.env.local`.

3. **Start the local dev server**
   ```bash
   npm run dev
   ```

---

## Build & Deploy to Cloudflare Workers

```bash
npm run build
npx wrangler deploy
```
