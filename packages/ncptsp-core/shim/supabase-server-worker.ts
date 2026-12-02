/** Worker không dùng cookie Supabase SSR. */

export async function supabaseAuth(): Promise<{
  auth: {
    getClaims: () => Promise<{ data: { claims?: unknown } | null }>;
    signOut: (opts?: { scope?: string }) => Promise<void>;
    updateUser: (attrs: { password?: string }) => Promise<{ error: { message: string } | null }>;
  };
}> {
  return {
    auth: {
      getClaims: async () => ({ data: null }),
      signOut: async () => {
        throw new Error("signOut chỉ chạy trên Next");
      },
      updateUser: async () => ({ error: { message: "updateUser chỉ chạy trên Next" } }),
    },
  };
}