# AI-Powered Public Budget Transparency & Corruption Risk Detector
## SDG 16: Peace, Justice, and Strong Institutions

This prototype is built for the **AI Tool Challenge 2026 (AI4OneEarth)**. It addresses the global crisis of corruption by providing a transparent, AI-driven platform to monitor public spending and detect suspicious patterns.

### Core Features
- **AI Risk Engine**: Automatically flags suspicious transactions based on rule-based scoring (Round numbers, Single Bidders, Split Purchases).
- **Transparency Dashboard**: Visualizes budget distribution across departments and categories.
- **Citizen AI Assistant**: Uses Google Gemini to translate complex budget data into plain language for citizens and journalists.
- **SDG Impact Tracker**: Monitors progress towards transparent and accountable governance.

### Project Structure
- `backend/`: FastAPI server and Risk Detection logic.
- `frontend/`: React (TypeScript) dashboard built with Tailwind CSS and Recharts.
- `data/`: Mock budget data generator and CSV storage.

### Setup Instructions

#### 1. Environment Configuration
Set your Google Gemini API Key:
```bash
# Windows
set GEMINI_API_KEY=your_api_key

# Linux/Mac
export GEMINI_API_KEY=your_api_key
```

#### 2. Backend Setup
```bash
pip install fastapi uvicorn pandas google-generativeai
python backend/main.py
```

#### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Why This Matters
Corruption steals $2.6 Trillion annually. This tool empowers citizens and journalists to act as auditors, ensuring that public funds reach the communities they are intended for.
