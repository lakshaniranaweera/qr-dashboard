export type AppUser = {
  id: string;
  code: string;
  name: string;
  submitted: boolean;
  submitted_at: string | null;
};

export type Settings = {
  id: number;
  agreement_text: string;
  show_agreement: boolean;
  updated_at: string;
};
