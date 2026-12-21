# CHITRASETU — PROMPT 1 OF 3
## Build the polished frontend foundation and photographer dashboard

You are working inside the already-open project folder named `ChitraSetu`. First inspect the existing files and package setup. Do not overwrite or delete existing work without understanding it. Implement directly in this folder.

### Product
Brand: **चित्रसेतु | ChitraSetu**
Tagline: **हर चेहरे तक, हर याद।**
A multi-tenant SaaS for individual photographers and photography studios. Photographers upload event photos; guests later scan an event QR, take a selfie, and find their own photos. This first prompt is for the frontend foundation and photographer dashboard, not the complete production backend.

### Required inputs
Read and use these files from the project root:
- `design-system.json`
- `public/data/image-manifest.json`

Treat `design-system.json` as the single source of truth for colors, typography, layout, navigation, themes, motion and demo dashboard data. Do not silently change its values.

### Design reference
The user supplied four dashboard screenshots in this conversation. Follow their visual language:
- clean premium SaaS dashboard
- persistent left sidebar and top header
- information-rich but uncluttered KPI cards
- analytics charts, activity panels and a readable data table
- bright, airy light mode and sophisticated dark mode
- consistent geometry in both themes

Sidebar MUST support both expanded and collapsed modes:
- expanded width 252px
- collapsed width 76px
- persist the preference
- show tooltips in collapsed mode
- use Lucide outline icons only

### Tech choices
Use the existing project stack if it is already established. If the folder is empty, scaffold:
- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui-compatible components
- Lucide React
- Recharts
- Framer Motion

Do not add Rust. Do not introduce a separate backend in this prompt. Keep code modular and type-safe.

### Screens to implement in this prompt
1. **Authentication entry screen**
   - ChitraSetu brand mark/wordmark and tagline
   - phone number input as the primary login/register method
   - clear `Continue with OTP` action
   - optional email OTP link/secondary method
   - polished OTP verification screen with six-digit input, resend countdown and edit-number action
   - after successful demo verification, collect name and studio/workspace name for new users
   - existing users proceed to dashboard
   - include a clearly labelled DEMO MODE OTP flow for local preview only
   - never claim an SMS was sent; never hardcode a production OTP
   - add comments/TODOs showing where Supabase Phone OTP will be connected later
   - explain in README that real SMS OTP requires Supabase Auth plus a configured SMS provider and credentials

2. **Photographer dashboard**
   - sidebar navigation from design-system.json
   - expanded/collapsed sidebar toggle
   - top header with global search, notifications, theme toggle and profile menu
   - welcome heading
   - four KPI cards using the exact demo values in the JSON
   - photo upload activity area chart
   - events-by-category donut chart
   - recent events panel using supplied image manifest
   - recent activity panel
   - storage overview panel
   - a recent events table with search/filter UI and realistic demo data
   - functional interactions for sidebar, theme, search, filters, profile menu and upload-demo dialog

3. **Responsive behavior**
   - desktop-first dashboard
   - tablet and mobile layouts must remain usable
   - on mobile, sidebar becomes a drawer; do not simply shrink desktop UI until unreadable

### Motion requirements
Use Framer Motion for polished, purposeful motion:
- page entrance and route transitions
- staggered dashboard card entrance
- sidebar expand/collapse
- modal/drawer transitions
- hover and press feedback
- chart and upload progress reveal
Motion should feel premium, not distracting. Respect `prefers-reduced-motion`.

### Images
Use the URLs and attribution metadata in `public/data/image-manifest.json`.
- Use the images as temporary demo content only.
- Build a reusable image component with graceful `onError` fallback.
- Never leave broken image icons or blank image cards.
- Do not hotlink additional images outside the manifest.
- Keep alt text meaningful.
- Document in README that external image rights/hotlink availability are not guaranteed and images must be replaced with owned/licensed assets before public launch.

### Engineering requirements
- Create reusable components, design tokens and theme provider.
- Light/dark toggle must preserve identical component geometry and layout.
- Persist theme and sidebar state locally.
- Use semantic HTML, accessible labels, keyboard focus states and contrast-aware colors.
- Avoid giant monolithic components.
- No fake backend claims. All dashboard metrics and authentication are clearly demo data/flows.
- Do not implement actual face recognition, real cloud uploads, real Google Drive OAuth, payments or production OTP in this prompt.
- Do not use Rust.
- Add loading, empty and error states where appropriate.
- Run lint/typecheck/build if scripts are available and fix errors.

### Deliverables
- Working frontend in the current project folder.
- `design-system.json` preserved.
- `public/data/image-manifest.json` preserved.
- `README.md` with setup instructions, implemented features, demo-only limitations and next integration points.
- A concise completion report listing files created, commands run, checks passed/failed and anything that still needs configuration.

### Acceptance criteria
The result should look like a polished, credible SaaS product rather than a generic admin template. It must visually match the supplied dashboard references, provide both sidebar states, support light and dark themes with identical layout, show real wedding-photo demo imagery with fallbacks, and have a working demo OTP journey. Do not claim the full SaaS is complete after this prompt.
