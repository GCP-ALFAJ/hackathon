import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

export interface Transaction {
  id: string;
  date: string;
  department: string;
  category: string;
  vendor: string;
  amount: number;
  description: string;
  bidders_count: number;
  risk_score: number;
  risk_reasons: string;
}

export interface Summary {
  total_budget: number;
  avg_risk: number;
  high_risk_count: number;
  department_spending: Record<string, number>;
  risk_by_department: Record<string, number>;
}

export const api = {
  getSummary: async (): Promise<Summary> => {
    const response = await axios.get(`${API_BASE_URL}/summary`);
    return response.data;
  },
  getTransactions: async (riskThreshold: number = 0): Promise<Transaction[]> => {
    const response = await axios.get(`${API_BASE_URL}/transactions?risk_threshold=${riskThreshold}`);
    return response.data;
  },
  queryAI: async (prompt: string): Promise<{ answer: string }> => {
    const response = await axios.post(`${API_BASE_URL}/query`, { prompt });
    return response.data;
  }
};
