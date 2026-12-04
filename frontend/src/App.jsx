import { Suspense } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import WorkspaceLayout from './components/WorkspaceLayout';
import { moduleRegistry } from './components/modules/moduleRegistry';
import './styles/Combined.css';
import './styles/WorkspacePremium.css';
function Shell(){return <WorkspaceLayout><Suspense fallback={<p>Loading workspace…</p>}><Outlet/></Suspense></WorkspaceLayout>}
export default function App(){return <Routes><Route path="/" element={<Landing/>}/><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/><Route path="/app" element={<Shell/>}><Route index element={<Navigate to="dashboard" replace/>}/><Route path="dashboard" element={<Dashboard/>}/>{Object.entries(moduleRegistry).map(([key,Page])=><Route key={key} path={key} element={<Page/>}/>)}</Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes>}
