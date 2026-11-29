---
name: Professional Networking Platform System
colors:
  surface: '#f9f9ff'
  surface-dim: '#d8dae2'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3fb'
  surface-container: '#ecedf6'
  surface-container-high: '#e6e8f0'
  surface-container-highest: '#e1e2ea'
  on-surface: '#191c21'
  on-surface-variant: '#414752'
  inverse-surface: '#2e3037'
  inverse-on-surface: '#eff0f9'
  outline: '#727783'
  outline-variant: '#c1c6d4'
  surface-tint: '#005eb5'
  primary: '#004e99'
  on-primary: '#ffffff'
  primary-container: '#0a66c2'
  on-primary-container: '#dbe6ff'
  inverse-primary: '#a8c8ff'
  secondary: '#006d3c'
  on-secondary: '#ffffff'
  secondary-container: '#97f7b6'
  on-secondary-container: '#007440'
  tertiary: '#833900'
  on-tertiary: '#ffffff'
  tertiary-container: '#a94b00'
  on-tertiary-container: '#ffe0d1'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d6e3ff'
  primary-fixed-dim: '#a8c8ff'
  on-primary-fixed: '#001b3d'
  on-primary-fixed-variant: '#00468a'
  secondary-fixed: '#97f7b6'
  secondary-fixed-dim: '#7cda9b'
  on-secondary-fixed: '#00210e'
  on-secondary-fixed-variant: '#00522c'
  tertiary-fixed: '#ffdbca'
  tertiary-fixed-dim: '#ffb68e'
  on-tertiary-fixed: '#331200'
  on-tertiary-fixed-variant: '#773300'
  background: '#f9f9ff'
  on-background: '#191c21'
  surface-variant: '#e1e2ea'
  surface-bg: '#F3F2EF'
  text-main: '#000000'
  text-muted: '#707070'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system is engineered for global professional networking, employment connections, and skill verification. The overarching brand personality is professional, trustworthy, and approachable, designed to instill absolute confidence among skilled workers, technicians, and enterprise recruiters alike. 

We embrace a **Corporate / Modern** design style, leaning heavily on clean layouts, structured information hierarchy, high-contrast readability, and proven system UI conventions. The visual narrative balances enterprise-grade reliability with human-centric warmth, ensuring that every touchpoint—from profile discovery to credential verification—feels secure, efficient, and modern.

## Colors

The color architecture is built on a foundation of deep corporate trust and verified growth. The primary deep professional blue (`#0A66C2`) commands authority and reliability across navigation headers and primary actions. The secondary vibrant emerald green (`#057642`) serves as an intentional accent for verified credentials, skill badges, and positive progression metrics.

Neutral tones range from crisp structural whites to a warm light gray background (`#F3F2EF`) that softens long reading sessions, paired with deep darks (`#000000` and `#707070`) for accessible, high-contrast typography.

## Typography

Typography relies entirely on **Inter**, ensuring optimal legibility across all global devices, operating systems, and screen resolutions. The type scale is strictly proportional, prioritizing scannability in dense data feeds, resume views, and messaging threads. 

Headlines utilize medium-to-semibold weights to establish clear hierarchy, while body text maintains an open, neutral stance to support prolonged professional reading.

## Layout & Spacing

The layout model employs a **fluid grid** system structured around a responsive 12-column framework. Spacing is governed by a consistent 4px/8px incremental rhythm, ensuring predictable alignment across complex dashboards, multi-column feeds, and profile views.

Breakpoints adapt fluidly: mobile viewports utilize compact 16px outer margins, tablets transition to two-column feed layouts with expanded gutters, and desktop environments orchestrate three-column layouts (left navigation, central feed, right-rail recommendations) anchored to a max-width container.

## Elevation & Depth

Depth is communicated through **subtle ambient shadows** combined with tonal surface layering. Rather than relying on heavy drop shadows, UI elements use diffused, low-opacity shadows tinted with the primary blue hue to maintain a polished, enterprise-grade feel. 

Cards and floating action menus sit on elevated planes (`z-1` through `z-3`) over the warm gray canvas, establishing a clear visual hierarchy between base backgrounds and interactive containers.

## Shapes

The shape language implements a **Soft** roundedness level (`roundedness: 1`), featuring a baseline 0.25rem border-radius for micro-elements, 0.5rem (`rounded-lg`) for standard cards and containers, and 0.75rem (`rounded-xl`) for prominent modal dialogs and featured profile headers. This restrained curvature avoids overly playful aesthetics while softening the rigid geometry of enterprise data tables.

## Components

- **Buttons:** Primary actions utilize the deep professional blue background with white text, slight roundedness, and a clear hover state. Secondary actions employ ghost styling with primary-colored borders and text.
- **Chips & Badges:** Used extensively for skill tags and verification statuses, leveraging the secondary emerald green (`#057642`) for verified badges and soft neutral backgrounds for standard skill categories.
- **Input Fields:** Clean, bordered text inputs featuring subtle focus rings in primary blue and clear, accessible inline label positioning.
- **Cards:** Structured container surfaces featuring white backgrounds, soft rounded corners, and minimal elevation shadows to encapsulate user posts, job listings, and profile summaries.
- **Lists & Feeds:** Compact, highly scannable list rows with clear separation borders and generous touch targets for mobile responsiveness.
- **Checkboxes & Radios:** High-contrast, standard-compliant selection controls ensuring accessibility across all user demographics.