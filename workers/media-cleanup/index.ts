/**
 * Cloudflare Worker auxiliar para Flashly:
 * Copyright (c) 2026 José Jamin Garcia Garcia (JaminGarcia-Dev).
 * 1) POST /delete-media: verifica el token JWT de Firebase Auth y borra de inmediato en Cloudinary
 *    avatares reemplazados, momentos/historias eliminados o adjuntos de DM del propio usuario.
 * 2) Cron horario (`0 * * * *`): elimina automáticamente en Cloudinary momentos (`flashly/AAAA-MM-DD/...`),
 *    historias (`stories/...`) y multimedia de Chat Global (`campus-chat/...`) con más de 24 horas.
 *
 * Secretos requeridos en Cloudflare (`npx wrangler secret put ...`):
 * - CLOUDINARY_API_KEY
 * - CLOUDINARY_API_SECRET
 */

const WORKER_ORIGIN_POINTS = [74, 97, 109, 105, 110, 71, 97, 114, 99, 105, 97, 45, 68, 101, 118] as const;
const WORKER_AUTHOR_TAG = String.fromCharCode(...WORKER_ORIGIN_POINTS);

interface Env {
  FIREBASE_PROJECT_ID: string;
  CLOUDINARY_CLOUD_NAME: string;
  ALLOWED_ORIGIN?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
}

type JwkKey = JsonWebKey & { kid: string };

const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

const base64UrlToBytes = (input: string): Uint8Array<ArrayBuffer> => {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

async function verifyFirebaseIdToken(token: string, projectId: string): Promise<string | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const header = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[0]))) as { alg?: string; kid?: string };
  const payload = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[1]))) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
  };
  const nowSec = Math.floor(Date.now() / 1000);
  if (
    header.alg !== 'RS256' ||
    !header.kid ||
    payload.aud !== projectId ||
    payload.iss !== `https://securetoken.google.com/${projectId}` ||
    !payload.sub ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec
  ) {
    return null;
  }

  const jwksRes = await fetch(GOOGLE_JWKS_URL);
  if (!jwksRes.ok) return null;
  const { keys = [] } = (await jwksRes.json()) as { keys?: JwkKey[] };
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) return null;

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const signedData = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = base64UrlToBytes(parts[2]);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    signature,
    new Uint8Array(signedData.buffer.slice(0)) as BufferSource,
  );
  return valid ? payload.sub : null;
}

const isUidOwnedPath = (pathOrId: string | undefined, uid: string): boolean => {
  if (!pathOrId || !uid) return false;
  const escapedUid = uid.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (
    pathOrId === `flashly/avatars/${uid}` ||
    pathOrId.startsWith(`flashly/avatars/${uid}/`) ||
    pathOrId === `stories/${uid}` ||
    pathOrId.startsWith(`stories/${uid}/`) ||
    pathOrId === `dm/${uid}` ||
    pathOrId.startsWith(`dm/${uid}/`) ||
    new RegExp(`^dm/[^/]+/${escapedUid}(/|$)`).test(pathOrId) ||
    new RegExp(`^flashly/[0-9]{4}-[0-9]{2}-[0-9]{2}/${escapedUid}(/|$)`).test(pathOrId)
  );
};

