from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import numpy as np
import os
import google.generativeai as genai
from typing import List, Optional, Dict
import io
from datetime import datetime

app = FastAPI()

# Enable CORS - Robust Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load data
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(BASE_DIR, "data", "budget_data.csv")

def load_data():
    if not os.path.exists(DATA_PATH):
        return pd.DataFrame()
    try:
        df = pd.read_csv(DATA_PATH)
        if not df.empty:
            df['amount'] = pd.to_numeric(df['amount'], errors='coerce').fillna(0)
            df['market_reference_price'] = pd.to_numeric(df.get('market_reference_price', 0), errors='coerce').fillna(df['amount'])
            df['date'] = pd.to_datetime(df['date'], errors='coerce')
            df['vendor_registration_date'] = pd.to_datetime(df.get('vendor_registration_date', '2020-01-01'), errors='coerce')
            df['bidders_count'] = pd.to_numeric(df.get('bidders_count', 1), errors='coerce').fillna(1)
            df['department_budget'] = pd.to_numeric(df.get('department_budget', 0), errors='coerce').fillna(0)
            df['department_actual_spend'] = pd.to_numeric(df.get('department_actual_spend', 0), errors='coerce').fillna(0)
            df['bid_submission_window_days'] = pd.to_numeric(df.get('bid_submission_window_days', 30), errors='coerce').fillna(30)
        return df
    except Exception as e:
        print(f"Error loading CSV: {e}")
        return pd.DataFrame()

class Query(BaseModel):
    prompt: str

# Robust Forensic Engine
def calculate_risk_scores(df):
    if df.empty: return df
    
    # Initialize target columns
    df['risk_score'] = 0
    df['risk_reasons'] = ""
    df['risk_level'] = "LOW"
    
    # Sorting for time-based rules
    df = df.sort_values(['vendor', 'date']).reset_index(drop=True)

    for idx, row in df.iterrows():
        reasons = []
        score = 0
        
        # Rule 1: Price Inflation
        m_ref = row['market_reference_price']
        if m_ref > 0:
            ratio = row['amount'] / m_ref
            if ratio > 3.0: 
                score += 25
                reasons.append(f"Price Inflation (CRITICAL): {ratio:.1f}x market rate")
            elif ratio > 2.0:
                score += 20
                reasons.append(f"Price Inflation (HIGH): {ratio:.1f}x market rate")
            elif ratio > 1.5:
                score += 15
                reasons.append(f"Price Inflation (MEDIUM): {ratio:.1f}x market rate")

        # Rule 2: Vendor Concentration
        dept_mask = df['department'] == row['department']
        total_dept_count = dept_mask.sum()
        if total_dept_count > 0:
            vendor_count = ((df['department'] == row['department']) & (df['vendor'] == row['vendor'])).sum()
            concentration = (vendor_count / total_dept_count) * 100
            if concentration > 70:
                score += 20
                reasons.append(f"Vendor Monopoly (CRITICAL): {concentration:.0f}% share")
            elif concentration > 50:
                score += 15
                reasons.append(f"Vendor Concentration (HIGH): {concentration:.0f}% share")

        # Rule 3: Sole Source
        if str(row.get('procurement_method', '')).lower() in ['sole_source', 'direct']:
            if row['amount'] > 500000:
                score += 15
                reasons.append("Sole Source Abuse (CRITICAL)")
            elif row['amount'] > 100000:
                score += 10
                reasons.append("Sole Source Abuse (HIGH)")

        # Rule 4: Split Purchasing
        # Simplified for performance
        near_threshold = df[
            (df['vendor'] == row['vendor']) & 
            (df['amount'] >= 85000) & (df['amount'] < 100000)
        ]
        if len(near_threshold) >= 3:
            score += 15
            reasons.append(f"Split Purchasing (CRITICAL): {len(near_threshold)} cluster")

        # Rule 5: Ghost Vendor
        if pd.notnull(row['date']) and pd.notnull(row['vendor_registration_date']):
            age = (row['date'] - row['vendor_registration_date']).days
            if 0 <= age < 30:
                score += 20
                reasons.append(f"Ghost Vendor (CRITICAL): {age} days old")
            elif 0 <= age < 90:
                score += 14
                reasons.append(f"Ghost Vendor (HIGH): {age} days old")

        # Finalize
        df.at[idx, 'risk_score'] = min(score, 100)
        df.at[idx, 'risk_reasons'] = "; ".join(reasons)
        df.at[idx, 'risk_level'] = 'CRITICAL' if score >= 76 else 'HIGH' if score >= 51 else 'MEDIUM' if score >= 26 else 'LOW'

    return df

