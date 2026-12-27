// GET /company/profile: the organization behind the academy (tbl_company_profile)
export interface CompanyProfileModel {
  idCompany: number;
  tradeName: string;
  legalName?: string | null;
  ruc?: string | null;
  tagline?: string | null;
  description?: string | null;
  mission?: string | null;
  vision?: string | null;
  yearsInMarket?: number | null;
  modulesCount?: number | null;
  clientsLabel?: string | null;
  sectors?: string | null;
  address?: string | null;
  city?: string | null;
  phones?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  website?: string | null;
  statusPageUrl?: string | null;
  supportUrl?: string | null;
  facebookUrl?: string | null;
  youtubeUrl?: string | null;
  tiktokUrl?: string | null;
  linkedinUrl?: string | null;
  instagramUrl?: string | null;
  urlLogo?: string | null;
}
