// ============================================
// ALL TYPESCRIPT INTERFACES FOR PARKSENSE AI
// ============================================

export interface Violation {
  id: number;
  violation_id: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  address: string;
  area: string;
  ward: string;
  vehicle_type: 'car' | 'bike' | 'truck' | 'auto' | 'bus' | 'other';
  vehicle_number: string;
  violation_type: string;
  duration_minutes: number;
  fine_amount: number;
  status: 'pending' | 'issued' | 'paid' | 'contested';
  cis_score: number;
  cis_category: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  image_url?: string;
  officer_id?: string;
}

export interface Hotspot {
  id: number;
  area: string;
  ward: string;
  center_lat: number;
  center_lng: number;
  radius_meters: number;
  violation_count: number;
  avg_cis_score: number;
  peak_hour: number;
  peak_day: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  trend: 'increasing' | 'decreasing' | 'stable';
}

export interface EnforcementPriority {
  id: number;
  hotspot_id: number;
  area: string;
  ward: string;
  priority_level: 1 | 2 | 3 | 4 | 5;
  recommended_officers: number;
  reason: string;
  optimal_time: string;
  recommended_time?: string;
  estimated_violations: number;
  last_deployment?: string;
  status: 'pending' | 'deployed' | 'completed';
}

export interface Prediction {
  area: string;
  date: string;
  hour: number;
  predicted_count: number;
  confidence: number;
  lower_bound: number;
  upper_bound: number;
  model_version?: string;
}

export interface PredictionSeries {
  date: string;
  predicted: number;
  actual?: number;
  lower_bound: number;
  upper_bound: number;
}

export interface TrendData {
  timestamp: string;
  count: number;
  avg_cis: number;
  hour?: number;
  day?: string;
  area?: string;
}

export interface HourlyStats {
  hour: number;
  count: number;
  avg_cis: number;
  peak: boolean;
}

export interface User {
  id: number;
  username: string;
  email: string;
  role: 'admin' | 'officer' | 'analyst' | 'viewer';
  full_name?: string;
  avatar_url?: string;
  last_login?: string;
}

export interface Stats {
  total_violations: number;
  active_hotspots: number;
  avg_cis: number;
  top_area: string;
  violations_today: number;
  violations_change_pct: number;
  hotspots_change: number;
  cis_change: number;
  officers_deployed: number;
  pending_violations: number;
  issued_fines: number;
  collection_amount: number;
}

export interface HeatmapPoint {
  lat: number;
  lng: number;
  intensity: number;
}

export interface ViolationFilters {
  area?: string;
  ward?: string;
  vehicle_type?: string;
  violation_type?: string;
  status?: string;
  cis_category?: string;
  date_from?: string;
  date_to?: string;
  min_cis?: number;
  max_cis?: number;
  search?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

export interface DetectionResult {
  violation_detected: boolean;
  vehicle_type?: string;
  vehicle_number?: string;
  violation_type?: string;
  confidence: number;
  cis_score?: number;
  cis_category?: string;
  bounding_boxes?: BoundingBox[];
  processing_time_ms: number;
  image_url?: string;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  confidence: number;
}

export interface WebSocketMessage {
  type: 'new_violation' | 'hotspot_update' | 'stats_update' | 'alert' | 'heartbeat';
  data: Violation | Hotspot | Stats | Alert | null;
  timestamp: string;
}

export interface Alert {
  id: string;
  type: 'critical_hotspot' | 'high_volume' | 'system' | 'violation';
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  timestamp: string;
  read: boolean;
  area?: string;
}

export interface AreaStats {
  area: string;
  total_violations: number;
  avg_cis: number;
  top_violation_type: string;
  hotspot_count: number;
  trend: 'up' | 'down' | 'stable';
  change_pct: number;
}

export interface ModelMetrics {
  accuracy: number;
  mae: number;
  rmse: number;
  last_trained: string;
  model_version: string;
  predictions_made: number;
  avg_confidence: number;
}

export interface ReportConfig {
  report_type: 'daily' | 'weekly' | 'monthly' | 'custom' | 'enforcement' | 'hotspot';
  date_from: string;
  date_to: string;
  areas?: string[];
  include_charts: boolean;
  format: 'pdf' | 'excel' | 'csv';
}

export interface DeploymentLog {
  id: number;
  area: string;
  officers: number;
  deployed_at: string;
  completed_at?: string;
  violations_caught: number;
  officer_ids: string[];
  status: 'active' | 'completed' | 'cancelled';
}

export interface CalendarHeatmapData {
  date: string;
  count: number;
  avg_cis: number;
}
