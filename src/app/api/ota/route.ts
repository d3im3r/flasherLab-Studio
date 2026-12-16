import { NextRequest, NextResponse } from "next/server";
import { requireApprovedSession } from "@/features/auth/server";

const MAX_OTA_BYTES = 4 * 1024 * 1024; // 4 MB max ESP32 OTA binary
const ALLOWED_PORTS = new Set(["", "80", "8080", "3232"]);

function isPrivateLanHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower.endsWith(".local") && /^[a-z0-9-]+\.local$/.test(lower)) {
    return true;
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (!ipv4Match) return false;

  const octets = ipv4Match.slice(1).map(Number);
  if (octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return false;

  const [a, b] = octets;
  // Strictly RFC1918 private LAN ranges only (blocks loopback 127.x, link-local/metadata 169.254.x, and public IPs)
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

function validateOtaTarget(rawTarget: string | null): { ok: true; url: string } | { ok: false; error: string } {
  if (!rawTarget) {
    return { ok: false, error: "Parámetro 'target' requerido." };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawTarget);
  } catch {
    return { ok: false, error: "URL 'target' inválida." };
  }

  if (parsed.protocol !== "http:") {
    return { ok: false, error: "Solo se permite HTTP local hacia dispositivos ESP32." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: "No se permiten credenciales incrustadas en la URL." };
  }

  if (!ALLOWED_PORTS.has(parsed.port)) {
    return { ok: false, error: "Puerto no permitido para OTA (solo 80, 8080 o 3232)." };
  }

  if (!isPrivateLanHost(parsed.hostname)) {
    return {
      ok: false,
      error: "Solo se permiten IPs privadas de red local (192.168.x.x, 10.x.x.x, 172.16-31.x.x) o hosts .local.",
    };
  }

  return { ok: true, url: parsed.toString() };
}

function isCloudProxyBlocked(): boolean {
  return Boolean(process.env.VERCEL) && process.env.ALLOW_CLOUD_OTA_PROXY !== "true";
}

export async function GET(req: NextRequest) {
  try {
    const authCheck = await requireApprovedSession(req.headers);
    if (!authCheck.ok) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
    }

    if (isCloudProxyBlocked()) {
      return NextResponse.json(
        {
          online: false,
          error:
            "El proxy OTA del servidor no está disponible en Vercel Cloud (no puede alcanzar IPs privadas de tu LAN). Desactiva 'Anti-CORS Proxy' para conectar directo desde tu navegador o ejecuta la app en tu red local.",
        },
        { status: 400 }
      );
    }

    const validated = validateOtaTarget(req.nextUrl.searchParams.get("target"));
    if (!validated.ok) {
      return NextResponse.json({ online: false, error: validated.error }, { status: 400 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(validated.url, {
      method: "GET",
      redirect: "error",
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const text = await res.text().catch(() => "");
    const isFlasherLabOta = text.includes("flasherLab Studio") || text.includes("OTA Receiver");

    return NextResponse.json({
      online: res.ok,
      status: res.status,
      isFlasherLabOta,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ online: false, error: msg }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authCheck = await requireApprovedSession(req.headers);
    if (!authCheck.ok) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
    }

    if (isCloudProxyBlocked()) {
      return NextResponse.json(
        {
          error:
            "El proxy OTA del servidor está deshabilitado en la nube (Vercel no puede alcanzar IPs locales 192.168.x.x). Desactiva 'Anti-CORS Proxy' o corre flasherLab en tu red LAN.",
        },
        { status: 400 }
      );
    }

    const validated = validateOtaTarget(req.nextUrl.searchParams.get("target"));
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const contentType = req.headers.get("content-type");
    if (!contentType) {
      return NextResponse.json({ error: "Content-Type requerido." }, { status: 400 });
    }

    const contentLengthHeader = Number(req.headers.get("content-length") || "0");
    if (contentLengthHeader > MAX_OTA_BYTES) {
      return NextResponse.json(
        { error: "El binario excede el tamaño máximo permitido para OTA (4 MB)." },
        { status: 413 }
      );
    }

    // Leer el buffer completo para inyectar Content-Length exacto (Arduino-ESP32 no soporta chunked)
    const arrayBuffer = await req.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_OTA_BYTES) {
      return NextResponse.json(
        { error: "El binario excede el tamaño máximo permitido para OTA (4 MB)." },
        { status: 413 }
      );
    }
    const buffer = Buffer.from(arrayBuffer);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const espRes = await fetch(validated.url, {
      method: "POST",
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.byteLength),
      },
      body: buffer,
      redirect: "error",
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const bodyText = await espRes.text().catch(() => "");
    if (!espRes.ok) {
      return NextResponse.json(
        { error: `ESP32 devolvió HTTP ${espRes.status}: ${bodyText || espRes.statusText}` },
        { status: espRes.status }
      );
    }

    return NextResponse.json({ success: true, message: bodyText || "OK" });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `Fallo de conexión hacia ESP32: ${msg}` }, { status: 502 });
  }
}
