import { useEffect, useState } from "react";
import { ProblemService } from "./services/ProblemService";
import type { Problem } from "./types/Problem";

const service = new ProblemService();

function App() {
  const [problems, setProblems] = useState<Problem[]>([]);

  useEffect(() => {
    async function loadProblems() {
      const data = await service.getProblems();
      setProblems(data);
    }

    loadProblems();
  }, []);

  return (
    <div style={{ padding: "2rem" }}>
      <h1>DevVault</h1>

      <h2>Problems</h2>

      {problems.map((problem) => (
        <div
          key={problem.id}
          style={{
            border: "1px solid #ccc",
            marginBottom: "1rem",
            padding: "1rem",
            borderRadius: "8px",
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

export default App;