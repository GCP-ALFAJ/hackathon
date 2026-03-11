import pandas as pd
import numpy as np
import random
from datetime import datetime, timedelta
import os

# Categories and their lognormal distribution parameters (mean, std of the log)
BASES = {
    'Medical Supplies': {'mean': 11.5, 'std': 1.2},
    'Construction': {'mean': 13.0, 'std': 1.5},
    'IT Equipment': {'mean': 11.0, 'std': 1.0},
    'Consulting': {'mean': 10.5, 'std': 0.8},
    'Vehicles': {'mean': 11.8, 'std': 0.9},
    'Office Supplies': {'mean': 9.5, 'std': 1.0},
    'Textbooks': {'mean': 10.0, 'std': 0.7},
    'Maintenance': {'mean': 10.8, 'std': 1.1}
}

DEPARTMENTS = ["Healthcare", "Infrastructure", "Education", "Defense", "Agriculture", "Social Welfare"]
PROCUREMENT_METHODS = ['open', 'competitive', 'sole_source', 'direct']

def generate_realistic_amount(category):
    config = BASES.get(category, {'mean': 11.0, 'std': 1.2})
    # Lognormal distribution
    value = np.random.lognormal(config['mean'], config['std'])
    return round(value, 2)

def generate_data(n=1000):
    data = []
    vendors = [
        "Global Tech Ltd", "Urban Builders Inc", "Swift Logistics", 
        "HealCare Solutions", "EduSource Group", "Modern Roads Co",
        "Alpha Ltd", "MedFirst Corp", "PharmaDirect", "TechFlow Systems"
    ]
    
    start_date = datetime(2025, 1, 1)
    
    # Department Budgets for Rule 6
    dept_budgets = {dept: random.uniform(50000000, 200000000) for dept in DEPARTMENTS}
    dept_actuals = {dept: budget * random.uniform(0.8, 1.2) for dept, budget in dept_budgets.items()}
    
    # One department with massive overrun (Rule 6)
    overrun_dept = "Healthcare"
    dept_actuals[overrun_dept] = dept_budgets[overrun_dept] * 2.5 

    for i in range(n):
        dept = random.choice(DEPARTMENTS)
        cat = random.choice(list(BASES.keys()))
        vendor = random.choice(vendors)
        amount = generate_realistic_amount(cat)
        
        # Reference price for Rule 1
        market_ref = amount * random.uniform(0.8, 1.2)
        
        award_date = start_date + timedelta(days=random.randint(0, 365))
        # Vendor registration date (mostly old, some new for Rule 5)
        reg_date = award_date - timedelta(days=random.randint(400, 2000))
        
        proc_method = random.choice(PROCUREMENT_METHODS)
        bid_window = random.randint(15, 45)

        data.append({
            "id": f"TX-{10000+i}",
            "date": award_date.strftime("%Y-%m-%d"),
            "department": dept,
            "category": cat,
            "vendor": vendor,
            "amount": amount,
            "market_reference_price": round(market_ref, 2),
            "procurement_method": proc_method,
            "vendor_registration_date": reg_date.strftime("%Y-%m-%d"),
            "bid_submission_window_days": bid_window,
            "bidders_count": random.randint(3, 15) if proc_method in ['open', 'competitive'] else 1,
            "department_budget": dept_budgets[dept],
            "department_actual_spend": dept_actuals[dept],
            "description": f"Standard procurement of {cat}"
        })

    # --- INJECTING INTENTIONAL ANOMALIES ---
    
    # 1. Price Inflation (Rule 1) - 6% of data
    for i in range(int(n * 0.06)):
        idx = random.randint(0, n-1)
        data[idx]['amount'] = data[idx]['market_reference_price'] * random.uniform(2.1, 4.0)
        data[idx]['description'] = "Urgent supply requisition"

    # 2. Ghost Vendors (Rule 5) - 4% of data
    for i in range(int(n * 0.04)):
        idx = random.randint(0, n-1)
        award_dt = datetime.strptime(data[idx]['date'], "%Y-%m-%d")
        new_reg = award_dt - timedelta(days=random.randint(5, 25))
        data[idx]['vendor_registration_date'] = new_reg.strftime("%Y-%m-%d")
        data[idx]['vendor'] = "QuickWin LLC" if random.random() > 0.5 else "InstantSource Ltd"

    # 3. Vendor Monopoly (Rule 2) - Infrastructure Dept
    monopoly_dept = "Infrastructure"
    monopoly_vendor = "Urban Builders Inc"
    for item in data:
        if item['department'] == monopoly_dept and random.random() < 0.75:
            item['vendor'] = monopoly_vendor

    # 4. Split Purchasing (Rule 4) - Cluster of 4 contracts
    split_vendor = "Shadow Consulting"
    split_dept = "Education"
    base_date = datetime(2025, 6, 1)
    for i in range(4):
        data.append({
            "id": f"TX-SPLIT-{i}",
            "date": (base_date + timedelta(days=i)).strftime("%Y-%m-%d"),
            "department": split_dept,
            "category": "Consulting",
            "vendor": split_vendor,
            "amount": random.uniform(95000, 99500),
            "market_reference_price": 90000,
            "procurement_method": "competitive",
            "vendor_registration_date": "2020-01-01",
            "bid_submission_window_days": 21,
            "bidders_count": 3,
            "department_budget": dept_budgets[split_dept],
            "department_actual_spend": dept_actuals[split_dept],
            "description": "Technical consulting phase " + str(i+1)
        })

    # 5. Duplicate Payments (Rule 8) - 3 pairs
    for i in range(3):
        idx = random.randint(0, n-1)
        dup = data[idx].copy()
        dup['id'] = f"{dup['id']}-DUP"
        dup_date = datetime.strptime(dup['date'], "%Y-%m-%d") + timedelta(days=random.randint(1, 10))
        dup['date'] = dup_date.strftime("%Y-%m-%d")
        data.append(dup)

    # 6. Deadline Rigging (Rule 7)
    for i in range(5):
        idx = random.randint(0, n-1)
        data[idx]['bid_submission_window_days'] = random.randint(2, 4)
        data[idx]['amount'] = random.uniform(600000, 2000000)

    # 7. Sole Source Abuse (Rule 3) - Defense Dept
    for item in data:
        if item['department'] == "Defense" and random.random() < 0.65:
            item['procurement_method'] = 'sole_source'
            item['bidders_count'] = 1
            if item['amount'] < 100000: item['amount'] *= 5

    df = pd.DataFrame(data)
    os.makedirs("data", exist_ok=True)
    df.to_csv("data/budget_data.csv", index=False)
    print(f"Generated {len(df)} realistic records in data/budget_data.csv")

if __name__ == "__main__":
    generate_data(1200)
