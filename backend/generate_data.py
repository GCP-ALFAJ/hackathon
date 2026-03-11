import pandas as pd
import random
from datetime import datetime, timedelta

# Departments and Categories
DEPARTMENTS = ["Education", "Healthcare", "Infrastructure", "Defense", "Agriculture", "Social Welfare"]
CATEGORIES = ["Supplies", "Maintenance", "New Construction", "Equipment", "Consulting Services"]

# Risk Patterns (Internal)
# 1. Round-number bidding (e.g., exactly $1,000,000)
# 2. Split purchases (multiple small amounts to same vendor to bypass audit limits)
# 3. Ghost vendors (unknown/new vendors with high contracts)
# 4. Single source (only one bidder)

def generate_mock_data(n=1000):
    data = []
    vendors = ["Global Tech Ltd", "Urban Builders Inc", "Swift Logistics", "HealCare Solutions", "EduSource Group", "Modern Roads Co"]
    
    for i in range(n):
        dept = random.choice(DEPARTMENTS)
        cat = random.choice(CATEGORIES)
        vendor = random.choice(vendors)
        date = datetime(2025, 1, 1) + timedelta(days=random.randint(0, 365))
        amount = round(random.uniform(5000, 500000), 2)
        
        # Injecting suspicious patterns
        risk_flags = []
        
        # 1. Round Number (Suspicious)
        if random.random() < 0.05:
            amount = float(random.choice([100000, 250000, 500000, 1000000]))
            risk_flags.append("Round Number Transaction")
            
        # 2. Split Purchase (Suspicious)
        # We can simulate this by having the same vendor/dept on the same day for amounts just under a threshold (e.g., 50k)
        if random.random() < 0.03:
            vendor = "Shadow Consulting"
            amount = 49500.00
            date = datetime(2025, 6, 15)
            risk_flags.append("Possible Split Purchase")

        # 3. High Value for Specific Vendor
        if vendor == "Shadow Consulting" and amount > 40000:
             risk_flags.append("High Value Vendor")

        data.append({
            "id": f"TX-{10000+i}",
            "date": date.strftime("%Y-%m-%d"),
            "department": dept,
            "category": cat,
            "vendor": vendor,
            "amount": amount,
            "description": f"Purchase of {cat} for {dept}",
            "bidders_count": random.randint(1, 5) if "Single Source" not in risk_flags else 1,
            "risk_score": 0 # Backend will calculate this
        })
        
    df = pd.DataFrame(data)
    df.to_csv("data/budget_data.csv", index=False)
    print(f"Generated {n} transactions in data/budget_data.csv")

if __name__ == "__main__":
    generate_mock_data()
