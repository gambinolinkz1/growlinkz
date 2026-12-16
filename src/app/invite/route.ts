/**
 * Where Clerk's invitation email lands. Clerk adds a ticket and whether the
 * person needs an account, has one, or is signed in already.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("__clerk_status");
  const path =
    status === "complete"
      ? "/portal"
      : `${status === "sign_in" ? "/sign-in" : "/sign-up"}?${searchParams}`;
  // Relative, so it stays on whichever host the visitor is using.
  return new Response(null, { status: 303, headers: { Location: path } });
}
