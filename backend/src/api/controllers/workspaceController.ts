import { Request, Response } from "express";
import { WorkspaceService } from "../../services/WorkspaceService";
import { StressTestService } from "../../services/StressTestService";
import { CodeLintService } from "../../services/CodeLintService";
import { HintService, type HintLevel } from "../../services/HintService";

const service = new WorkspaceService();
const stressService = new StressTestService();
const lintService = new CodeLintService();
const hintService = new HintService();

export async function getLanguages(_req: Request, res: Response) {
  try {
    res.json(await service.listLanguages());
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to list languages." });
  }
}

export async function getWorkspace(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const language =
      typeof req.query.language === "string" ? req.query.language : undefined;
    const workspace = await service.getWorkspace(req.params.id, language);

    if (!workspace) {
      return res.status(404).json({ error: "Problem not found." });
    }

    res.json(workspace);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load workspace." });
  }
}

export async function saveSolution(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const { code, language } = req.body ?? {};

    if (typeof code !== "string") {
      return res.status(400).json({ error: "Missing or invalid 'code'." });
    }

    if (language !== undefined && typeof language !== "string") {
      return res.status(400).json({ error: "Invalid 'language'." });
    }

    const metadata = await service.saveSolution(req.params.id, code, language);

    if (!metadata) {
      return res.status(404).json({ error: "Problem not found." });
    }

    res.json({
      message: "Solution saved.",
      metadata,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to save solution." });
  }
}

export async function saveNotes(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const { user, insights } = req.body ?? {};

    if (typeof user !== "string") {
      return res.status(400).json({ error: "Missing or invalid 'user' notes." });
    }

    if (
      insights !== undefined &&
      (!Array.isArray(insights) ||
        insights.some((item) => typeof item !== "string"))
    ) {
      return res.status(400).json({ error: "Invalid 'insights' array." });
    }

    const notes = await service.saveNotes(req.params.id, {
      user,
      insights: insights ?? [],
    });

    if (!notes) {
      return res.status(404).json({ error: "Problem not found." });
    }

    res.json({
      message: "Notes saved.",
      notes,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to save notes." });
  }
}

export async function runSolution(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const { code, language, mode, customInput, timeoutMs } = req.body ?? {};

    if (mode !== "samples" && mode !== "custom") {
      return res
        .status(400)
        .json({ error: "Invalid 'mode'. Expected 'samples' or 'custom'." });
    }

    if (code !== undefined && typeof code !== "string") {
      return res.status(400).json({ error: "Invalid 'code'." });
    }

    if (language !== undefined && typeof language !== "string") {
      return res.status(400).json({ error: "Invalid 'language'." });
    }

    if (customInput !== undefined && typeof customInput !== "string") {
      return res.status(400).json({ error: "Invalid 'customInput'." });
    }

    if (timeoutMs !== undefined && typeof timeoutMs !== "number") {
      return res.status(400).json({ error: "Invalid 'timeoutMs'." });
    }

    const result = await service.runSolution(req.params.id, {
      code,
      language,
      mode,
      customInput,
      timeoutMs,
    });

    if (!result) {
      return res.status(404).json({ error: "Problem not found." });
    }

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to execute solution." });
  }
}

export async function getStressFiles(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const files = await stressService.loadStressFiles(req.params.id);
    if (!files) {
      return res.status(404).json({ error: "Problem not found." });
    }
    res.json(files);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to load stress test files." });
  }
}

export async function runStressTest(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const { code, language, bruteCode, generatorCode, iterations } =
      req.body ?? {};
    if (typeof bruteCode !== "string" || typeof generatorCode !== "string") {
      return res
        .status(400)
        .json({ error: "Both 'bruteCode' and 'generatorCode' are required." });
    }

    const result = await stressService.runStressTest(req.params.id, {
      code: typeof code === "string" ? code : undefined,
      language: typeof language === "string" ? language : undefined,
      bruteCode,
      generatorCode,
      iterations: typeof iterations === "number" ? iterations : undefined,
    });

    if (!result) {
      return res.status(404).json({ error: "Problem not found." });
    }

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to run stress test." });
  }
}

export async function lintSolution(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const { code, language } = req.body ?? {};
    if (typeof code !== "string") {
      return res.status(400).json({ error: "Missing or invalid 'code'." });
    }
    const report = lintService.analyze(
      code,
      typeof language === "string" ? language : "cpp"
    );
    res.json(report);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to lint solution." });
  }
}

export async function getHintStatus(_req: Request, res: Response) {
  try {
    res.json(await hintService.getOllamaStatus());
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to check hint engine status." });
  }
}

export async function generateHint(
  req: Request<{ id: string }>,
  res: Response
) {
  try {
    const { level, code, language } = req.body ?? {};
    const validLevels = new Set<HintLevel>(["nudge", "approach", "edge_case"]);
    if (!validLevels.has(level)) {
      return res
        .status(400)
        .json({ error: "Invalid 'level'. Expected nudge, approach, or edge_case." });
    }

    const hint = await hintService.getHint(
      req.params.id,
      level,
      typeof code === "string" ? code : undefined,
      typeof language === "string" ? language : undefined
    );
    if (!hint) {
      return res.status(404).json({ error: "Problem not found." });
    }
    res.json(hint);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to generate hint." });
  }
}
