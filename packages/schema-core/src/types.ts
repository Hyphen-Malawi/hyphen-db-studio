export interface ColumnSettings {
  pk?: boolean;
  unique?: boolean;
  notNull?: boolean;
  increment?: boolean;
  default?: string;
  note?: string;
}

export interface Column {
  id: string;
  name: string;
  type: string;
  settings: ColumnSettings;
}

export interface TablePosition {
  x: number;
  y: number;
}

export interface Table {
  id: string;
  name: string;
  note?: string;
  columns: Column[];
  groupId?: string | null;
  position?: TablePosition;
  color?: string;
}

/**
 * DBML ref symbol, kept verbatim so model <-> DBML round-trips losslessly.
 * '>' many-to-one, '<' one-to-many, '-' one-to-one, '<>' many-to-many
 */
export type RefType = '>' | '<' | '-' | '<>';

export interface Relationship {
  id: string;
  name?: string;
  fromTableId: string;
  fromColumnId: string;
  toTableId: string;
  toColumnId: string;
  type: RefType;
}

export interface EnumValue {
  id: string;
  name: string;
  note?: string;
}

export interface EnumDef {
  id: string;
  name: string;
  values: EnumValue[];
}

export interface Group {
  id: string;
  name: string;
  color?: string;
  tableIds: string[];
}

export interface Schema {
  tables: Table[];
  relationships: Relationship[];
  enums: EnumDef[];
  groups: Group[];
}

export type DatabaseType = 'postgresql' | 'mysql' | 'sqlite';

export interface Project {
  id: string;
  name: string;
  databaseType: DatabaseType;
  dbmlSource: string;
  schema: Schema;
  documentation?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ParseErrorInfo {
  message: string;
  line: number;
  column: number;
  length?: number;
}
