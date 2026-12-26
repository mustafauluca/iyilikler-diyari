export type TavafCategoryId =
  | 'islam-sartlari'
  | 'iman-sartlari'
  | 'abdest'
  | 'namaz'
  | 'peygamber-hayati'
  | 'peygamber-ahlaki'
  | 'kuran'
  | 'hac-umre'
  | 'guzel-davranis';

export interface TavafCategoryMeta {
  id: TavafCategoryId;
  title: string;
  shortTitle: string;
  icon: string;
  colorHex: string;
  unlockLevel: number;
  description: string;
}

export interface TavafQuestion {
  id: string;
  categoryId: TavafCategoryId;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  hint: string;
  explanation: string;
  difficulty: 1 | 2 | 3;
}

export interface WaitingGroupSpec {
  id: string;
  categoryId: TavafCategoryId;
  label: string;
  groupSize: number;
  angleRad: number;
  radius: number;
  admitted: boolean;
}

export interface ActivePilgrimAgent {
  id: string;
  laneIndex: number; // 0..3 concentric rings around Kaaba
  radius: number;
  angleRad: number;
  angularSpeed: number; // positive = counter-clockwise in XZ (x = r cos θ, z = -r sin θ)
  robeTint: number;
  headTint: number;
  phaseOffset: number;
  entryProgress: number; // 0..1 smooth walk-in from outer perimeter into lane
  startRadius: number;
}

export interface TavafSettings {
  voiceNarration: boolean;
  sfxEnabled: boolean;
  cameraPreset: 'courtyard' | 'kaaba' | 'groups';
}

export interface TavafSimulationState {
  level: number;
  score: number;
  correctAnswers: number;
  activePilgrimCount: number;
  completedGroupIds: string[];
  answeredQuestionIds: string[];
  unlockedCategories: TavafCategoryId[];
  achievements: string[];
  waitingGroups: WaitingGroupSpec[];
  agents: ActivePilgrimAgent[];
}

export interface TavafSaveState {
  version: number;
  level: number;
  score: number;
  correctAnswers: number;
  activePilgrimCount: number;
  completedGroupIds: string[];
  answeredQuestionIds: string[];
  unlockedCategories: TavafCategoryId[];
  achievements: string[];
  settings: TavafSettings;
}
