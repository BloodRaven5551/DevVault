import { BrowserRouter, Routes, Route } from "react-router-dom";

import ProblemListPage from "./pages/ProblemListPage";
import ProblemDetailsPage from "./pages/ProblemDetailsPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProblemListPage />} />
        <Route
          path="/problems/:id"
          element={<ProblemDetailsPage />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;