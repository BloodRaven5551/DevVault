import { BrowserRouter, Routes, Route } from "react-router-dom";

import ProblemListPage from "./pages/ProblemListPage";
import ProblemDetailsPage from "./pages/ProblemDetailsPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import QueuePage from "./pages/QueuePage";
import SyncPage from "./pages/SyncPage";
import CollectionsPage from "./pages/CollectionsPage";
import ReviewsPage from "./pages/ReviewsPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProblemListPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/queue" element={<QueuePage />} />
        <Route path="/sync" element={<SyncPage />} />
        <Route path="/packs" element={<CollectionsPage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/problems/:id" element={<ProblemDetailsPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
