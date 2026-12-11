import { MemberStatus, UserRole, UserSchool } from '../../core/auth/user.model';
import { LinkField, NewsCategory, Organization, OrganizationRef, SourceType } from '../../core/content/content.model';

export type NewsStatus = 'draft' | 'published';

export interface AdminNews {
  id: number;
  slug: string;
  title: string;
  summary: string;
  body: string | null;
  category: NewsCategory;
  audience_level: AudienceLevel | null;
  audience_district: string | null;
  service_queued_at: string | null;
  organization_id: number | null;
  organization: OrganizationRef | null;
  source_url: string | null;
  source_type: SourceType | null;
  source_published_at: string | null;
  extra_sources?: { title: string; url: string }[];
  status: NewsStatus;
  is_visible: boolean;
  published_at: string | null;
  featured: boolean;
  author: string | null;
  updated_at: string | null;
  social: NewsSocial | null;
}

export interface NewsSocial {
  status: 'scheduled' | 'publishing' | 'published' | 'failed';
  networks: ('instagram' | 'facebook')[];
  facebook_status: string | null;
  scheduled_at: string | null;
  published_at: string | null;
}

export function socialState(social: NewsSocial): { label: string; tone: 'ok' | 'muted' | 'warn' } {
  const networks = social.networks.map((network) => (network === 'instagram' ? 'Instagram' : 'Facebook')).join(' i ');
  switch (social.status) {
    case 'published':
      return { label: `Na mrežama: ${networks}`, tone: 'ok' };
    case 'scheduled':
      return { label: `Zakazano: ${networks}`, tone: 'warn' };
    case 'failed':
      return { label: 'Mreže: nije uspelo', tone: 'warn' };
    default:
      return { label: 'Objavljuje se na mrežama', tone: 'muted' };
  }
}

export interface AdminNewsPayload {
  title: string;
  slug: string | null;
  summary: string;
  body: string | null;
  category: NewsCategory;
  audience_level: AudienceLevel | null;
  audience_district: string | null;
  organization_id: number | null;
  source_url: string | null;
  source_type: SourceType | null;
  source_published_at: string | null;
  status: NewsStatus;
  featured: boolean;
}

export type AudienceLevel = 'osnovna' | 'srednja' | 'obe';

export const AUDIENCE_LEVEL_LABELS: Record<AudienceLevel, string> = {
  osnovna: 'Osnovne škole',
  srednja: 'Srednje škole',
  obe: 'Osnovne i srednje škole',
};

export interface AdminOrganization extends Organization {
  parent_id: number | null;
  broken_links: LinkField[];
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  photo_url?: string | null;
  role: UserRole;
  member_status: MemberStatus | null;
  school: string | null;
  schools: UserSchool[];
  municipality: string | null;
  district: string | null;
  source: string | null;
  verified: boolean;
  blocked: boolean;
  invited_at: string | null;
  letter_sent_at?: string | null;
  created_at: string | null;
  last_active_at: string | null;
  author_request: { requested_at: string; byline: string | null; note: string | null } | null;
}

export interface MemberCount {
  value: string | null;
  total: number;
}

export interface MemberStats {
  total: number;
  unverified: number;
  new_7_days: number;
  new_30_days: number;
  active_30_days: number;
  in_directory: number;
  surveys_consent: number;
  by_status: MemberCount[];
  by_district: MemberCount[];
  by_source: MemberCount[];
}

export interface Page<T> {
  data: T[];
  meta: { page: number; per_page: number; total: number; last_page: number };
}

export function newsState(news: AdminNews): { label: string; tone: 'ok' | 'muted' | 'warn' } {
  if (news.status === 'draft') {
    return { label: 'Nacrt', tone: 'muted' };
  }
  return news.is_visible ? { label: 'Objavljeno', tone: 'ok' } : { label: 'Zakazano', tone: 'warn' };
}
