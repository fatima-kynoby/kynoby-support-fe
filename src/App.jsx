import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import FileList from "./components/FileList";
import FileDetail from "./components/FileDetail";
import "./App.css";

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<FileList />} />
          <Route path="/files/:id" element={<FileDetail />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;