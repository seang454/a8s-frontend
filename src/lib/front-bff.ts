export type FrontBffProfile = {
  uuid?: string | null;
  username?: string | null;
  email?: string | null;
  fullName?: string | null;
  familyName?: string | null;
  givenName?: string | null;
  phoneNumber?: string | null;
  profileImage?: string | null;
  gender?: string | null;
  authorities?: unknown;
};

export type FrontBffSessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  username?: string | null;
  uuid?: string | null;
};

export type FrontBffSessionData = {
  user: FrontBffSessionUser;
  session: {
    id: string;
    userId: string;
  };
};

export function getFrontBffServerUrl() {
  return (
    process.env.FRONT_BFF_URL
    || process.env.NEXT_PUBLIC_SITE_URL
    || "http://localhost:9990"
  ).replace(/\/+$/, "");
}

export function mapFrontBffProfileToSession(
  profile: FrontBffProfile | null | undefined,
): FrontBffSessionData | null {
  if (!profile) {
    return null;
  }

  const id = (profile.uuid || profile.username || profile.email || "").trim();
  if (!id) {
    return null;
  }

  const name = (profile.fullName || profile.username || profile.email || "User").trim();
  const email = (profile.email || "").trim();

  return {
    user: {
      id,
      name,
      email,
      image: profile.profileImage ?? null,
      username: profile.username ?? null,
      uuid: profile.uuid ?? null,
    },
    session: {
      id,
      userId: id,
    },
  };
}
