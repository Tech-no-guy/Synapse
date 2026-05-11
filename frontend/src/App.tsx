import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Intro from './pages/Intro';
import Login from './pages/Login';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import Profile from './pages/Profile';
import Network from './pages/Network';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import ProjectWorkspace from './pages/ProjectWorkspace';
import CreateProject from './pages/CreateProject';
import Layout from './components/Layout';

export default function App() {
    return (
        <Router>
            <Routes>
                {/* Public / Entry Routes */}
                <Route path="/" element={<Intro />} />
                <Route path="/login" element={<Login />} />

                {/* Internal App Routes with Sidebar Layout */}
                <Route element={<Layout />}>
                    <Route path="/home" element={<Home />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/projects" element={<Projects />} />
                    <Route path="/project/:projectId" element={<ProjectDetail />} />
                    <Route path="/network" element={<Network />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/create" element={<CreateProject />} />
                </Route>

                <Route path="/workspace/:projectId" element={<ProjectWorkspace />} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Router>
    );
}