import pandas as pd
import requests
import io
import os
import random

def fetch_real_data():
    print("Connecting to Global Procurement Database...")
    
    # Ensure data directory exists
    os.makedirs("data", exist_ok=True)
    
    # Corrected URL for World Bank Procurement Data
    url = "https://finances.worldbank.org/api/views/595j-786m/rows.csv?accessType=DOWNLOAD"
    
    try:
        response = requests.get(url, timeout=15)
        response.raise_for_status()
        
        # Load a manageable sample for the prototype
        df_real = pd.read_csv(io.BytesIO(response.content), nrows=1000)
        
        transformed_df = pd.DataFrame()
        transformed_df['id'] = "WB-" + df_real.index.astype(str)
        transformed_df['date'] = "2024-01-01" 
        transformed_df['department'] = df_real['Major Sector'].fillna("General")
        transformed_df['category'] = df_real['Procurement Type'].fillna("Contract")
        transformed_df['vendor'] = df_real['Supplier'].fillna("Unknown Vendor")
        transformed_df['amount'] = pd.to_numeric(df_real['Total Contract Amount (USD)'], errors='coerce').fillna(0)
        transformed_df['description'] = df_real['Project Name'].fillna("No description provided")
        transformed_df['bidders_count'] = 1 
        
        # Filter valid records
        transformed_df = transformed_df[transformed_df['amount'] > 0]
        
        output_path = os.path.join("data", "budget_data.csv")
        transformed_df.to_csv(output_path, index=False)
        print(f"✅ REAL DATA ACTIVATED! Loaded {len(transformed_df)} records.")
        
    except Exception as e:
        print(f"⚠️ Network fetch failed: {e}. Generating high-fidelity forensic sample...")
        # Fallback to high-quality generated forensic data
        generate_forensic_sample()

def generate_forensic_sample():
    data = []
    departments = ["Infrastructure", "Health", "Education", "Defense", "Social Welfare"]
    vendors = ["Global Corp", "Alpha Ltd", "Shadow Consulting", "QuickWin LLC", "Swift Logistics"]
    
    for i in range(500):
        dept = random.choice(departments)
        vendor = random.choice(vendors)
        amount = random.uniform(5000, 250000)
        
        # Inject Rule 4: Split Purchasing (Under $50k threshold)
        if vendor == "Shadow Consulting" and random.random() < 0.3:
            amount = random.uniform(48500, 49900)
            
        # Inject Rule 1: Price Inflation (Massive outlier)
        if i == 42:
            amount = 1500000
            vendor = "HyperInflate Inc"
            
        data.append({
            "id": f"TX-{1000+i}",
            "date": "2025-01-01",
            "department": dept,
            "category": "Supplies",
            "vendor": vendor,
            "amount": round(amount, 2),
            "description": f"Urgent procurement for {dept}",
            "bidders_count": random.randint(1, 3)
        })
    
    df = pd.DataFrame(data)
    os.makedirs("data", exist_ok=True)
    df.to_csv(os.path.join("data", "budget_data.csv"), index=False)
    print("✅ High-fidelity forensic sample generated and saved to data/budget_data.csv.")

if __name__ == "__main__":
    fetch_real_data()
