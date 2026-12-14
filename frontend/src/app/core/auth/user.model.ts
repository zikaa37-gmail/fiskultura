import { Script } from '../script/serbian-script';

export type UserRole = 'user' | 'author' | 'editor' | 'admin';

export type MemberStatus = 'nastavnik-os' | 'nastavnik-ss' | 'pripravnik' | 'student' | 'vojska-policija' | 'prosvetna-uprava' | 'penzija' | 'drugo';

export interface UserSchool {
  institution_id: number | null;
  name: string;
  share: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  photo_url?: string | null;
  role: UserRole;
  member_status: MemberStatus | null;
  school: string | null;
  schools: UserSchool[];
  municipality: string | null;
  district: string | null;
  byline?: string | null;
  bio?: string | null;
  script?: Script;
  directory_consent: boolean;
  surveys_consent: boolean;
  newsletter?: boolean;
  service_info?: boolean;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  user: User;
}

export interface MessageResponse {
  message: string;
}

export interface ProfilePayload {
  name: string;
  phone: string;
  member_status: MemberStatus | null;
  schools: UserSchool[];
  municipality: string | null;
  district: string | null;
  byline?: string | null;
  bio?: string | null;
  directory_consent?: boolean;
  surveys_consent?: boolean;
  newsletter?: boolean;
  service_info?: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  phone: string;
  member_status: MemberStatus | null;
  directory_consent: boolean;
  surveys_consent: boolean;
  source: string | null;
  website?: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  user: 'Korisnik',
  author: 'Autor',
  editor: 'Urednik',
  admin: 'Administrator',
};

export const MEMBER_STATUS_LABELS: Record<MemberStatus, string> = {
  'nastavnik-os': 'Nastavnik u osnovnoj školi',
  'nastavnik-ss': 'Nastavnik u srednjoj školi',
  pripravnik: 'Pripravnik',
  student: 'Student',
  'vojska-policija': 'Vojska ili policija',
  'prosvetna-uprava': 'Prosvetna uprava (ZUOV, ministarstvo, školska uprava)',
  penzija: 'U penziji',
  drugo: 'Drugo (trener, učitelj, roditelj…)',
};

export const MEMBER_STATUSES = Object.keys(MEMBER_STATUS_LABELS) as MemberStatus[];
