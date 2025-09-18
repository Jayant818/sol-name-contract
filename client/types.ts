import * as Borsh from "borsh";

export class NameRegistryState {
  name: string;
  constructor(name: string) {
    this.name = name;
  }
}

export const Schema = new Map<any, any>([
  [
    NameRegistryState,
    {
      kind: "struct",
      fields: [["name", "string"]],
    },
  ],
]);

export const NAME_REGISTRY_STATE_SIZE = Borsh.serialize(
  Schema as unknown as Borsh.Schema,
  new NameRegistryState("")
).length;

export class Change {
  name: string;
  variant = "CHANGE";
  constructor(name: string) {
    this.name = name;
  }
}

export class Concat {
  name: string;
  variant = "CONCAT";
  constructor(name: string) {
    this.name = name;
  }
}

// @ts-ignore
export const DataOperationSchema = new Map([
  [
    Change,
    {
      kind: "struct",
      fields: [["name", "string"]],
    },
  ],
  [
    Concat,
    {
      kind: "struct",
      fields: [["name", "string"]],
    },
  ],
  [
    "DataOperation",
    {
      kind: "enum",
      values: [
        ["CHANGE", Change],
        ["CONCAT", Concat],
      ],
    },
  ],
]);
