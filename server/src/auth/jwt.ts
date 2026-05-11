import { SignJWT, jwtVerify } from "jose";

const TOKEN_TTL = "24h";
const JWT_ALG = "HS256";

const rawSecret = process.env.TANKIO_JWT_SECRET ?? "";
if (rawSecret.length === 0) {
    console.warn(
        "[tank-io/server] TANKIO_JWT_SECRET not set, using dev fallback (DO NOT USE IN PRODUCTION)",
    );
}
const SECRET = new TextEncoder().encode(
    rawSecret.length > 0 ? rawSecret : "tank-io-dev-secret-change-me",
);

export interface TokenPayload {
    uid: number;
    username: string;
}

export async function signToken(payload: TokenPayload): Promise<string> {
    return new SignJWT({ uid: payload.uid, username: payload.username })
        .setProtectedHeader({ alg: JWT_ALG })
        .setIssuedAt()
        .setExpirationTime(TOKEN_TTL)
        .sign(SECRET);
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
    try {
        const { payload } = await jwtVerify(token, SECRET, { algorithms: [JWT_ALG] });
        if (typeof payload.uid !== "number" || typeof payload.username !== "string") {
            return null;
        }
        return { uid: payload.uid, username: payload.username };
    } catch {
        return null;
    }
}
