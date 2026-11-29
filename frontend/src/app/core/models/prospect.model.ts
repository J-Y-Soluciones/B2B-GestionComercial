export interface WorkshopProspect {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  workshopName: string | null;
  location: string;
  notes: string | null;
  convertedCustomerId: string | null;
  convertedAt: string | null;
  createdById: string;
  createdBy?: { id: string; email: string };
  createdAt: string;
  updatedAt: string;
}

export interface CreateProspectPayload {
  firstName: string;
  lastName: string;
  phone: string;
  workshopName?: string;
  location: string;
  notes?: string;
}

export interface ConvertProspectPayload {
  type: 'NATURAL' | 'BUSINESS';
  documentNumber: string;
  name: string;
  email?: string;
  address?: string;
}
