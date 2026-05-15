import { Routes, Route, Navigate } from 'react-router-dom'
import { ProcessingProvider } from './context/ProcessingContext'
import { DataPipelineProvider } from './context/DataPipelineContext'
import Portal from './pages/Portal'
import ProcessingDashboardEmbed from './pages/processing/ProcessingDashboardEmbed'
import DepartmentDashboard from './pages/DepartmentDashboard'

export default function App() {
  return (
    <ProcessingProvider>
      <DataPipelineProvider>
        <Routes>
          <Route path="/"                     element={<Portal />} />
          <Route path="/processing-dashboard" element={<ProcessingDashboardEmbed />} />
          <Route path="/processing/*"         element={<Navigate to="/department/10" replace />} />
          <Route path="/department/:deptId"   element={<DepartmentDashboard />} />
          <Route path="*"                     element={<Navigate to="/" replace />} />
        </Routes>
      </DataPipelineProvider>
    </ProcessingProvider>
  )
}
