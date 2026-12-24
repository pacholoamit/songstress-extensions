// A guard Playground's server code shares. isOwnKey: a name a page sent
// picks only a table's own entry, never one every object inherits
// (`constructor`, `__proto__`, `toString`).

/** Whether `key` names one of the table's own entries. */
export const isOwnKey = <Table extends object>(table: Table, key: PropertyKey): key is keyof Table => Object.hasOwn(table, key)
