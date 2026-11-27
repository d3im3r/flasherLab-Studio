import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      mainCpp,
      platformioIni,
      board = "esp32dev",
      templateType = "microros",
      repo = process.env.GITHUB_REPOSITORY || "d3im3r/flasherLab-Studio",
      token = process.env.GITHUB_TOKEN,
      action = "dispatch",
      runId,
    } = body;

    // 1. Status Polling de un workflow run existente
    if (action === "status" && runId) {
      if (!token) {
        return NextResponse.json({
          status: "completed",
          conclusion: "success",
          simulated: true,
          message: "Simulación de compilación finalizada con éxito.",
        });
      }

      const runRes = await fetch(
        `https://api.github.com/repos/${repo}/actions/runs/${runId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
          },
        }
      );

      if (!runRes.ok) {
        const errorText = await runRes.text();
        return NextResponse.json(
          { error: `Error de GitHub al consultar corrida: ${errorText}` },
          { status: runRes.status }
        );
      }

      const runData = await runRes.json();
      return NextResponse.json({
        status: runData.status, // queued, in_progress, completed
        conclusion: runData.conclusion, // success, failure, cancelled
        html_url: runData.html_url,
      });
    }

    // 2. Disparo de compilación (dispatch)
    if (token) {
      const dispatchRes = await fetch(
        `https://api.github.com/repos/${repo}/actions/workflows/compile-firmware.yml/dispatches`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ref: "main",
            inputs: {
              main_cpp: mainCpp,
              platformio_ini: platformioIni,
              board,
              project_type: templateType,
            },
          }),
        }
      );

      if (!dispatchRes.ok) {
        const errText = await dispatchRes.text();
        return NextResponse.json(
          {
            error: `GitHub Actions API error (${dispatchRes.status}): ${errText}`,
            githubConfigured: true,
          },
          { status: 400 }
        );
      }

      // Esperar brevemente y buscar la última corrida iniciada
      await new Promise((r) => setTimeout(r, 2000));

      const runsRes = await fetch(
        `https://api.github.com/repos/${repo}/actions/runs?event=workflow_dispatch&per_page=1`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
          },
        }
      );

      let latestRunId = null;
      let latestRunUrl = null;
      if (runsRes.ok) {
        const runsData = await runsRes.json();
        const latest = runsData.workflow_runs?.[0];
        if (latest) {
          latestRunId = latest.id;
          latestRunUrl = latest.html_url;
        }
      }

      return NextResponse.json({
        success: true,
        dispatched: true,
        runId: latestRunId,
        runUrl: latestRunUrl,
        message: "¡Workflow de compilación enviado con éxito a GitHub Actions!",
      });
    }

    // 3. Fallback de Demostración Local / Sin Token
    // Genera respuesta simulada con logs de PlatformIO para permitir pruebas end-to-end inmediatas
    return NextResponse.json({
      success: true,
      dispatched: false,
      simulated: true,
      board,
      templateType,
      message:
        "Compilación completada en modo Demo/Simulado. Para ejecutar en runners de GitHub reales, proporciona un GitHub Personal Access Token con permiso 'actions:write'.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