async function verifyAssetOwnershipInCloudinary(
  env: Env,
  resourceType: 'image' | 'video' | 'raw',
  publicId: string,
  uid: string,
): Promise<boolean> {
  if (isUidOwnedPath(publicId, uid)) return true;
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) return false;
  const authHeader = `Basic ${btoa(`${env.CLOUDINARY_API_KEY}:${env.CLOUDINARY_API_SECRET}`)}`;
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/resources/${resourceType}/upload/${encodeURIComponent(publicId)}`,
    { headers: { Authorization: authHeader } },
  ).catch(() => null);
  if (!res || !res.ok) return false;
  const meta = (await res.json().catch(() => ({}))) as { folder?: string; asset_folder?: string; public_id?: string };
  return (
    isUidOwnedPath(meta.asset_folder, uid) ||
    isUidOwnedPath(meta.folder, uid) ||
    isUidOwnedPath(meta.public_id, uid)
  );
}

async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function destroyCloudinaryAsset(
  env: Env,
  resourceType: 'image' | 'video' | 'raw',
  publicId: string,
): Promise<{ ok: boolean; status?: number; result?: string; error?: string }> {
  const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    return { ok: false, error: 'Missing Cloudinary env or secrets' };
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = await sha1Hex(
    `invalidate=true&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`,
  );
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    invalidate: 'true',
    api_key: apiKey,
    signature,
  });
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
    { method: 'POST', body },
  );
  const data = (await res.json().catch(() => ({}))) as {
    result?: string;
    error?: { message?: string };
  };
  const ok = res.ok && (data.result === 'ok' || data.result === 'not found');
  return {
    ok,
    status: res.status,
    result: data.result,
    error: data.error?.message,
  };
}

const isTemporary24hPath = (value?: string): boolean => {
  if (!value) return false;
  return (
    value === 'stories' ||
    value.startsWith('stories/') ||
    value === 'campus-chat' ||
    value.startsWith('campus-chat/') ||
    /^flashly\/\d{4}-\d{2}-\d{2}(\/|$)/.test(value)
  );
};

async function purgeExpired24hFolder(env: Env): Promise<number> {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) return 0;
  const authHeader = `Basic ${btoa(`${env.CLOUDINARY_API_KEY}:${env.CLOUDINARY_API_SECRET}`)}`;

  // Buscamos archivos subidos hace más de 24h y filtramos en código stories/ o flashly/AAAA-MM-DD/
  // para funcionar igual con Dynamic Folders o Fixed Folders sin tocar avatares ni DMs.
  const searchRes = await fetch(
    `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/resources/search`,
    {
      method: 'POST',
      headers: { Authorization: authHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expression: 'uploaded_at<1d',
        max_results: 200,
      }),
    },
  );
  if (!searchRes.ok) return 0;
  const data = (await searchRes.json()) as {
    resources?: {
      public_id: string;
      resource_type: 'image' | 'video' | 'raw';
      folder?: string;
      asset_folder?: string;
    }[];
  };
  let removed = 0;
  for (const asset of data.resources ?? []) {
    const matchesTempFolder =
      isTemporary24hPath(asset.public_id) ||
      isTemporary24hPath(asset.folder) ||
      isTemporary24hPath(asset.asset_folder);
    if (!matchesTempFolder) continue;
    const outcome = await destroyCloudinaryAsset(env, asset.resource_type, asset.public_id);
    if (outcome.ok) removed += 1;
  }
  return removed;
}

const resolveCorsOrigin = (request: Request, env: Env): string => {
  const origin = request.headers.get('Origin') ?? '';
  if (
    origin === 'https://flashly-utsv.pages.dev' ||
    /^https:\/\/[a-z0-9-]+\.flashly-utsv\.pages\.dev$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
  ) {
    return origin;
  }
  return env.ALLOWED_ORIGIN || 'https://flashly-utsv.pages.dev';
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const corsHeaders = {
      'Access-Control-Allow-Origin': resolveCorsOrigin(request, env),
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'X-Flashly-Origin': WORKER_AUTHOR_TAG,
      Vary: 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
    if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: corsHeaders });

    const auth = request.headers.get('Authorization') ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    const uid = token ? await verifyFirebaseIdToken(token, env.FIREBASE_PROJECT_ID) : null;
    if (!uid) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

    const body = (await request.json().catch(() => ({}))) as {
      publicId?: string;
      resourceType?: 'image' | 'video' | 'raw';
    };
    const publicId = typeof body.publicId === 'string' ? body.publicId : '';
    const resourceType = body.resourceType === 'video' || body.resourceType === 'raw' ? body.resourceType : 'image';
    const allowed = publicId ? await verifyAssetOwnershipInCloudinary(env, resourceType, publicId, uid) : false;
    if (!allowed) {
      console.log('Forbidden delete attempt', { uid, publicId, resourceType });
      return Response.json({ error: 'Forbidden asset' }, { status: 403, headers: corsHeaders });
    }

    const outcome = await destroyCloudinaryAsset(env, resourceType, publicId);
    console.log('Media delete result', { uid, publicId, resourceType, ...outcome });
    return Response.json(
      { deleted: publicId, ...outcome },
      { status: outcome.ok ? 200 : outcome.status && outcome.status >= 400 ? outcome.status : 503, headers: corsHeaders },
    );
  },

  async scheduled(_controller: unknown, env: Env): Promise<void> {
    await purgeExpired24hFolder(env);
  },
};
