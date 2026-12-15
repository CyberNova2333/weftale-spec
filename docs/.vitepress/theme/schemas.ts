import distributionProfile from '../../../schemas/distribution-profile.schema.json';
import unitClassification from '../../../schemas/unit-classification.schema.json';
import telemetryEvent from '../../../schemas/telemetry-event.schema.json';
import rpmSchema from '../../../schemas/rpm.schema.json';
import scriptIrSchema from '../../../schemas/script-ir.schema.json';

export interface InvariantSpec {
  id: string;
  rule: string;
  description: string;
}

export interface ErrorCodeSpec {
  code: string;
  condition: string;
}

export interface JsonSchemaNode {
  $id?: string;
  title?: string;
  description?: string;
  type?: string | string[];
  const?: unknown;
  enum?: unknown[];
  pattern?: string;
  format?: string;
  minItems?: number;
  maxProperties?: number;
  $ref?: string;
  $defs?: Record<string, JsonSchemaNode>;
  required?: string[];
  properties?: Record<string, JsonSchemaNode>;
  items?: JsonSchemaNode;
  additionalProperties?: boolean | JsonSchemaNode;
  'x-invariants'?: InvariantSpec[];
  'x-error-codes'?: ErrorCodeSpec[];
}

export const SCHEMAS: Record<string, JsonSchemaNode> = {
  'distribution-profile': distributionProfile as JsonSchemaNode,
  'unit-classification': unitClassification as JsonSchemaNode,
  'telemetry-event': telemetryEvent as JsonSchemaNode,
  rpm: rpmSchema as JsonSchemaNode,
  'script-ir': scriptIrSchema as JsonSchemaNode,
};
