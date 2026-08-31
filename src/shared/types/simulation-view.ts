export interface SimulationBodySummaryView {
  bodyId: string;
  figmaNodeId: string;
  role: "dynamic" | "static" | "kinematic";
  sampleCount: number;
  initial: { x: number; y: number; rotation: number };
  final: { x: number; y: number; rotation: number };
}

export interface SimulationSummaryView {
  success: boolean;
  duration: number;
  fps: number;
  stepCount: number;
  bodyCount: number;
  dynamicBodyCount: number;
  staticBodyCount: number;
  kinematicBodyCount: number;
  bodies: SimulationBodySummaryView[];
}
