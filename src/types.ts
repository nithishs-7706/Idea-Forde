export interface UserProfile {
  uid: string;
  name: string;
  userId: string;
  email: string;
  contactNo: string;
  fieldOfInterest: string;
  previousProjects?: string;
  gitProfile?: string;
  linkedInProfile?: string;
  createdAt: any;
}

export interface IdeaPost {
  id: string;
  authorUid: string;
  authorName: string;
  title: string;
  content: string;
  domain: string;
  createdAt: any;
  collaboratorsCount: number;
}

export interface ChatSession {
  id: string;
  uid: string;
  title: string;
  createdAt: any;
  isTemporary: boolean;
  folderId?: string;
}

export interface ProjectAnalysis {
  technicalFeasibility: number;
  originality: number;
  economicalAffordability: number;
  serviceHandling: number;
  potentialThreats: number;
  summary: string;
  threatSuggestions?: string[];
  analyzedAt: any;
}

export interface ProjectFolder {
  id: string;
  uid: string;
  name: string;
  description: string;
  createdAt: any;
  lastAnalysis?: ProjectAnalysis;
  collaborators?: string[];
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'model';
  content: string;
  type: 'text' | 'image' | 'pdf';
  createdAt: any;
}

export type AIModelMode = 'standard' | 'think long' | 'reasoning' | 'deep research';
