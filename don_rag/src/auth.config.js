// Edge-safe part of the Auth.js config (used by middleware; no database access here).
export const authConfig = {
    pages: { signIn: "/login" },
    session: { strategy: "jwt", maxAge: 8 * 60 * 60 }, // 8 hours
    providers: [],
    callbacks: {
        authorized({ auth, request }) {
            if (request.nextUrl.pathname.startsWith("/login"))
                return true;
            return !!auth?.user;
        },
        jwt({ token, user }) {
            if (user?.id)
                token.sub = user.id;
            return token;
        },
        session({ session, token }) {
            if (token.sub)
                session.user.id = token.sub;
            return session;
        },
    },
};
