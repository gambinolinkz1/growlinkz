import { getPaymentState } from "@/server/services/orders";

/** Polled by the payment page. The reference is unguessable. */
export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get("reference") ?? "";
  const state =
    reference && reference.length <= 100
      ? await getPaymentState(reference)
      : null;
  return Response.json(
    { state },
    { status: state ? 200 : 404, headers: { "Cache-Control": "no-store" } },
  );
}
