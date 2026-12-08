# CP Sentinel

A free, cross-platform Competitive Programming Contest Notifier and Attendance Tracker. Built as a Progressive Web App (PWA) for installation on Android, iOS, Windows, macOS, and Linux.

## Features

- **Multi-Platform Contest Feed**: Aggregates contests from Codeforces, CodeChef, AtCoder, and LeetCode
- **Two-Stage Notification System**:
  - Customizable primary alarm (1-4 hours before contest)
  - Mandatory 10-minute pre-start alarm
- **Offline-First**: Works offline with IndexedDB storage
- **Participation Tracker**: Record attended/missed contests with statistics and charts
- **PWA Support**: Install as a native app on any platform
- **Light/Dark Theme**: Automatic system detection or manual override
- **Zero Cost**: Free to build, host, and run

## Tech Stack

- **Framework**: Next.js 15 (React 19) with TypeScript
- **Styling**: Tailwind CSS 4
- **PWA**: next-pwa with Workbox
- **Storage**: IndexedDB via idb
- **Charts**: Recharts
- **Date Handling**: date-fns
- **APIs**: Codeforces API, Kontests API

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
cd cp-sentinel
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Building for Production

```bash
npm run build
```

The static export will be in the `out/` directory.

## Deployment

### Vercel (Recommended)

1. Push your code to a Git repository (GitHub, GitLab, Bitbucket)
2. Import the project in [Vercel](https://vercel.com/new)
3. Vercel will auto-detect Next.js and configure the build
4. Deploy!

**Note**: Since this uses `output: 'export'`, you'll get a static site that works perfectly on Vercel's free tier.

### Netlify

1. Push your code to a Git repository
2. Connect to [Netlify](https://app.netlify.com/start)
3. Build command: `npm run build`
4. Publish directory: `out`
5. Deploy!

### GitHub Pages

1. Enable GitHub Pages in repository settings
2. Use GitHub Actions for deployment:

```yaml
# .github/workflows/deploy.yml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run build
      - uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./out
```

### Render

1. Push your code to a Git repository (GitHub, GitLab, Bitbucket)
2. Go to [Render Dashboard](https://dashboard.render.com/) → **New +** → **Static Site**
3. Connect your repository
4. Configure:
   - **Build Command**: `npm run build`
   - **Publish Directory**: `out`
5. Click **Create Static Site**
6. Your app will be live at `https://<your-app>.onrender.com`

**Infrastructure as Code**: A `render.yaml` is included in the repo root. You can also use **Blueprint** deployments:
1. Dashboard → **New +** → **Blueprint**
2. Select your repo — Render reads `render.yaml` automatically

> **Note**: Render provides free HTTPS on `*.onrender.com`, which is required for PWA features (Service Workers, install prompts) to work properly.

## PWA Installation

### Desktop (Chrome/Edge)
1. Open the app in Chrome/Edge
2. Click the install icon in the address bar
3. Click "Install"

### Android (Chrome)
1. Open the app in Chrome
2. Tap the menu (⋮) → "Add to Home screen"
3. Tap "Add"

### iOS (Safari)
1. Open the app in Safari
2. Tap the Share button → "Add to Home Screen"
3. Tap "Add"

## Configuration

### Environment Variables

No environment variables required for basic operation.

### Customizing Platform APIs

Edit `src/lib/contest-api.ts` to add/remove contest sources.

## Project Structure

```
cp-sentinel/
├── public/
│   ├── sw.js              # Service Worker
│   ├── manifest.json      # PWA Manifest
│   └── icon-*.png         # PWA Icons
├── src/
│   ├── app/
│   │   ├── page.tsx       # Contest feed
│   │   ├── tracker/       # Participation tracker
│   │   ├── settings/      # Settings page
│   │   ├── layout.tsx     # Root layout
│   │   ├── providers.tsx  # Context providers
│   │   └── globals.css    # Global styles
│   ├── components/
│   │   ├── ContestCard.tsx
│   │   ├── FilterChips.tsx
│   │   └── Navigation.tsx
│   ├── lib/
│   │   ├── contest-api.ts # Contest fetching
│   │   ├── storage.ts     # IndexedDB operations
│   │   └── notifications.ts # Notification logic
│   └── types/
│       └── contest.ts     # TypeScript types
├── next.config.ts         # Next.js + PWA config
├── tsconfig.json          # TypeScript config
└── package.json
```

## Browser Support

- Chrome 80+
- Firefox 75+
- Safari 14+
- Edge 80+

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - feel free to use this for personal or commercial projects.

## Acknowledgments

- [Codeforces API](https://codeforces.com/apiHelp)
- [Kontests API](https://kontests.net/api)
- [AtCoder](https://atcoder.jp/)
- [CodeChef](https://www.codechef.com/)
- [LeetCode](https://leetcode.com/)