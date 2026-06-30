import { getApiUrl } from "./query-client";

class MockSupabaseQueryBuilder {
  private table: string;
  private action: "select" | "insert" | "update" | "delete" = "select";
  private selectFields: string = "*";
  private dataToInsertOrUpdate: any = null;
  private filters: Array<{ type: string; field: string; value: any }> = [];
  private orderBy: { field: string; ascending: boolean } | null = null;
  private limitVal: number | null = null;
  private singleVal: boolean = false;
  private maybeSingleVal: boolean = false;

  constructor(table: string) {
    this.table = table;
  }

  select(fields = "*") {
    this.action = "select";
    this.selectFields = fields;
    return this;
  }

  insert(data: any) {
    this.action = "insert";
    this.dataToInsertOrUpdate = data;
    return this;
  }

  update(data: any) {
    this.action = "update";
    this.dataToInsertOrUpdate = data;
    return this;
  }

  delete() {
    this.action = "delete";
    return this;
  }

  eq(field: string, value: any) {
    this.filters.push({ type: "eq", field, value });
    return this;
  }

  neq(field: string, value: any) {
    this.filters.push({ type: "neq", field, value });
    return this;
  }

  in(field: string, values: any[]) {
    this.filters.push({ type: "in", field, value: values });
    return this;
  }

  order(field: string, options?: { ascending?: boolean }) {
    this.orderBy = { field, ascending: options?.ascending !== false };
    return this;
  }

  limit(val: number) {
    this.limitVal = val;
    return this;
  }

  single() {
    this.singleVal = true;
    return this;
  }

  maybeSingle() {
    this.maybeSingleVal = true;
    return this;
  }

  // To make the builder a Thenable (Promise-like), so that developers can `await` it directly
  async then(onfulfilled?: (value: any) => any, onrejected?: (reason: any) => any) {
    try {
      let baseUrl = getApiUrl();
      if (!baseUrl.endsWith("/")) {
        baseUrl += "/";
      }
      
      const response = await fetch(`${baseUrl}api/db`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: this.table,
          action: this.action,
          selectFields: this.selectFields,
          data: this.dataToInsertOrUpdate,
          filters: this.filters,
          orderBy: this.orderBy,
          limit: this.limitVal,
          single: this.singleVal,
          maybeSingle: this.maybeSingleVal,
        }),
      });

      const result = await response.json();
      if (onfulfilled) {
        return onfulfilled(result);
      }
      return result;
    } catch (err: any) {
      const errResult = { data: null, error: { message: err.message || String(err) } };
      if (onrejected) {
        return onrejected(errResult);
      }
      return errResult;
    }
  }
}

export const supabase = {
  from: (table: string) => {
    return new MockSupabaseQueryBuilder(table);
  },
};

export const isSupabaseConfigured = (): boolean => {
  return true; // Always return true to use our MongoDB backend proxy instead of local storage
};
