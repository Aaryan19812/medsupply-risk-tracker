# MedRoute AI 🚚 🌍 ⏱ 💰

**MedRoute AI** is a next-generation logistics optimizer for critical medical supply chains. Designed as a high-fidelity, human-centered dashboard, it resolves shipping trajectories, calculates cost-time-risk balances, and generates expert explanation models for global pharmaceutical distribution.

---

## Key Features

1. **Dual Logistics Routing Engine**: Integrates live **Searoutes API** (maritime distance, geometry, duration) and **Global Freight API** (port lookup, LOCODE resolving) with a smart local geodesic router fallback.
2. **Deterministic Route Scoring**: Programmatic route classification into Recommended (Best), Fastest, and Cheapest paths using a weighted trade-off algorithm.
3. **AI Trade-Off Explainer**: OpenAI GPT-powered analysis detailing why routes are chosen, with a backup local expert-expert rule system.
4. **Interactive Global Chart**: Seamless client-side vector tracking on Leaflet Maps with distinct color coding, route hovering, and selector callbacks.

---

## Tech Stack

- **Frontend**: Next.js (React) App Router
- **Styling**: Tailwind CSS v4 & custom glassmorphism panels
- **Mapping**: Leaflet JS
- **Backend API**: Next.js Node API routes
- **AI**: OpenAI GPT API

---

## Setup & Running Locally

Since the host environment may not have a global installation of Node.js, a local runtime is deployed inside the `node-env/` folder. All commands **must** prepended with this path.

### 1. Initialize the Environment Path
In your terminal session, run:
```bash
export PATH=$(pwd)/node-env/node-v20.15.0-darwin-x64/bin:$PATH
```

### 2. Install Project Dependencies
Dependencies are already initialized. To verify or reinstall:
```bash
npm install
```

### 3. Add API Keys
Create a `.env.local` file in the root directory:
```bash
touch .env.local
```

Add your credentials:
```env
SEAROUTES_API_KEY=your_searoutes_api_key_here
GLOBAL_FREIGHT_API_KEY=your_global_freight_api_key_here
OPENAI_API_KEY=your_openai_api_key_here
```

### 4. Launch the Development Server
Run the local next server:
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser to view the application.

---

## Graceful Fallback Architecture

MedRoute AI is designed to run out-of-the-box **without external keys**:

- **Location Resolution**: User destination inputs are resolved using **OpenStreetMap Nominatim API** (free, geocodes in real-time) or a fallback coordinate library.
- **Port Matching**: If Global Freight API key is omitted, it automatically calculates the nearest port from a list of major container terminals using **Haversine Geodetic calculations**.
- **Maritime Lines**: Lacking Searoutes, it routes shipping vessels dynamically around geographic obstacles (such as routing around Africa or using major canals) using coordinate interpolation.
- **AI Explainer**: Lacking an OpenAI key, it employs an internal rule-based logistics trade-off analyzer to write human-like expert paragraphs explaining speed-cost anomalies.

---

## Route Scoring Logic

To ensure absolute logistics predictability, route scoring is computed mathematically, not by AI:
$$\text{Score} = (0.5 \times \text{Normalized Cost}) + (0.4 \times \text{Normalized Time}) + (0.1 \times \text{Risk Penalty})$$

*A lower score indicates a more optimal route. Risk penalties are rated as low (1), medium (5), or high (10).*

---

## 2-Minute Demo Pitch Script

**Slide/View 1: The Hook**
> *"Every day, critical pharmaceuticals like Insulin and mRNA vaccines sit waiting in ports. When global health is on the line, logistics managers don't need a chat window; they need actionable intelligence. Welcome to MedRoute AI."*

**Slide/View 2: Interactive Specs & Map**
> *(Select "mRNA Vaccines" to "Japan" and click Optimize)*
> 
> *"Here, we select our cold-chain mRNA Vaccine originating in Brussels. MedRoute AI queries the Global Freight API to find the nearest shipping terminal, routes through the English Channel, and calculates transit times. As you hover over these routes on our dark-mode chart, you can visualize the shipping lanes directly."*

**Slide/View 3: The Scoring & Explanatory AI**
> *"Unlike basic route checkers, we don't guess. We compile and score standard canals, express bypasses, and historical transit lanes. Our Recommended Route balances a low $7,200 cost with a 14.8-day transit window, keeping pharmaceutical viability intact. Finally, our integrated AI agent translates these metrics into a clean paragraph summary explaining the tradeoffs. MedRoute AI makes global medical supply chains resilient, fast, and transparent."*
