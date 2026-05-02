# Dental Tooth Numbering — Interactive 3D Model

An interactive 3D dental education tool built for dental assistant training programs. Students can explore all 32 teeth by UNS numbering, rotate the 3D model, identify teeth in explore mode, and test themselves in quiz mode.

---

## What This Is

- **Framework:** React 19 + TypeScript
- **3D Engine:** Three.js with OrbitControls
- **Styling:** Tailwind CSS 4 + shadcn/ui
- **Build Tool:** Vite

---

## Features

- Interactive 3D dental model (rotate, zoom, pan)
- Explore mode — tap any tooth to see its UNS number, name, type, arch, and clinical note
- Quiz mode — identify highlighted teeth by clicking the correct one
- UNS number list with all 32 teeth
- Mobile-responsive with collapsible bottom drawer
- One-time onboarding hint overlay (drag/rotate/zoom instructions)

---

## How to Run It Locally

You will need **Node.js** installed on your computer. Download it from [nodejs.org](https://nodejs.org) (choose the LTS version).

Then open a terminal, navigate to this folder, and run:

```bash
# 1. Install dependencies (only needed once)
npm install -g pnpm
pnpm install

# 2. Start the development server
pnpm dev
```

Open your browser to `http://localhost:3000` and you'll see the app running.

---

## How to Make Changes

All the editable source files are in the `client/src/` folder:

| File / Folder | What it controls |
|---|---|
| `client/src/index.css` | Colors, fonts, global styles |
| `client/src/lib/toothData.ts` | All tooth data (names, clinical notes, types) |
| `client/src/components/DentalCanvas.tsx` | The 3D model and interaction logic |
| `client/src/components/FlashcardPanel.tsx` | The tooth details panel |
| `client/src/components/QuizPanel.tsx` | The quiz mode logic |
| `client/src/pages/Home.tsx` | Overall page layout |

### Changing Colors
Open `client/src/index.css` and look for the CSS variables at the top. The main brand colors are:
- `#EA5E86` — fuchsia/pink accent
- `#5E69FF` — cobalt blue
- `#47B5A8` — teal
- `#0d1128` — dark navy background

### Changing Tooth Data
Open `client/src/lib/toothData.ts` — each tooth has a name, type, arch, side, roots count, quadrant, and clinical note. Edit any of these values directly.

---

## How to Build for Deployment

```bash
pnpm build
```

This creates a `dist/` folder with the compiled app. Upload the contents of `dist/` to any web host (Netlify, Vercel, your own server, etc.).

---

## How to Deploy to Netlify (Free)

1. Go to [netlify.com](https://netlify.com) and create a free account
2. Run `pnpm build` to create the `dist/` folder
3. Drag and drop the `dist/` folder onto the Netlify dashboard
4. Your app is live instantly with a free URL

---

## Embedding in Another Website

Once deployed, you can embed it in any website using an iframe:

```html
<iframe
  src="https://YOUR-DEPLOYED-URL.com"
  width="100%"
  height="700px"
  style="border: none; border-radius: 12px; display: block;"
  allow="fullscreen"
  title="Interactive Dental Tooth Numbering Model"
></iframe>
```

---

## Getting Help

This project was built with [Manus](https://manus.im). You can import this project into a Manus workspace and ask it to make changes in plain English — no coding required.

For developer handoff, any React developer can pick this up and work with it directly.
