#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/dec7eb2a903de8c0f358c14fec56a56d0505728adae64b51fa995c1a0bd5dbae/contract';
import endContract from '../../snapshots/dec7eb2a903de8c0f358c14fec56a56d0505728adae64b51fa995c1a0bd5dbae/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/fbee08d73b5b69fa0a5a0b0c972c5bea8c36df82a1448def561ca8a72ed6f5d3/contract';
import startContract from '../../snapshots/fbee08d73b5b69fa0a5a0b0c972c5bea8c36df82a1448def561ca8a72ed6f5d3/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('resetTokenExpiry', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('resetTokenHash', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
