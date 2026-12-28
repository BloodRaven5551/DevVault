import { BrowserRouter, Routes, Route } from "react-router-dom";

import ProblemListPage from "./pages/ProblemListPage";
import ProblemDetailsPage from "./pages/ProblemDetailsPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import QueuePage from "./pages/QueuePage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProblemListPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/queue" element={<QueuePage />} />
        <Route path="/problems/:id" element={<ProblemDetailsPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
