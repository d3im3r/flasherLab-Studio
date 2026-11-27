import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const target = req.nextUrl.searchParams.get("target");
    if (!target) {
      return NextResponse.json({ error: "Parámetro 'target' requerido." }, { status: 400 });
    }

    // Ping / Comprobación rápida de estado
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);

    const res = await fetch(target, {
      method: "GET",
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
    const target = req.nextUrl.searchParams.get("target");
    if (!target) {
      return NextResponse.json({ error: "Parámetro 'target' requerido." }, { status: 400 });
    }

    const contentType = req.headers.get("content-type");
    if (!contentType) {
      return NextResponse.json({ error: "Content-Type requerido." }, { status: 400 });
    }

    // Leer el buffer completo para inyectar Content-Length exacto.
    // El servidor HTTP nativo de Arduino-ESP32 no soporta 'Transfer-Encoding: chunked'
    // que Node.js envía por defecto al pasar un stream como body.
    const arrayBuffer = await req.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const espRes = await fetch(target, {
      method: "POST",
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.byteLength),
      },
      body: buffer,
    });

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
