export type TimelineStage = {
  stage_key: string;
  completed: boolean;
  display_date: string | null;
  is_current: boolean;
};

export type DocumentSlot = {
  kind: string;
  uploaded: boolean;
  available_to_client: boolean;
  filename: string | null;
  updated_at: string | null;
};

export type AuthorizedPerson = {
  id: string;
  name: string;
  relationship_label: string;
  phone: string;
  sort_order: number;
};

export type PortalCase = {
  case_id: string;
  plan_slug: string;
  deceased_name: string | null;
  current_stage_key: string;
  documents_approved: boolean;
  timeline: TimelineStage[];
  documents: DocumentSlot[];
  authorized_persons: AuthorizedPerson[];
  cremation: {
    scheduled_at: string | null;
    published: boolean;
    cert_available: boolean;
  };
  urn: { shop_url: string; shop_visited: boolean };
  delivery: {
    mode: string | null;
    address: string | null;
    scheduled_at: string | null;
    locked: boolean;
  };
  obituary_coming_soon: boolean;
};

export type StaffCaseSummary = {
  case_id: string;
  client_email: string;
  deceased_name: string | null;
  current_stage_key: string;
  documents_approved: boolean;
};