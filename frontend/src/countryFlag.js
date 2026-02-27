import { getCode } from 'country-list';

// Common names that differ from ISO 3166-1 official names
const OVERRIDES = {
  'United States': 'US',
  'United Kingdom': 'GB',
  'South Korea': 'KR',
  'North Korea': 'KP',
  'Russia': 'RU',
  'Taiwan': 'TW',
  'Czech Republic': 'CZ',
  'Syria': 'SY',
  'Iran': 'IR',
  'Vietnam': 'VN',
  'Tanzania': 'TZ',
  'Moldova': 'MD',
  'Bolivia': 'BO',
  'Venezuela': 'VE',
  'Laos': 'LA',
  'Brunei': 'BN',
  'Congo': 'CG',
  'Democratic Republic of the Congo': 'CD',
  'Micronesia': 'FM',
  'Palestine': 'PS',
  'Kosovo': 'XK',
  'Hong Kong': 'HK',
  'Macau': 'MO',
  'Puerto Rico': 'PR',
  'Greenland': 'GL',
  'New Caledonia': 'NC',
  'French Polynesia': 'PF',
};

// Convert ISO alpha-2 code to flag emoji
const codeToFlag = (code) =>
  code.toUpperCase().replace(/./g, (c) =>
    String.fromCodePoint(127397 + c.charCodeAt(0))
  );

export const countryToFlag = (countryName) => {
  if (!countryName) return null;
  const code = OVERRIDES[countryName] || getCode(countryName);
  if (!code) return null;
  return codeToFlag(code);
};
