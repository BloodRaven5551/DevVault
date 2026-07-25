import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ProblemService } from "../services/ProblemService";
import type { Problem } from "../types/Problem";

const service = new ProblemService();

export default function ProblemListPage() {
  const navigate = useNavigate();

  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProblems() {
      try {
        const data = await service.getProblems();
        setProblems(data);
      } catch (err) {
        console.error(err);
        setError("Unable to connect to the backend.");
      } finally {
        setLoading(false);
      }
    }

    loadProblems();
  }, []);

  return (
    <div style={{ padding: "2rem" }}>
      <h1>DevVault</h1>

      <h2>Problems</h2>

      {loading && <p>Loading problems...</p>}

      {error && (
        <p style={{ color: "red" }}>
          {error}
        </p>
      )}

      {!loading &&
        !error &&
        problems.map((problem) => (
          <div
            key={problem.id}
            onClick={() => navigate(`/problems/${problem.id}`)}
            style={{
              border: "1px solid #ccc",
              marginBottom: "1rem",
              padding: "1rem",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            <h3>{problem.title}</h3>
            <p>Difficulty: {problem.difficulty}</p>
            <p>Rating: {problem.rating}</p>
            <p>Tags: {problem.tags.join(", ")}</p>
          </div>
        ))}
    </div>
  );
}