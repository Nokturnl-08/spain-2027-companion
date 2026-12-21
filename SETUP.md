# Spain 2027 — Road Trip Companion & Flight Scout Setup

Your personal mobile-first PWA for your **Sept 1 – Sept 30, 2027** Spain trip (SYD ⇄ BCN), plus an automated daily cloud flight scout that pings your Pixel 9 Pro XL on Discord whenever a matching flight ≤ **A$2,000 AUD** drops.

---

## 1. Run Locally Right Now (Windows PC)

Because the app uses zero build dependencies, you can run it immediately with Python:

```powershell
cd C:\Users\Poza\.gemini\antigravity\scratch\spain-2027-companion
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

---

## 2. Install on Your Google Pixel 9 Pro XL (Free via GitHub Pages)

1. Create a new **GitHub repository** (e.g. `spain-2027-companion` — can be public or private; GitHub Pages on free accounts works on public repos, or use Cloudflare Pages / Vercel for free private hosting).
2. Push this folder to GitHub:
   ```powershell
   git init
   git branch -M main
   git add .
   git commit -m "Initial Spain 2027 Companion PWA + Flight Scout"
   git remote add origin https://github.com/<YOUR_USERNAME>/spain-2027-companion.git
   git push -u origin main
   ```
3. In your GitHub repo: go to **Settings → Pages → Source** and choose **GitHub Actions**.
4. Wait ~1 minute for the **Deploy Spain 2027 PWA to GitHub Pages** workflow to finish, then open your live URL (`https://<YOUR_USERNAME>.github.io/spain-2027-companion/`) in **Chrome on your Pixel 9 Pro XL**.
5. Tap the **Install** button in the top bar (or Chrome menu `⋮` → **Add to Home screen** → **Install**). It will appear on your home screen like a native app and cache offline for your drive through Spain!

---

## 3. Turn On Automated Discord Flight Alerts (SYD ⇄ BCN, Sept 1–30, 2027 ≤ A$2,000)

### Step A: Create a Discord Webhook (1 minute)
1. In Discord, create a private personal server (or pick a channel like `#spain-flights`).
2. Tap the channel **Settings (gear icon) → Integrations → Webhooks → New Webhook**.
3. Copy the **Webhook URL**.

### Step B: Get a Free Flight API Key (2 minutes)
Pick **one** (SerpApi is the easiest and returns real Google Flights AUD prices across Qatar, Etihad, Virgin, Singapore, etc.):

- **Option 1 (Recommended): SerpApi Google Flights**
  - Sign up free at https://serpapi.com/ (free tier includes 100+ searches/month; 1 daily check = ~30/month).
  - Copy your **API Key** from the dashboard.
- **Option 2: Amadeus for Developers**
  - Sign up free at https://developers.amadeus.com/ and create an app to get `AMADEUS_CLIENT_ID` and `AMADEUS_CLIENT_SECRET`.

### Step C: Add Secrets to GitHub
In your GitHub repo, go to **Settings → Secrets and variables → Actions → New repository secret** and add:

| Secret Name | Value |
|---|---|
| `DISCORD_WEBHOOK_URL` | Your Discord webhook URL |
| `SERPAPI_API_KEY` | Your SerpApi API key *(or add `AMADEUS_CLIENT_ID` + `AMADEUS_CLIENT_SECRET`)* |

### Step D: Test It Right Now!
- **Locally (test your Discord ping immediately):**
  ```powershell
  $env:DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..."
  python flight_scout/scout.py --test-discord
  ```
- **On GitHub:** Go to **Actions → Daily Spain 2027 Flight Scout → Run workflow**.
  - Runs automatically every day at **9:00 AM Sydney time** even while your PC is off.
  - Only alerts Discord on **new** fares ≤ A$2,000 (or price drops of ≥ A$25).
  - Automatically updates `data/flights.json` so your Pixel app's **Flights** tab always displays the latest scan!
