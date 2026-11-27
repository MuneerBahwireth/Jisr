export type UserRole = 'graduate' | 'company';
export type DomainColor = 'blue' | 'purple' | 'orange' | 'green';
export type DomainIconName = 'Code2' | 'ChartNoAxesCombined' | 'PenTool' | 'Megaphone';
export type OpportunityType = 'تدريب تعاوني' | 'مشروع عملي' | 'تدريب مهني' | 'وظيفة مبتدئة';
export type WorkMode = 'حضوري' | 'هجين' | 'عن بُعد';
export type ApplicationStatus = 'pending' | 'shortlisted' | 'accepted' | 'rejected' | 'demo';

export interface JisrDomain {
  id: string;
  name: string;
  english: string;
  icon: DomainIconName;
  color: DomainColor;
  description: string;
  topics: string[];
  resource: string;
  resourceName: string;
  project: string;
}

export interface JisrOpportunity {
  id: string | number;
  company_id?: string;
  title: string;
  company: string;
  companyEn?: string;
  logo: string;
  color: DomainColor;
  domain: string;
  type: OpportunityType;
  location: string;
  mode: WorkMode;
  duration: string;
  tags: string[];
  description: string;
  requirements: string[];
  demo: boolean;
  created_at?: string;
}

export interface AssessmentQuestion {
  id: string;
  text: string;
  options: string[];
  correct: number;
  topic: string;
  explanation: string;
  learningTip?: string;
}

export interface PublicQuestion {
  id: string;
  text: string;
  options: string[];
  topic: string;
}

export interface GradedQuestion extends AssessmentQuestion {
  selected: number | null;
  correctAnswer: number;
  isCorrect: boolean;
}

export interface GradedResult {
  attemptId: string;
  domain: string;
  score: number;
  qualified: boolean;
  gaps: string[];
  results: GradedQuestion[];
}

export interface AssessmentAttempt {
  id: string;
  userId: string;
  domain: string;
  status: 'active' | 'submitted';
  score: number | null;
  source: 'ai' | 'bank';
  created_at: string;
  answers: Record<number, number>;
  questions: AssessmentQuestion[];
  result?: GradedResult;
}

export interface PublicAttempt {
  id: string;
  domain: string;
  status: 'active' | 'submitted';
  score: number | null;
  source: 'ai' | 'bank';
  created_at: string;
  answers: Record<number, number>;
  questions: PublicQuestion[];
}

export interface LearningStep {
  id: string;
  title: string;
  description: string;
  duration: string;
  kind: string;
  url?: string;
  resourceName?: string;
}

export interface LearningPath {
  id: string;
  userId: string;
  domain: string;
  attemptId: string;
  created_at: string;
  steps: LearningStep[];
  completed: string[];
}

export interface JisrApplication {
  id: string;
  opportunity_id: string;
  userId: string;
  name: string;
  major: string;
  note: string;
  status: ApplicationStatus;
  demo: boolean;
  created_at: string;
}

export interface JisrUser {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  passwordHash?: string;
  major?: string;
  city?: string;
  bio?: string;
  company?: string;
  domains: string[];
  visible: boolean;
  created_at: string;
}

export interface CandidateProfile {
  id: string;
  name: string;
  major: string;
  city: string;
  bio: string;
  domain: string;
  score: number;
  shortlisted: boolean;
}

export interface BootstrapPayload {
  domains: JisrDomain[];
  opportunities: JisrOpportunity[];
  user: JisrUser | null;
}

export interface MePayload {
  user: JisrUser;
  attempts: PublicAttempt[];
  paths: LearningPath[];
  bookmarks: string[];
  applications: JisrApplication[];
}

export interface CompanyPayload {
  opportunities: JisrOpportunity[];
  applications: JisrApplication[];
}
