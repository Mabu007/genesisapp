# Genesis Customer App

A premium, mobile-first Progressive Web App for Genesis Best Service.

This repository is a separate product from the Genesis marketing website. The existing website is not modified by this project.

## Experience

- App-style navigation across Home, Photo Check, Services, Our Work and Contact.
- Mobile bottom navigation and a desktop navigation rail.
- Guided three-step plumbing photo assessment.
- Browser-side image resizing before the image is sent to the AI endpoint.
- Preliminary OpenRouter vision assessment with visible observations, possible causes, suggested urgency and safe next steps.
- Share the report and compressed photo through the device share sheet. WhatsApp Click-to-Chat fallback opens a prepared message and asks the customer to attach the image manually.
- PWA install button: uses the supported browser install prompt when available and shows the iOS Safari Add to Home Screen instructions otherwise.
- Service worker caches the app shell for repeat visits and offline access to the interface. AI assessment still requires an internet connection.
- No customer account or public photo gallery.

## Stack

Static HTML, CSS and vanilla JavaScript, plus one Vercel Node.js serverless function. No framework, build step, client-side AI key or heavy runtime dependency.

## Run locally

Use Node.js 18 or newer with the Vercel CLI:

    npm install --global vercel
    vercel dev

Copy the values from .env.example into .env.local for local AI assessment.

## Vercel setup

1. Import the Mabu007/genesisapp repository as a new Vercel project. Do not connect it to the existing genesis-best-service project.
2. Set the project root to the repository root.
3. Add OPENROUTER_API_KEY and OPENROUTER_MODEL to Preview and Production environments.
4. Choose a vision-capable OpenRouter model that also supports JSON mode.
5. Deploy and test on the deployed HTTPS domain.

The existing website's Vercel environment variables do not automatically transfer to this new Vercel project. The app can render without them, but the photo assessment endpoint will return a setup message until they are configured.

## Important behaviour and limitations

- The report is a cautious AI-assisted visual first look, not a confirmed diagnosis, quotation or substitute for an on-site plumber.
- The customer must explicitly choose to share the report. The app does not silently send images or messages.
- WhatsApp Click-to-Chat cannot automatically attach a file. When the browser supports file sharing, the app opens the native share sheet with the report and image. Otherwise the customer is prompted to attach the photo in WhatsApp.
- The app captures name, WhatsApp number and area in the report that the customer chooses to send. This initial version does not write customer records to a CRM or database.
- PWA installation behaviour differs by browser. Supported Android browsers can show a native install prompt; on iOS the customer uses Safari Share, then Add to Home Screen.
- The service worker caches the app interface, not the AI endpoint. A cached app shell can open offline, but photo assessments and WhatsApp actions require connectivity.
- The current in-memory API rate limit is best-effort and may not be shared across serverless instances. Add a persistent rate limiter or firewall before high-volume campaigns.

## Branding

The app carries the Genesis identity:
- Electric Cyan #00BFFF
- Bright Azure #0088EE
- Deep Cobalt #0044AA
- Pure White #FFFFFF
- Brushed Silver #D4D7DC
- Steel Gray #8E939B
- Dark Charcoal #3A3D42
- Pitch Black #050505

Typography uses Michroma for display headings, Chakra Petch for interface labels and buttons, and Montserrat for body copy.
