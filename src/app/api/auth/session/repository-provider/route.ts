import { NextResponse } from "next/server";
import {
  getAuth,
  resolveBrokeredProviderFromSession,
  resolveLinkedGitProvidersForSession,
} from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          preferredProvider: null,
          brokeredProvider: null,
          linkedProviders: [],
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        },
      );
    }

    const [brokeredProvider, linkedProviders] = await Promise.all([
      resolveBrokeredProviderFromSession(request.headers, session.user.id),
      resolveLinkedGitProvidersForSession(request.headers, session.user.id),
    ]);

    const preferredProvider =
      brokeredProvider ?? (linkedProviders.length === 1 ? linkedProviders[0] : null);

    return NextResponse.json(
      {
        preferredProvider,
        brokeredProvider,
        linkedProviders,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return NextResponse.json(
      {
        preferredProvider: null,
        brokeredProvider: null,
        linkedProviders: [],
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
