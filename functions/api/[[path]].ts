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
  const headers=new Headers(context.request.headers);if(!headers.has("Origin"))headers.set("Origin",new URL(context.request.url).origin);return context.env.API.fetch(new Request(context.request,{headers}));
}

