import type { SectionId } from './courses';

export interface Section {
  id: SectionId;
  name: string;
  shortName: string;
  color: string;
  bgColor: string;
  textColor: string;
  count: number;
  pdfPages: string;
}

export const sections: Section[] = [
  {
    id: 'urgences-med',
    name: 'Urgences Medicales',
    shortName: 'Urg Med',
    color: '#EF4444',
    bgColor: '#FEF2F2',
    textColor: '#991B1B',
    count: 82,
    pdfPages: '514-636',
  },
  {
    id: 'urgences-chir',
    name: 'Urgences Chirurgicales',
    shortName: 'Urg Chir',
    color: '#F97316',
    bgColor: '#FFF7ED',
    textColor: '#9A3412',
    count: 64,
    pdfPages: '637-718',
  },
  {
    id: 'patho-med',
    name: 'Pathologie Medicale',
    shortName: 'Patho Med',
    color: '#3B82F6',
    bgColor: '#EFF6FF',
    textColor: '#1E40AF',
    count: 174,
    pdfPages: '201-375',
  },
  {
    id: 'patho-chir',
    name: 'Pathologie Chirurgicale',
    shortName: 'Patho Chir',
    color: '#22C55E',
    bgColor: '#F0FDF4',
    textColor: '#166534',
    count: 127,
    pdfPages: '376-513',
  },
  {
    id: 'anatomie',
    name: 'Anatomie',
    shortName: 'Anat',
    color: '#8B5CF6',
    bgColor: '#F5F3FF',
    textColor: '#5B21B6',
    count: 51,
    pdfPages: '2-96',
  },
  {
    id: 'biologie',
    name: 'Biologie',
    shortName: 'Bio',
    color: '#06B6D4',
    bgColor: '#ECFEFF',
    textColor: '#155E75',
    count: 65,
    pdfPages: '97-200',
  },
];

export const sectionMap = Object.fromEntries(
  sections.map((s) => [s.id, s])
) as Record<SectionId, Section>;
