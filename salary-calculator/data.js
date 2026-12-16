/* Sample data for the salary calculator design mock. Every number here is invented. */

const FUNCTIONS = {
  'Customer Experience': ['Support', 'Customer Success', 'Technical Support'],
  'Engineering': ['Backend Engineering', 'Frontend Engineering', 'Machine Learning'],
  'Finance, DI & Legal': ['Financial Planning', 'Data Analytics', 'Legal Counsel'],
  'Marketing': ['Account Based Marketing', 'Brand Design', 'Product Marketing', 'Growth Marketing'],
  'People': ['Talent Acquisition', 'People Partner', 'Total Rewards'],
  'Product': ['Product Management', 'Product Design'],
  'Sales & Partnerships': ['Account Executive', 'Sales Development', 'Partnerships'],
};

const TECH_FAMILIES = ['Backend Engineering', 'Frontend Engineering', 'Machine Learning', 'Data Analytics'];

const LEVELS = {
  'Individual contributor (IC)': [
    { code: 'L2', name: 'Associate', desc: 'Works on well-defined tasks with regular guidance.' },
    { code: 'L3', name: 'Intermediate', desc: 'Owns their scope and works independently on most problems.' },
    { code: 'L4', name: 'Senior', desc: 'Takes on complex problems, mentors others and drives high-quality outcomes.' },
    { code: 'L5', name: 'Staff', desc: 'Sets direction across a team and solves problems that span several areas.' },
  ],
  'Manager': [
    { code: 'M1', name: 'Team lead', desc: 'Leads a small team while staying hands-on.' },
    { code: 'M2', name: 'Manager', desc: 'Manages a team and owns its outcomes.' },
    { code: 'M3', name: 'Senior manager', desc: 'Manages managers or a larger, multi-skill team.' },
  ],
};

/* Sample base salary at the San Francisco reference, in USD. */
const BASE_SF = { L2: 110000, L3: 135000, L4: 165000, L5: 200000, M1: 170000, M2: 195000, M3: 230000 };
const VARIABLE_PCT = 0.11;
const EQUITY_PCT = { L2: 0.25, L3: 0.4, L4: 0.6, L5: 0.8, M1: 0.6, M2: 0.85, M3: 1.1 };

const LOCATIONS = {
  'France': { currency: 'EUR', fx: 0.92, places: { 'Paris · Hub': 0.56, 'Paris · Remote': 0.56, 'Lyon · Remote': 0.5, 'Nantes · Remote': 0.49 } },
  'Portugal': { currency: 'EUR', fx: 0.92, places: { 'Lisbon · Hub': 0.47, 'Porto · Remote': 0.45 } },
  'Serbia': { currency: 'EUR', fx: 0.92, places: { 'Belgrade · Hub': 0.38 } },
  'UK': { currency: 'GBP', fx: 0.79, places: { 'London · Remote': 0.66, 'Edinburgh · Remote': 0.62 } },
  'Canada': { currency: 'CAD', fx: 1.37, places: { 'Toronto · Hub': 0.67, 'Montreal · Remote': 0.6 } },
  'USA': { currency: 'USD', fx: 1, places: { 'San Francisco · Hub': 1, 'New York · Hub': 0.95, 'Chicago · Remote': 0.82 } },
};

const START_DATES = ['Jan 2027', 'Feb 2027', 'Mar 2027', 'Apr 2027', 'May 2027', 'Jun 2027'];

const OPTIONS = [
  { n: 1, name: 'Lower cash, higher equity', cash: 0.95, equity: 1.45 },
  { n: 2, name: 'Market cash, market equity', cash: 1, equity: 1 },
  { n: 3, name: 'Higher cash, lower equity', cash: 1.05, equity: 0.55 },
];

const SAMPLE_SHARE_PRICE = 150;
const FULLY_LOADED = 1.5;
const TAX_KEEP = 0.71;

const BENEFITS = [
  { name: 'Health coverage', note: 'Supplementary plan, fully paid', value: 650 },
  { name: 'Paid time off', note: '5 weeks, plus local days off', value: null },
  { name: 'Learning stipend', note: 'Books, courses and conferences', value: 2000 },
  { name: 'Wellness stipend', note: 'Part of the learning stipend', value: null },
  { name: 'Meal card', note: 'Daily allowance, part paid by Gorgias', value: 1300 },
  { name: 'Home office stipend', note: 'One time, in your year of hire', value: 700 },
  { name: 'Parental leave', note: '16 weeks, fully paid', value: null },
  { name: 'Company and team retreats', note: 'Once a year each', value: null },
  { name: 'Work from anywhere', note: '20 days a year', value: null },
];
