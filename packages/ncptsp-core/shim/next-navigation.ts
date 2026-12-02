export class NestRedirect extends Error {
  constructor(readonly url: string) {
    super("NEST_REDIRECT");
    this.name = "NestRedirect";
  }
}

export function redirect(url: string): never {
  throw new NestRedirect(url);
}