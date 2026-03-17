export interface Stage {
  name: string;
  startDate: string; // ISO date
  endDate: string;
  weeks: [number, number]; // [startWeek, endWeek] inclusive
  description: string;
}

export const stages: Stage[] = [
  {
    name: 'Cardiologie',
    startDate: '2026-03-14',
    endDate: '2026-04-03',
    weeks: [1, 3],
    description: 'Urgences cardio-vasculaires + respiratoires',
  },
  {
    name: 'Neurochirurgie',
    startDate: '2026-04-04',
    endDate: '2026-06-13',
    weeks: [4, 13],
    description: 'Urgences neuro, metaboliques, digestives, hemato, toxico',
  },
  {
    name: 'Gynecologie (part 1)',
    startDate: '2026-06-14',
    endDate: '2026-07-31',
    weeks: [14, 20],
    description: 'Urgences gyneco + fin urg med + debut urg chir',
  },
  {
    name: 'Vacances',
    startDate: '2026-08-01',
    endDate: '2026-08-31',
    weeks: [0, 0],
    description: 'Repos. Revision legere si envie.',
  },
  {
    name: 'Gynecologie (part 2)',
    startDate: '2026-09-01',
    endDate: '2026-09-24',
    weeks: [21, 24],
    description: 'Suite urgences chirurgicales',
  },
  {
    name: 'Rhumatologie',
    startDate: '2026-09-25',
    endDate: '2026-10-31',
    weeks: [25, 30],
    description: 'Urgences ORL + ortho + uro + fin urgences',
  },
  {
    name: 'Dermatologie',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    weeks: [30, 34],
    description: 'Patho dermato + cardio + pneumo + endocrino essentiel',
  },
  {
    name: 'Pediatrie',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    weeks: [35, 38],
    description: 'Patho infectieux + therapeutique + gastro + nephro + pediatrie',
  },
  {
    name: '7e annee',
    startDate: '2027-01-01',
    endDate: '2027-12-31',
    weeks: [39, 85],
    description: 'Patho Med + Patho Chir + Anatomie + Biologie',
  },
];

export const START_DATE = '2026-03-14';
