interface Context {
  request: Request;
  env: { API?: { fetch(request: Request): Promise<Response> } };
}
export async function onRequest(context: Context) {
  if (!context.env.API)
    return new Response(
      JSON.stringify({
        error:
          "The API service is not configured yet. Local Reader and browser Captions remain available.",
      }),
      {
        status: 503,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      },
    );
  return context.env.API.fetch(context.request);
}
