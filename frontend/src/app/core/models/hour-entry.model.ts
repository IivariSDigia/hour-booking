export interface HourEntry {
  id: number;
  projectId: number;
  workDate: string;
  durationMinutes: number;
}

export interface HourEntryRequest {
  projectId: number;
  workDate: string;
  durationMinutes: number;
}
