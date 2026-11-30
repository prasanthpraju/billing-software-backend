
import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);
console.log('DATABASE_URL loaded:', Boolean(process.env['DATABASE_URL']));

export const db = postgres({
  contract,
  url: process.env['DATABASE_URL']!,
});
