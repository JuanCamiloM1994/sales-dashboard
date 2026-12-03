import { inferSchemaAndNormalize } from '../utils/dataEngine';

const STARTER_RECORDS = [
  { Period: '2026-Q1', Region: 'North America', Segment: 'Enterprise', Revenue: 482000, Units: 1420, MarginPct: 44.2, CycleDays: 18, Satisfaction: 94 },
  { Period: '2026-Q1', Region: 'North America', Segment: 'Mid-Market', Revenue: 294000, Units: 1180, MarginPct: 39.5, CycleDays: 14, Satisfaction: 91 },
  { Period: '2026-Q1', Region: 'Europe', Segment: 'Enterprise', Revenue: 410000, Units: 1190, MarginPct: 42.8, CycleDays: 21, Satisfaction: 92 },
  { Period: '2026-Q1', Region: 'Europe', Segment: 'Mid-Market', Revenue: 245000, Units: 980, MarginPct: 38.1, CycleDays: 16, Satisfaction: 89 },
  { Period: '2026-Q1', Region: 'Asia Pacific', Segment: 'Enterprise', Revenue: 338000, Units: 1050, MarginPct: 41.0, CycleDays: 19, Satisfaction: 93 },
  { Period: '2026-Q1', Region: 'Asia Pacific', Segment: 'Self-Serve', Revenue: 176000, Units: 1890, MarginPct: 51.4, CycleDays: 5, Satisfaction: 88 },
  { Period: '2026-Q1', Region: 'Latin America', Segment: 'Mid-Market', Revenue: 142000, Units: 620, MarginPct: 36.4, CycleDays: 22, Satisfaction: 87 },
  { Period: '2026-Q1', Region: 'Latin America', Segment: 'Self-Serve', Revenue: 98000, Units: 1120, MarginPct: 48.2, CycleDays: 6, Satisfaction: 86 },

  { Period: '2026-Q2', Region: 'North America', Segment: 'Enterprise', Revenue: 526000, Units: 1560, MarginPct: 45.6, CycleDays: 17, Satisfaction: 95 },
  { Period: '2026-Q2', Region: 'North America', Segment: 'Mid-Market', Revenue: 318000, Units: 1290, MarginPct: 40.2, CycleDays: 13, Satisfaction: 92 },
  { Period: '2026-Q2', Region: 'Europe', Segment: 'Enterprise', Revenue: 438000, Units: 1260, MarginPct: 43.4, CycleDays: 20, Satisfaction: 93 },
  { Period: '2026-Q2', Region: 'Europe', Segment: 'Mid-Market', Revenue: 268000, Units: 1090, MarginPct: 38.9, CycleDays: 15, Satisfaction: 90 },
  { Period: '2026-Q2', Region: 'Asia Pacific', Segment: 'Enterprise', Revenue: 374000, Units: 1180, MarginPct: 42.1, CycleDays: 18, Satisfaction: 94 },
  { Period: '2026-Q2', Region: 'Asia Pacific', Segment: 'Self-Serve', Revenue: 212000, Units: 2240, MarginPct: 52.8, CycleDays: 4, Satisfaction: 90 },
  { Period: '2026-Q2', Region: 'Latin America', Segment: 'Mid-Market', Revenue: 158000, Units: 710, MarginPct: 37.0, CycleDays: 21, Satisfaction: 88 },
  { Period: '2026-Q2', Region: 'Latin America', Segment: 'Self-Serve', Revenue: 114000, Units: 1310, MarginPct: 49.1, CycleDays: 5, Satisfaction: 87 },

  { Period: '2026-Q3', Region: 'North America', Segment: 'Enterprise', Revenue: 554000, Units: 1640, MarginPct: 46.1, CycleDays: 16, Satisfaction: 95 },
  { Period: '2026-Q3', Region: 'North America', Segment: 'Mid-Market', Revenue: 342000, Units: 1380, MarginPct: 41.0, CycleDays: 12, Satisfaction: 93 },
  { Period: '2026-Q3', Region: 'Europe', Segment: 'Enterprise', Revenue: 462000, Units: 1340, MarginPct: 44.0, CycleDays: 19, Satisfaction: 94 },
  { Period: '2026-Q3', Region: 'Europe', Segment: 'Mid-Market', Revenue: 284000, Units: 1140, MarginPct: 39.6, CycleDays: 14, Satisfaction: 91 },
  { Period: '2026-Q3', Region: 'Asia Pacific', Segment: 'Enterprise', Revenue: 405000, Units: 1290, MarginPct: 43.3, CycleDays: 17, Satisfaction: 95 },
  { Period: '2026-Q3', Region: 'Asia Pacific', Segment: 'Self-Serve', Revenue: 248000, Units: 2610, MarginPct: 54.0, CycleDays: 4, Satisfaction: 91 },
  { Period: '2026-Q3', Region: 'Latin America', Segment: 'Mid-Market', Revenue: 171000, Units: 760, MarginPct: 37.8, CycleDays: 20, Satisfaction: 89 },
  { Period: '2026-Q3', Region: 'Latin America', Segment: 'Self-Serve', Revenue: 129000, Units: 1480, MarginPct: 50.2, CycleDays: 5, Satisfaction: 88 },

  { Period: '2026-Q4', Region: 'North America', Segment: 'Enterprise', Revenue: 612000, Units: 1810, MarginPct: 47.4, CycleDays: 15, Satisfaction: 96 },
  { Period: '2026-Q4', Region: 'North America', Segment: 'Mid-Market', Revenue: 379000, Units: 1520, MarginPct: 42.3, CycleDays: 12, Satisfaction: 94 },
  { Period: '2026-Q4', Region: 'Europe', Segment: 'Enterprise', Revenue: 504000, Units: 1470, MarginPct: 45.2, CycleDays: 18, Satisfaction: 95 },
  { Period: '2026-Q4', Region: 'Europe', Segment: 'Mid-Market', Revenue: 312000, Units: 1250, MarginPct: 40.5, CycleDays: 14, Satisfaction: 92 },
  { Period: '2026-Q4', Region: 'Asia Pacific', Segment: 'Enterprise', Revenue: 446000, Units: 1410, MarginPct: 44.6, CycleDays: 16, Satisfaction: 96 },
  { Period: '2026-Q4', Region: 'Asia Pacific', Segment: 'Self-Serve', Revenue: 286000, Units: 2980, MarginPct: 55.1, CycleDays: 3, Satisfaction: 92 },
  { Period: '2026-Q4', Region: 'Latin America', Segment: 'Mid-Market', Revenue: 194000, Units: 850, MarginPct: 38.9, CycleDays: 19, Satisfaction: 90 },
  { Period: '2026-Q4', Region: 'Latin America', Segment: 'Self-Serve', Revenue: 148000, Units: 1690, MarginPct: 51.4, CycleDays: 4, Satisfaction: 89 },
];

export const DEFAULT_STARTER_DATASET = inferSchemaAndNormalize(
  STARTER_RECORDS,
  'Sample Operations Dataset',
  'Starter multi-dimensional dataset ready to inspect or replace with your own data.',
  true
);
