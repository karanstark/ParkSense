import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import {
  Violation,
  ViolationFilters,
  PaginatedResponse,
  Hotspot,
  HeatmapPoint,
  EnforcementPriority,
  TrendData,
  HourlyStats,
  Prediction,
  PredictionSeries,
  Stats,
  User,
  DetectionResult,
  ModelMetrics,
  AreaStats,
  CalendarHeatmapData,
} from '../types';

// ============================================
// AXIOS INSTANCE
// ============================================
const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor — attach JWT
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('parksense_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor — handle 401
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('parksense_token');
      localStorage.removeItem('parksense_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ============================================
// VIOLATIONS API
// ============================================
export const violationsApi = {
  getViolations: async (
    filters: ViolationFilters = {},
    page = 1,
    pageSize = 20
  ): Promise<PaginatedResponse<Violation>> => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('page_size', String(pageSize));
    if (filters.area) params.set('area', filters.area);
    if (filters.ward) params.set('ward', filters.ward);
    if (filters.vehicle_type) params.set('vehicle_type', filters.vehicle_type);
    if (filters.violation_type) params.set('violation_type', filters.violation_type);
    if (filters.status) params.set('status', filters.status);
    if (filters.cis_category) params.set('cis_category', filters.cis_category);
    if (filters.date_from) params.set('date_from', filters.date_from);
    if (filters.date_to) params.set('date_to', filters.date_to);
    if (filters.min_cis !== undefined) params.set('min_cis', String(filters.min_cis));
    if (filters.max_cis !== undefined) params.set('max_cis', String(filters.max_cis));
    if (filters.search) params.set('search', filters.search);
    const { data } = await api.get(`/api/violations/?${params.toString()}`);
    return data;
  },

  getViolation: async (id: number): Promise<Violation> => {
    const { data } = await api.get(`/api/violations/${id}/`);
    return data;
  },

  getStats: async (): Promise<Stats> => {
    const { data } = await api.get('/api/violations/stats/');
    return data;
  },

  getAreaStats: async (): Promise<AreaStats[]> => {
    const { data } = await api.get('/api/violations/area-stats/');
    return data;
  },

  getCalendarHeatmap: async (year?: number, month?: number): Promise<CalendarHeatmapData[]> => {
    const params = new URLSearchParams();
    if (year) params.set('year', String(year));
    if (month) params.set('month', String(month));
    const { data } = await api.get(`/api/violations/calendar/?${params.toString()}`);
    return data;
  },

  exportCsv: async (filters: ViolationFilters = {}): Promise<Blob> => {
    const params = new URLSearchParams();
    if (filters.area) params.set('area', filters.area);
    if (filters.date_from) params.set('date_from', filters.date_from);
    if (filters.date_to) params.set('date_to', filters.date_to);
    const response = await api.get(`/api/violations/export/?${params.toString()}`, {
      responseType: 'blob',
    });
    return response.data;
  },
};

// ============================================
// HOTSPOTS API
// ============================================
export const hotspotsApi = {
  getHotspots: async (): Promise<Hotspot[]> => {
    const { data } = await api.get('/api/hotspots/');
    return data;
  },

  getHotspot: async (id: number): Promise<Hotspot> => {
    const { data } = await api.get(`/api/hotspots/${id}/`);
    return data;
  },

  getHeatmap: async (date_from?: string, date_to?: string): Promise<HeatmapPoint[]> => {
    const params = new URLSearchParams();
    if (date_from) params.set('date_from', date_from);
    if (date_to) params.set('date_to', date_to);
    const { data } = await api.get(`/api/hotspots/heatmap/?${params.toString()}`);
    return data;
  },
};

// ============================================
// ENFORCEMENT API
// ============================================
export const enforcementApi = {
  getPriorities: async (): Promise<EnforcementPriority[]> => {
    const { data } = await api.get('/api/enforcement/priorities/');
    return data;
  },

  getRecommendations: async (area?: string): Promise<EnforcementPriority[]> => {
    const params = area ? `?area=${area}` : '';
    const { data } = await api.get(`/api/enforcement/recommendations/${params}`);
    return data;
  },

  deployOfficers: async (
    priorityId: number,
    officerCount: number
  ): Promise<{ success: boolean; deployment_id: number }> => {
    const { data } = await api.post(`/api/enforcement/${priorityId}/deploy/`, {
      officer_count: officerCount,
    });
    return data;
  },

  getDeploymentLogs: async (): Promise<unknown[]> => {
    const { data } = await api.get('/api/enforcement/deployment-logs/');
    return data;
  },

  downloadPdfReport: async (): Promise<Blob> => {
    const response = await api.get('/api/enforcement/report/pdf/', {
      responseType: 'blob',
    });
    return response.data;
  },
};

// ============================================
// TRENDS API
// ============================================
export const trendsApi = {
  getTrends: async (params: {
    granularity?: 'hourly' | 'daily' | 'weekly';
    area?: string;
    days?: number;
  } = {}): Promise<TrendData[]> => {
    const queryParams = new URLSearchParams();
    if (params.granularity) queryParams.set('granularity', params.granularity);
    if (params.area) queryParams.set('area', params.area);
    if (params.days) queryParams.set('days', String(params.days));
    const { data } = await api.get(`/api/trends/?${queryParams.toString()}`);
    return data;
  },

  getByArea: async (): Promise<AreaStats[]> => {
    const { data } = await api.get('/api/trends/by-area/');
    return data;
  },

  getPeakHours: async (area?: string): Promise<HourlyStats[]> => {
    const params = area ? `?area=${area}` : '';
    const { data } = await api.get(`/api/trends/peak-hours/${params}`);
    return data;
  },

  getVehicleBreakdown: async (): Promise<{ vehicle_type: string; count: number; percentage: number }[]> => {
    const { data } = await api.get('/api/trends/vehicle-breakdown/');
    return data;
  },
};

// ============================================
// PREDICTIONS API
// ============================================
export const predictApi = {
  getPredictions: async (area: string, date?: string): Promise<PredictionSeries[]> => {
    const params = new URLSearchParams({ area });
    if (date) params.set('date', date);
    const { data } = await api.get(`/api/predict/?${params.toString()}`);
    return data;
  },

  getHourlyPredictions: async (area: string, date: string): Promise<Prediction[]> => {
    const { data } = await api.get(`/api/predict/hourly/?area=${area}&date=${date}`);
    return data;
  },

  getModelMetrics: async (): Promise<ModelMetrics> => {
    const { data } = await api.get('/api/predict/metrics/');
    return data;
  },
};

// ============================================
// DETECTION API
// ============================================
export const detectApi = {
  detectFromImage: async (file: File): Promise<DetectionResult> => {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await api.post('/api/detect/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  getDetectionHistory: async (): Promise<DetectionResult[]> => {
    const { data } = await api.get('/api/detect/history/');
    return data;
  },

  getModelStatus: async (): Promise<{ status: string; version: string; accuracy: number }> => {
    const { data } = await api.get('/api/detect/status/');
    return data;
  },
};

// ============================================
// AUTH API
// ============================================
export const authApi = {
  login: async (
    username: string,
    password: string
  ): Promise<{ access_token: string; token_type: string; user: User }> => {
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);
    const { data } = await api.post('/api/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    return data;
  },

  getMe: async (): Promise<User> => {
    const { data } = await api.get('/api/auth/me');
    return data;
  },

  logout: async (): Promise<void> => {
    await api.post('/api/auth/logout');
  },
};

// ============================================
// REPORTS API
// ============================================
export const reportsApi = {
  generateReport: async (config: {
    report_type: string;
    date_from: string;
    date_to: string;
    format: 'pdf' | 'excel' | 'csv';
    areas?: string[];
  }): Promise<Blob> => {
    const response = await api.post('/api/reports/generate/', config, {
      responseType: 'blob',
    });
    return response.data;
  },

  getReportHistory: async (): Promise<{ id: number; type: string; created_at: string; url: string }[]> => {
    const { data } = await api.get('/api/reports/history/');
    return data;
  },
};

export default api;
