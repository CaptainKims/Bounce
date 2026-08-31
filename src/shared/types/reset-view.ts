export interface ResetSummaryView {
  success: boolean;
  removedTrackCount: number;
  restoredNodeCount: number;
  timelineRestored: boolean;
  clearedPluginKeys: string[];
  clearedAssignments: boolean;
}
