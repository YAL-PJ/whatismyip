# What Is My IP?

A Next.js network-inspection page that identifies a visitor's public IP, enriches it with location and ISP data, and explores browser-visible private-address discovery.

## Overview

This project turns a common networking question into a focused demonstration of request-header handling, client-side API integration, and browser privacy constraints. I built the server/client data flow, IP enrichment and fallback behavior, WebRTC-based local-address detection, map integration, clipboard interactions, analytics events, and responsive interface.

The result is intentionally small: one page shows what a web application can infer about a connection while making degraded states—such as proxy ambiguity, failed enrichment, and browser-masked local addresses—visible to the user.

## Features

- Displays a public IP with location, ISP/organization, and ASN details.
- Attempts to identify a private IP or the browser-provided mDNS alias.
- Embeds an approximate location map when coordinates are available.
- Copies detected addresses to the clipboard and records copy events.
- Provides responsive loading, error, and privacy-limited states.

## Technical Highlights

- **Server-to-client IP handoff:** the async App Router page reads `x-real-ip` first, then the first `x-forwarded-for` value, and passes the result into the client component. These headers are proxy-provided and are not independently verified by the application.
- **Context-aware enrichment:** the client queries `ipapi.co` for the server-derived address when it is usable; on loopback or missing headers, it falls back to the API's caller-address endpoint. Failed requests produce an explicit `Unknown` state instead of preventing the page from rendering.
- **Privacy-aware WebRTC discovery:** an empty ICE configuration and a temporary data channel trigger candidate gathering without configured STUN servers. The implementation handles IPv4, full-form IPv6, mDNS masking, unsupported browsers, errors, and a three-second timeout.
- **Progressive UI states:** React state separates enrichment loading from private-address detection, while skeletons and guarded map rendering avoid presenting incomplete data as final.
- **Third-party boundaries:** IP enrichment is provided by `ipapi.co`; coordinates are sent to a Google Maps iframe; Google Analytics is loaded after the page becomes interactive. The repository contains no database or application-side persistence layer.
- **Static quality controls:** strict TypeScript settings, Next.js Core Web Vitals rules, TypeScript-aware ESLint configuration, and production build scripts provide compile-time and lint checks. No automated test suite is currently present.

## Architecture

```mermaid
flowchart LR
    R[Incoming request] --> S[Next.js server page]
    S -->|Proxy IP headers| C[React client component]
    C -->|IP lookup| I[ipapi.co]
    I -->|IP, location, ISP, ASN, coordinates| C
    C -->|ICE candidate gathering| W[Browser WebRTC]
    C -->|Coordinates| M[Google Maps iframe]
    C -->|Copy events| A[Google Analytics]
    C --> U[Rendered network details]
```

`src/app/page.tsx` owns request-header extraction. `ClientIPInfo.tsx` coordinates browser-side fetching, WebRTC discovery, UI state, clipboard behavior, and analytics. `MapComponent.tsx` isolates the map embed, while `globals.css` provides the responsive visual system.

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript 5 with strict checking
- Browser WebRTC and Clipboard APIs
- ipapi.co JSON API
- Google Maps embed and Google Analytics
- CSS with responsive layouts and animations
- ESLint 9 with Next.js Core Web Vitals and TypeScript rules

## Getting Started

Install the locked npm dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). In local development, proxy IP headers are normally absent or loopback, so public-IP enrichment falls back to the browser request made to `ipapi.co`.

Available verification and production commands:

```bash
npm run lint
npm run build
npm run start
```

The application requires browser network access to `ipapi.co`, Google Maps, Google Fonts, and Google Analytics for their corresponding functionality. Private-address results vary by browser because modern WebRTC implementations may expose an mDNS hostname or hide candidates entirely.

## Demo

Screenshot coming soon.

## Project Status

**Learning Project.** The implemented application is functional, but the repository has no automated tests or documented live deployment. Adding focused tests for header parsing, API failures, and ICE-candidate handling is the clearest next step.

## What I Learned

- IP detection behind a proxy is a trust-boundary problem: forwarded headers are useful deployment context, not intrinsically authoritative client identity.
- Combining server-derived context with browser-side fallback keeps local development useful without hiding how production proxy behavior differs.
- WebRTC local-address discovery is deliberately constrained by modern browser privacy protections, so mDNS and unavailable results must be treated as valid outcomes.
- External enrichment and mapping simplify a small application, but introduce availability, privacy, and network-policy dependencies that the interface and documentation should expose.
