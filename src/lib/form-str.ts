/** Next 16 server-action FormData uses `_1_email` in the raw POST; local decode may still be `email`. */
export function formStr(form: FormData, name: string): string {
  const v = form.get(name) ?? form.get(`_1_${name}`);
  return typeof v === "string" ? v : "";
}
