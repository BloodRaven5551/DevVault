import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

import { ProblemService } from "../services/ProblemService";
import type { Problem } from "../types/Problem";

const service = new ProblemService();

export default function ProblemDetailsPage() {
  const { id } = useParams();

  const [problem, setProblem] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProblem() {
      if (!id) return;

      try {
        const data = await service.getProblem(id);
        setProblem(data);
      } catch (err) {
        console.error(err);
        setError("Unable to load problem.");
      } finally {
        setLoading(false);
      }
    }

    loadProblem();
  }, [id]);

  if (loading) {
    return <div style={{ padding: "2rem" }}>Loading...</div>;
  }

  if (error) {
    return (
      <div style={{ padding: "2rem" }}>
        <p style={{ color: "red" }}>{error}</p>
        <Link to="/">← Back</Link>
      </div>
    );
  }

  if (!problem) {
    return (
      <div style={{ padding: "2rem" }}>
        <p>Problem not found.</p>
        <Link to="/">← Back</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: "2rem" }}>
      <Link to="/">← Back</Link>

      <h1>{problem.title}</h1>

      <p>
        <strong>Difficulty:</strong> {problem.difficulty}
      </p>

      <p>
        <strong>Rating:</strong> {problem.rating}
      </p>

      <p>
        <strong>Tags:</strong> {problem.tags.join(", ")}
      </p>

      <hr />

      <p>
        This page will eventually contain:
      </p>

      <ul>
        <li>Problem statement</li>
        <li>Monaco editor</li>
        <li>Notes</li>
        <li>Submission history</li>
        <li>Insights</li>
      </ul>
    </div>
  );
}