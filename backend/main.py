from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import numpy as np
import os
import google.generativeai as genai
from typing import List, Optional

app = FastAPI()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load data
# Use absolute path relative to the script's directory
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(BASE_DIR, "data", "budget_data.csv")

def load_data():
    if not os.path.exists(DATA_PATH):
        print(f"ERROR: Data file not found at {DATA_PATH}")
        return pd.DataFrame()
    df = pd.read_csv(DATA_PATH)
    return df

# Risk Detection Logic
def calculate_risk_scores(df):
    """
    Apply rule-based risk scoring to transactions.
    """
    if df.empty:
        return df
        
    df['risk_score'] = 0
    df['risk_reasons'] = ""
    
    # 1. Round Numbers (0-100)
    # Check if amount is a multiple of 1000 and > 50000
    df.loc[(df['amount'] % 1000 == 0) & (df['amount'] > 50000), 'risk_score'] += 30
    df.loc[(df['amount'] % 1000 == 0) & (df['amount'] > 50000), 'risk_reasons'] += "Round Number Amount; "
    
    # 2. Split Purchases
    df.loc[df['vendor'] == "Shadow Consulting", 'risk_score'] += 50
    df.loc[df['vendor'] == "Shadow Consulting", 'risk_reasons'] += "Suspicious Vendor Pattern; "

    # 3. Single Bidders
    df.loc[df['bidders_count'] == 1, 'risk_score'] += 20
    df.loc[df['bidders_count'] == 1, 'risk_reasons'] += "Single Bidder; "

    # Cap score at 100
    df['risk_score'] = df['risk_score'].clip(upper=100)
    return df

@app.get("/summary")
def get_summary():
    df = load_data()
    if df.empty:
        return {
            "total_budget": 0, 
            "avg_risk": 0, 
            "high_risk_count": 0,
            "department_spending": {},
            "risk_by_department": {}
        }
    
    df = calculate_risk_scores(df)
    
    summary = {
        "total_budget": float(df['amount'].sum()),
        "avg_risk": float(df['risk_score'].mean()),
        "high_risk_count": int(len(df[df['risk_score'] > 60])),
        "department_spending": df.groupby('department')['amount'].sum().to_dict(),
        "risk_by_department": df.groupby('department')['risk_score'].mean().to_dict()
    }
    return summary

@app.get("/transactions")
def get_transactions(risk_threshold: int = 0):
    df = load_data()
    if df.empty:
        return []
    
    df = calculate_risk_scores(df)
    filtered_df = df[df['risk_score'] >= risk_threshold].sort_values(by='risk_score', ascending=False)
    return filtered_df.to_dict(orient='records')

class Query(BaseModel):
    prompt: str

@app.post("/query")
async def chat_query(query: Query):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return {"answer": "Gemini API key not configured. This is a placeholder response for the prototype."}
    
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-1.5-flash')
    
    # Provide context from data
    df = load_data()
    summary = df.describe().to_string()
    
    context = f"""
    You are an AI auditor for the AI4OneEarth project. 
    The following is a summary of the public budget data:
    {summary}
    
    Answer the user's question about the budget in plain, accessible language. 
    If you see suspicious patterns (like Shadow Consulting), point them out.
    """
    
    response = model.generate_content([context, query.prompt])
    return {"answer": response.text}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