@app.get("/summary")
def get_summary():
    try:
        df = load_data()
        if df.empty: return {"total_budget": 0, "avg_risk": 0, "high_risk_count": 0, "department_spending": {}, "risk_by_department": {}, "benford": {"observed": {}, "expected": {}, "chi_squared": 0, "suspicious": False}, "sdg_metrics": {"transparency": 0, "anti_corruption": 0, "public_trust": 0}}
        
        df = calculate_risk_scores(df)
        
        # Benford
        amounts = df['amount'].values
        first_digits = [int(str(abs(a))[0]) for a in amounts if a >= 1]
        total = len(first_digits) or 1
        observed = {d: (first_digits.count(d)/total)*100 for d in range(1, 10)}
        expected = {1:30.1, 2:17.6, 3:12.5, 4:9.7, 5:7.9, 6:6.7, 7:5.8, 8:5.1, 9:4.6}
        chi_sq = sum([total * ((observed[d]/100 - expected[d]/100)**2) / (expected[d]/100) for d in range(1, 10)])

        # SDG
        open_bidding = len(df[df.get('procurement_method', '').astype(str).str.lower().isin(['open', 'competitive'])])
        transparency = round((open_bidding / len(df)) * 100)
        dept_risk = df.groupby('department')['risk_score'].mean()
        anti_corr = round((len(dept_risk[dept_risk < 30]) / len(dept_risk)) * 100) if len(dept_risk) > 0 else 0

        return {
            "total_budget": float(df['amount'].sum()),
            "avg_risk": float(df['risk_score'].mean()),
            "high_risk_count": int((df['risk_score'] > 70).sum()),
            "department_spending": df.groupby('department')['amount'].sum().to_dict(),
            "risk_by_department": dept_risk.to_dict(),
            "benford": {"observed": observed, "expected": expected, "chi_squared": chi_sq, "suspicious": chi_sq > 15.5},
            "sdg_metrics": {"transparency": transparency, "anti_corruption": anti_corr, "public_trust": round(100-df['risk_score'].mean())}
        }
    except Exception as e:
        print(f"Summary Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/transactions")
def get_transactions(risk_threshold: int = 0):
    try:
        df = load_data()
        if df.empty: return []
        df = calculate_risk_scores(df)
        res = df[df['risk_score'] >= risk_threshold].sort_values('risk_score', ascending=False)
        # Convert dates to string for JSON
        res['date'] = res['date'].dt.strftime('%Y-%m-%d')
        res['vendor_registration_date'] = res['vendor_registration_date'].dt.strftime('%Y-%m-%d')
        return res.replace([np.inf, -np.inf], np.nan).fillna(0).to_dict(orient='records')
    except Exception as e:
        print(f"TX Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze-deep")
async def deep_analysis(query: Query):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key: return {"answer": "Key missing."}
    df = load_data()
    df = calculate_risk_scores(df)
    high = df[df['risk_score'] > 50].head(10)
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-flash-latest')
    prompt = f"Forensic audit of these suspicious items: {high[['vendor', 'amount', 'risk_reasons']].to_json()}"
    response = model.generate_content(prompt)
    return {"answer": response.text}

@app.post("/query")
async def chat_query(query: Query):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key: return {"answer": "Key missing."}
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-flash-latest')
    response = model.generate_content([f"Auditor bot query", query.prompt])
    return {"answer": response.text}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
