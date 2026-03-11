import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

export interface Transaction {
  id: string;
  date: string;
  department: string;
  category: string;
  vendor: string;
  amount: number;
  market_reference_price: number;
  procurement_method: string;
  vendor_registration_date: string;
  bid_submission_window_days: number;
  bidders_count: number;
  department_budget: number;
  department_actual_spend: number;
  description: string;
  risk_score: number;
  risk_reasons: string;
  risk_level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface Summary {
  total_budget: number;
  avg_risk: number;
  high_risk_count: number;
  department_spending: Record<string, number>;
  risk_by_department: Record<string, number>;
  benford: {
    observed: Record<number, number>;
    expected: Record<number, number>;
    chi_squared: number;
    suspicious: boolean;
  };
  sdg_metrics: {
    transparency: number;
    anti_corruption: number;
    public_trust: number;
  };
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
  },
  deepAnalyze: async (prompt: string): Promise<{ answer: string }> => {
    const response = await axios.post(`${API_BASE_URL}/analyze-deep`, { prompt });
    return response.data;
  },
  uploadFile: async (file: File): Promise<{ message?: string; error?: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axios.post(`${API_BASE_URL}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  }
};
